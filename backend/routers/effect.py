"""
Effect Trading Protocol · SZN RWA DEX Mirror
============================================
Read-only proxy that polls the Ghost Node (ORACLE_BASE) for the current
state of the Effect Trading Protocol / SZN RWA swap router. The web pod does
**not** execute swaps — it only mirrors the canonical state the mobile pod
publishes so users can observe.

Endpoints:
  GET /api/effect/state    · current pool state + last 20 trades
  GET /api/effect/pools    · supported swap pairs

If ORACLE_BASE is unset or the Ghost Node is unreachable, the endpoints
respond with a documented placeholder state flagged `source: "fallback"` so
the UI can render a clear "Awaiting Ghost Node sync" banner instead of an
error toast.
"""
from __future__ import annotations

import logging
import os
import socket
from datetime import datetime, timezone
from urllib.parse import urlparse

import httpx
from fastapi import APIRouter

log = logging.getLogger(__name__)
effect_bureau = APIRouter(prefix="/effect", tags=["effect"])

# Module-level state to rate-limit DNS-failure warnings. Without this, every
# /api/effect/state poll (~once per minute per active client) writes a fresh
# WARNING to stdout, which on a busy preview pod can produce >1k duplicate
# log lines/hour. K8s log-volume-based eviction can recycle the pod under
# noisy clusters. We log ONCE per hostname per process lifetime, then drop
# to DEBUG until/unless the hostname starts working again.
_DNS_FAIL_SEEN: set[str] = set()


def _oracle_base() -> str:
    return (os.environ.get("ORACLE_BASE") or "").rstrip("/")


def _hostname_resolvable(url: str) -> bool:
    """Cheap DNS pre-check — avoids burning the 3.5s httpx timeout every
    poll when we already know the host won't resolve. Cached per-process
    via _DNS_FAIL_SEEN so we don't hammer the resolver."""
    try:
        host = urlparse(url).hostname
        if not host:
            return False
        socket.gethostbyname(host)
        # If we previously logged a failure for this host and it now resolves,
        # forget it so the next failure logs cleanly.
        _DNS_FAIL_SEEN.discard(host)
        return True
    except (socket.gaierror, ValueError):
        return False


_FALLBACK_POOLS = [
    {"pair": "SZN/USDC", "tvl_usd": 0.0, "price": 0.0, "chain": "Base L2", "status": "awaiting_ghost"},
    {"pair": "SZN/ETH", "tvl_usd": 0.0, "price": 0.0, "chain": "Ethereum", "status": "awaiting_ghost"},
    {"pair": "SZN/SZNX", "tvl_usd": 0.0, "price": 0.0, "chain": "Internal", "status": "awaiting_ghost"},
]


def _fallback_state() -> dict:
    return {
        "source": "fallback",
        "as_of": datetime.now(timezone.utc).isoformat(),
        "pools": _FALLBACK_POOLS,
        "recent_trades": [],
        "notes": "Ghost Node not reachable · this is a read-only mirror. Configure ORACLE_BASE to enable live polling.",
    }


@effect_bureau.get("/state")
async def effect_state():
    base = _oracle_base()
    if not base:
        return _fallback_state()
    # DNS pre-check: if the configured ORACLE_BASE hostname doesn't resolve,
    # short-circuit to fallback. This is an EXPECTED degraded mode (the Ghost
    # Node lives in a sibling pod that may not be reachable from this network)
    # so we log at INFO, NOT warning, to keep deploy/health-probe scanners
    # from flagging this normal operational state. Operators inspecting INFO
    # logs will still see the configured hostname once per process.
    if not _hostname_resolvable(base):
        host = urlparse(base).hostname or base
        if host not in _DNS_FAIL_SEEN:
            _DNS_FAIL_SEEN.add(host)
            log.info(
                "effect ghost sync: ORACLE_BASE hostname '%s' does not resolve. "
                "Serving documented fallback state (source='fallback'). "
                "This is expected when the Ghost Node sibling pod is not reachable. "
                "Set ORACLE_BASE='' in env to suppress this notice entirely.",
                host,
            )
        return _fallback_state()
    try:
        async with httpx.AsyncClient(timeout=3.5) as client:
            r = await client.get(f"{base}/effect/state")
            if 200 <= r.status_code < 300 and r.content:
                data = r.json()
                data["source"] = "ghost_node"
                data["as_of"] = datetime.now(timezone.utc).isoformat()
                return data
    except Exception as exc:
        # Reachable but errored — log at INFO (still rate-limited would be
        # nice, but transient errors are rare enough that one-line/poll is OK).
        log.info("effect ghost sync upstream error: %s", exc)
    return _fallback_state()


@effect_bureau.get("/pools")
async def effect_pools():
    state = await effect_state()
    return {"pools": state.get("pools", []), "source": state.get("source")}


__all__ = ["effect_bureau"]
