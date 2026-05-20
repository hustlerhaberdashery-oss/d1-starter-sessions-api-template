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
from datetime import datetime, timezone

import httpx
from fastapi import APIRouter

log = logging.getLogger(__name__)
effect_bureau = APIRouter(prefix="/effect", tags=["effect"])


def _oracle_base() -> str:
    return (os.environ.get("ORACLE_BASE") or "").rstrip("/")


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
    try:
        async with httpx.AsyncClient(timeout=3.5) as client:
            r = await client.get(f"{base}/effect/state")
            if 200 <= r.status_code < 300 and r.content:
                data = r.json()
                data["source"] = "ghost_node"
                data["as_of"] = datetime.now(timezone.utc).isoformat()
                return data
    except Exception as exc:
        log.warning("effect ghost sync failed: %s", exc)
    return _fallback_state()


@effect_bureau.get("/pools")
async def effect_pools():
    state = await effect_state()
    return {"pools": state.get("pools", []), "source": state.get("source")}


__all__ = ["effect_bureau"]
