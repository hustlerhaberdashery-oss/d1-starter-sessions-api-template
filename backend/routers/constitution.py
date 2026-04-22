"""
Constitution Bureau · The Glass House Ledger
============================================
Public transparency surface. Aggregates Base L2 USDC inflows + SZN ledger +
user counts into a single 1-Hz-safe endpoint. No CEX-style obfuscation — the
tape reads straight from the collections.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends

from routers.common import get_db

router = APIRouter(prefix="/constitution", tags=["constitution"])


@router.get("/stats")
async def constitution_stats(db=Depends(get_db)):
    """Lightweight live-tick endpoint — poll at ~1 Hz for the dashboard ticker.
    Byte-for-byte identical shape to the monolith version (public contract)."""
    from server import SHUG_TREASURY_SZNX  # type: ignore — monolith-owned constant

    now = datetime.now(timezone.utc)

    vassals = await db.users.count_documents({})
    verifications = await db.chain_verifications.count_documents({})

    usdc_agg = await db.chain_verifications.aggregate(
        [{"$group": {"_id": None, "total": {"$sum": "$amount_usdc"}}}]
    ).to_list(length=1)
    treasury_usd = float(usdc_agg[0]["total"]) if usdc_agg else 0.0

    sznx_agg = await db.sznx_ledger.aggregate(
        [{"$group": {"_id": None, "total": {"$sum": "$amount"}}}]
    ).to_list(length=1)
    sznx_circulating = int(sznx_agg[0]["total"]) if sznx_agg else 0

    since = (now - timedelta(days=1)).isoformat()
    active_agg = await db.sznx_ledger.aggregate(
        [
            {"$match": {"timestamp": {"$gte": since}}},
            {"$group": {"_id": "$user_id"}},
            {"$count": "n"},
        ]
    ).to_list(length=1)
    active_24h = int(active_agg[0]["n"]) if active_agg else 0

    last_verify = await db.chain_verifications.find_one(
        sort=[("timestamp", -1)],
        projection={"_id": 0, "tx_hash": 1, "amount_usdc": 1, "timestamp": 1, "from": 1},
    ) or None

    last_verifies_raw = await db.chain_verifications.find(
        {},
        {"_id": 0, "tx_hash": 1, "amount_usdc": 1, "timestamp": 1, "from": 1, "block_number": 1},
    ).sort("timestamp", -1).to_list(length=5)
    last_verifies = [
        {
            "tx_hash": v.get("tx_hash"),
            "amount_usdc": v.get("amount_usdc"),
            "timestamp": v.get("timestamp"),
            "block_number": v.get("block_number"),
            "from_short": (v.get("from") or "0x")[:6] + "…" + (v.get("from") or "")[-4:],
        }
        for v in last_verifies_raw
    ]

    if treasury_usd >= 10001:
        law_status = "LAW_II_ACTIVE"
    elif treasury_usd >= 500:
        law_status = "LAW_I_ACTIVE"
    else:
        law_status = "DORMANT"

    return {
        "treasury_usd": round(treasury_usd, 2),
        "treasury_sznx": SHUG_TREASURY_SZNX,
        "sznx_circulating": sznx_circulating,
        "vassals": vassals,
        "vassals_active_24h": active_24h,
        "chain_verifications": verifications,
        "lawStatus": law_status,
        "law_I_threshold_usd": 500,
        "law_II_threshold_usd": 10001,
        "last_verify": last_verify,
        "last_verifies": last_verifies,
        "tick": int(now.timestamp()),
        "doctrine": "GLASS_HOUSE_NOT_BLACK_BOX",
    }


@router.get("/laws")
async def active_laws(db=Depends(get_db)):
    """Codified rules of the Treasury. Whether a law is ACTIVE depends on the
    live treasury balance crossing its threshold."""
    usdc_agg = await db.chain_verifications.aggregate(
        [{"$group": {"_id": None, "total": {"$sum": "$amount_usdc"}}}]
    ).to_list(length=1)
    treasury_usd = float(usdc_agg[0]["total"]) if usdc_agg else 0.0

    return [
        {
            "id": "I",
            "threshold_usd": 500,
            "status": "ACTIVE" if treasury_usd >= 500 else "DORMANT",
            "description": "Vassal-cleared · Vigil funding unlocked",
        },
        {
            "id": "II",
            "threshold_usd": 10001,
            "status": "ACTIVE" if treasury_usd >= 10001 else "DORMANT",
            "description": "Crown secured · Constitution self-enforcing",
        },
    ]
