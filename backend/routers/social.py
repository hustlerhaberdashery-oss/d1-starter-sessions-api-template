"""
Social Bureau · Propaganda Feed + Labor-to-Capital Mining
=========================================================
Vertical video feed (TikTok-shaped) + LIKE → SZN mining on the shared I2E
5/day bucket. Kept idempotent per (user, content). Isolated from the monolith
so a feed failure never touches the Treasury.
"""
from __future__ import annotations

import random
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from routers.common import get_current_user, get_db

router = APIRouter(prefix="/social", tags=["social"])


SOCIAL_FEED = [
    {
        "id": "feed_001",
        "url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
        "poster": "https://plus.unsplash.com/premium_photo-1723802432770-f37f0bce053c?fm=jpg&w=600&q=60&auto=format&fit=crop",
        "creator": "@ShugWhite",
        "caption": "The Traitors are gone. The Signal is pure. #Purge #GodzGun",
        "mined_sznx": 50.5,
    },
    {
        "id": "feed_002",
        "url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        "poster": "https://plus.unsplash.com/premium_photo-1723575758224-19d468380e25?fm=jpg&w=600&q=60&auto=format&fit=crop",
        "creator": "@ZionMainframe",
        "caption": "Sovereign Vigil is Active. We are watching. #Security",
        "mined_sznx": 4.4,
    },
    {
        "id": "feed_003",
        "url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
        "poster": "https://plus.unsplash.com/premium_photo-1758836221012-bee8cf5bd9e2?fm=jpg&w=600&q=60&auto=format&fit=crop",
        "creator": "@GodzGunVault",
        "caption": "Old Guard (Redacted Version) — Now Streaming. Asset #004.",
        "mined_sznx": 15.0,
    },
    {
        "id": "feed_004",
        "url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
        "poster": "https://plus.unsplash.com/premium_photo-1723600929036-568760ef9925?fm=jpg&w=600&q=60&auto=format&fit=crop",
        "creator": "@HustlerHaberdashery",
        "caption": "Brong Ahafo to Philly — Empire broadcasting at 2674 Hz.",
        "mined_sznx": 27.0,
    },
    {
        "id": "feed_005",
        "url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
        "poster": "https://plus.unsplash.com/premium_photo-1705495967276-aaffc233e3ff?fm=jpg&w=600&q=60&auto=format&fit=crop",
        "creator": "@ManPJSparta",
        "caption": "Street Gospel Vol. 1 · live cut from the Haberdashery floor.",
        "mined_sznx": 9.2,
    },
    {
        "id": "feed_006",
        "url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
        "poster": "https://images.unsplash.com/photo-1530686577708-d42a51f7f6b0?w=600&q=60",
        "creator": "@GhostNode_Philly",
        "caption": "The Moorish Connection. They told you it was the New World. They lied. 🇺🇸 = 🇪🇬 #HiddenHistory #Amunhotep",
        "mined_sznx": 68.4,
        "tag": "RED_PILL",
        "channel": "Hidden History · Ghost Node Curriculum",
    },
]


class SocialLikePayload(BaseModel):
    content_id: str


@router.get("/feed")
async def social_feed(db=Depends(get_db)):
    """Shuffled vertical video feed. Public — no auth required to browse."""
    feed = list(SOCIAL_FEED)
    random.shuffle(feed)
    ids = [v["id"] for v in feed]
    agg = await db.social_likes.aggregate(
        [
            {"$match": {"content_id": {"$in": ids}}},
            {"$group": {"_id": "$content_id", "count": {"$sum": 1}}},
        ]
    ).to_list(length=None)
    counts = {a["_id"]: a["count"] for a in agg}
    for v in feed:
        v["likes"] = counts.get(v["id"], 0)
    return {"feed": feed, "meta": {"count": len(feed), "status": "SIGNAL_STRONG"}}


@router.post("/like")
async def social_like(
    payload: SocialLikePayload,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    """Mine 1 SZN per like. Shares the I2E 5/day bucket. Idempotent per (user, content)."""
    # Lazy — the shared daily-bucket helper lives in the monolith.
    from server import _reserve_daily, I2E_DAILY_CAP  # type: ignore

    content = next((v for v in SOCIAL_FEED if v["id"] == payload.content_id), None)
    if not content:
        raise HTTPException(404, "Unknown content_id")

    existing = await db.social_likes.find_one(
        {"user_id": user["id"], "content_id": payload.content_id}, {"_id": 0}
    )
    if existing:
        return {"status": "ALREADY_MINED", "credited": 0, "content_id": payload.content_id}

    await db.social_likes.insert_one(
        {
            "id": str(uuid.uuid4()),
            "user_id": user["id"],
            "content_id": payload.content_id,
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
    )
    ok, total = await _reserve_daily(user["id"], "I2E", 1, I2E_DAILY_CAP)
    if not ok:
        return {
            "status": "CAP_REACHED",
            "credited": 0,
            "i2e_today": total,
            "i2e_cap": I2E_DAILY_CAP,
            "content_id": payload.content_id,
        }
    entry = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "amount": 1,
        "reason": "SOCIAL_LIKE",
        "action": "like",
        "target": payload.content_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    await db.sznx_ledger.insert_one(entry)
    return {
        "status": "MINED",
        "credited": 1,
        "currency": "SZNX",
        "content_id": payload.content_id,
        "i2e_today": total,
        "i2e_cap": I2E_DAILY_CAP,
    }
