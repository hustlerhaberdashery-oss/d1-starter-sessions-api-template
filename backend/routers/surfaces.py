"""
SURFACES Bureau — live metrics for the rebuilt Empire Surfaces tiles
on Landing. Each endpoint returns one small JSON blob the frontend
component renders into the corresponding micro-app surface.

Routes
------
GET /api/surfaces/d1            · synthetic D1 ledger block + reward stream
GET /api/surfaces/wallet        · sovereign wallet connection status
GET /api/surfaces/alexa         · ALEXA OS device states (sovereign smart home)
GET /api/surfaces/skycap        · SKYCAP spatial yield orbits (SZN/SZNX/USDC/RWA)
"""
from __future__ import annotations

import math
import os
import time
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends

from routers.common import get_db

surfaces_bureau = APIRouter(prefix="/surfaces", tags=["surfaces"])

# ── Synthetic D1 base — anchor a deterministic counter so the block
# number marches forward consistently across requests. Real Cloudflare
# D1 ledger lives in the mobile pod.
_GENESIS = int(os.environ.get("D1_GENESIS_EPOCH", "1716000000"))  # 2024-05-18
_BLOCK_INTERVAL_SECONDS = 600  # +1 SZN every 10 minutes


@surfaces_bureau.get("/d1")
async def d1_ledger(db=Depends(get_db)):
    """Live block count + reward stream snapshot for the D1 Sovereign Ledger tile."""
    now = int(time.time())
    block = (now - _GENESIS) // _BLOCK_INTERVAL_SECONDS
    next_ping = _BLOCK_INTERVAL_SECONDS - ((now - _GENESIS) % _BLOCK_INTERVAL_SECONDS)
    # Real ledger totals if W2E has minted any SZN
    sznx_minted = await db.sznx_ledger.aggregate(
        [{"$group": {"_id": None, "total": {"$sum": "$amount"}}}]
    ).to_list(length=1)
    confirmed = (sznx_minted[0]["total"] if sznx_minted else 0) or 0
    return {
        "block": block,
        "reward_per_block": 1,
        "next_ping_seconds": next_ping,
        "interval_seconds": _BLOCK_INTERVAL_SECONDS,
        "ledger": "D1_SOVEREIGN",
        "tunnel": "SOVEREIGN_VAULT",
        "frequency": 2674,
        "daily_cap_sznx": 20,
        "confirmed_sznx": round(float(confirmed), 4),
        "as_of": datetime.now(timezone.utc).isoformat(),
    }


@surfaces_bureau.get("/wallet")
async def wallet_status():
    """Read-only wallet surface state. Real connection lives in mobile pod."""
    return {
        "rails": [
            {"id": "btcc", "label": "BTCC Exchange", "since": 2011, "color": "#F59E0B", "status": "pair_in_mobile"},
            {"id": "rainbow", "label": "Rainbow · WalletConnect v2", "color": "#A855F7", "status": "pair_in_mobile"},
            {"id": "szn", "label": "SZN Token", "chain": "Cronos · Base L2", "color": "#22D3EE", "status": "live"},
        ],
        "primary_chain": "Cronos",
        "secondary_chain": "Base L2",
        "custody": "non_custodial",
        "hard_cap": 21_000_000,
        "frequency": 2674,
    }


@surfaces_bureau.get("/alexa")
async def alexa_state():
    """Sovereign Smart Home surface state — toggled in memory client-side."""
    return {
        "tabs": ["HOME", "FIRE TV", "VOICE", "ROUTINES", "MUSIC", "SKILL"],
        "rooms": ["ALL", "LIVING", "BEDROOM", "KITCHEN", "OFFICE", "HOME"],
        "devices": [
            {"id": "lr_lamp", "label": "Living Room", "room": "LIVING", "icon": "lightbulb", "on": False},
            {"id": "br_lamp", "label": "Bedroom", "room": "BEDROOM", "icon": "lightbulb", "on": False},
            {"id": "kt_lamp", "label": "Kitchen", "room": "KITCHEN", "icon": "lightbulb", "on": True},
            {"id": "of_lamp", "label": "Office", "room": "OFFICE", "icon": "lightbulb", "on": False},
            {"id": "therm", "label": "Thermostat", "room": "HOME", "icon": "thermometer", "on": True, "value": "72°"},
            {"id": "front_door", "label": "Front Door", "room": "HOME", "icon": "lock", "on": True},
        ],
        "relay": "CEREBRO",
        "active_voice": "CEREBRO",
    }


@surfaces_bureau.get("/skycap")
async def skycap_state():
    """SKYCAP spatial web — yield galaxy node positions."""
    # Use a deterministic seeded layout so orbits are stable across reloads.
    nodes = []
    base = [
        ("SZN",       1.0,   "#22C55E", "core"),
        ("SZNX",      0.85,  "#F5C518", "yellow_jacket"),
        ("USDC",      0.6,   "#2775CA", "stable"),
        ("ETH",       0.55,  "#627EEA", "stable"),
        ("RWA·MASTERS",0.4,  "#22D3EE", "rwa"),
        ("RWA·CINEMA", 0.45, "#A855F7", "rwa"),
        ("RWA·GLASS",  0.5,  "#F97316", "rwa"),
        ("CEFI",      0.2,   "#7F1D1D", "black_hole"),
    ]
    for i, (label, yield_size, color, kind) in enumerate(base):
        angle = (i / len(base)) * 2 * math.pi
        radius = 0.4 + (0.6 * (i / len(base)))
        nodes.append({
            "label": label,
            "kind": kind,
            "color": color,
            "size": round(yield_size, 3),
            "x": round(math.cos(angle) * radius, 3),
            "y": round(math.sin(angle) * radius, 3),
        })
    return {
        "engine": "THREE.JS · VOID_ENGINE",
        "stats": {"high": 2, "med": 2, "low": 2, "verified": 5, "zones_clear": 3},
        "nodes": nodes,
        "frequency": 2674,
    }


# ── FLIXX cinema playlist — public-domain films from archive.org ─────
import json
_FLIXX_CACHE: Optional[dict] = None


def _load_flixx() -> dict:
    """Lazy-load the parsed FLIXX m3u playlist."""
    global _FLIXX_CACHE
    if _FLIXX_CACHE is not None:
        return _FLIXX_CACHE
    path = os.path.join(os.path.dirname(__file__), "..", "flixx_playlist.json")
    try:
        with open(os.path.abspath(path)) as f:
            _FLIXX_CACHE = json.load(f)
    except Exception:
        _FLIXX_CACHE = {"items": []}
    return _FLIXX_CACHE


@surfaces_bureau.get("/cinema")
async def cinema_playlist(limit: int = 24, offset: int = 0):
    """Public-domain cinema strip — sourced from the Suzerain FLIXX m3u
    (archive.org noir/horror/classics). Each item carries a directly
    embeddable .mp4 URL so they play inline."""
    data = _load_flixx()
    items = data.get("items", [])
    sliced = items[offset : offset + max(1, min(100, limit))]
    # Tag each with a synthetic genre lifted from the title text
    def tag(title: str) -> str:
        t = title.lower()
        if "noir" in t:
            return "noir"
        if "horror" in t or "phantom" in t or "ghost" in t or "leech" in t:
            return "horror"
        if "western" in t:
            return "western"
        if "war" in t:
            return "war"
        if "cartoon" in t or "betty boop" in t or "popeye" in t:
            return "cartoon"
        return "classic"
    enriched = [
        {
            "id": f"flixx_{offset + i:04d}",
            "title": x["title"],
            "url": x["url"],
            "genre": tag(x["title"]),
        }
        for i, x in enumerate(sliced)
    ]
    return {
        "total": len(items),
        "offset": offset,
        "limit": limit,
        "items": enriched,
        "source": "FLIXX_M3U",
    }


# ── OCTAGON GRID — HERCULES OS shell status ───────────────────────
@surfaces_bureau.get("/octagon")
async def octagon_grid(db=Depends(get_db)):
    """Resurrection Protocol grid status for the HERCULES OS shell.

    Returns 5 infrastructure nodes + 4 application bays + economy meta.
    Read-only; mirrors the Suzerain's Resurrection Protocol manifest.
    The economy block is thematic — no real chain broadcasts happen here.
    """
    # Live SZNX totals from the ledger (real, not synthetic)
    sznx_agg = await db.sznx_ledger.aggregate(
        [{"$group": {"_id": None, "total": {"$sum": "$amount"}}}]
    ).to_list(length=1)
    minted = round(float((sznx_agg[0]["total"] if sznx_agg else 0) or 0), 4)
    citizens = await db.users.count_documents({})
    sovereigns = await db.council_threads.count_documents({"is_citizen": True})
    now = int(time.time())
    block = (now - _GENESIS) // _BLOCK_INTERVAL_SECONDS
    return {
        "command": "RESURRECTION_PROTOCOL",
        "operator": "SUZERAIN",
        "location": "PHILADELPHIA_NODE",
        "as_of": datetime.now(timezone.utc).isoformat(),
        "economy": {
            "native_asset": "$SZNX",
            "chain": "BITCOIN_L1",
            "genesis_block": 944418,
            "current_block": int(block),
            "liquidity_peg": "$0.10 (USDT/Cronos)",
            "treasury_link": "WISE_CORRESPONDENT_4885",
            "minted_sznx": minted,
            "citizens": citizens,
            "sovereigns_tier5": sovereigns,
        },
        "grid": {
            "status": "OCTAGON_ACTIVE",
            "nodes": [
                {"id": "FLIXX_TV",  "role": "INFRASTRUCTURE",      "state": "ONLINE",   "uptime": "99.9%", "route": "/cinema"},
                {"id": "MUUR_UNI",  "role": "INTELLECTUAL_PROPERTY","state": "ONLINE",   "sub_system": "KINDLE_READER", "route": "/muur-university"},
                {"id": "BINGE_TV",  "role": "AUTHORITY",            "state": "ONLINE",   "media": "ACTIVE", "route": "/passages"},
                {"id": "SHOPIFY",   "role": "LOGISTICS",            "state": "ONLINE",   "channel": "TIKTOK_COMMERCE", "route": "/#shop"},
                {"id": "SITREP",    "role": "INTELLIGENCE",         "state": "RESTORED", "privacy": "MAX", "route": "/cerebro"},
            ],
        },
        "applications": {
            "sovereign_kindle": {"status": "ONLINE",  "library": "16 banned · 2× yield", "route": "/sovereign-kindle"},
            "restream_player":  {"status": "ONLINE",  "stream": "27 channels", "route": "/tv-guide"},
            "smart_home_iot":   {"status": "BOOTING", "device_count": "6 paired", "route": "/#alexa"},
            "tiktok_feed":      {"status": "BOOTING", "signal": "ACQUIRING", "route": "/#shop"},
        },
        "logic": {
            "ghost_node": "ARMED" if os.environ.get("ORACLE_BASE") else "STANDBY",
            "inquisition_mode": True,
            "bounty_rate": 50,
            "frequency": 2674,
        },
    }


__all__ = ["surfaces_bureau"]
