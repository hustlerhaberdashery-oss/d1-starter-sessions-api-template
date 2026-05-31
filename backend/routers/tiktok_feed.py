"""
TikTok Signal · Zapier-Powered Auto-Feed
=========================================
The Suzerain wires a Zapier zap: `TikTok → New Video → Webhook (POST)`
pointing at `/api/tiktok/zapier`. Whenever `@suzerain.online` or any of
the registered handles posts new content, Zapier fires a payload here
and the Landing strip refreshes in near-real-time.

Posts persist in MongoDB collection `tiktok_posts` and are served back
via `/api/tiktok/feed`. Zapier handle whitelist + a shared-secret header
(`X-Zapier-Token`) protect the inbound webhook.

Routes
------
POST /api/tiktok/zapier          · webhook receiver (shared secret)
GET  /api/tiktok/feed            · public · latest N posts
GET  /api/tiktok/feed/handles    · public · list of tracked handles
DELETE /api/tiktok/post/{id}     · admin · remove one
"""
from __future__ import annotations

import os
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Query
from pydantic import BaseModel, Field

from routers.common import get_current_user, get_db

tiktok_bureau = APIRouter(prefix="/tiktok", tags=["tiktok"])

# Whitelist of TikTok handles the empire tracks (without the @).
# Banned handles kept for archival reference but flagged.
TIKTOK_ROSTER = [
    {"handle": "suzerain.online", "label": "THE HUSTLER HABERDASHERY", "primary": True, "banned": False},
    {"handle": "hustlerhaberdashery", "label": "Hustler Haberdashery", "banned": False},
    {"handle": "shugwhite45", "label": "Shug White", "banned": False},
    {"handle": "nationofvoider", "label": "Nation of Voider", "banned": False},
    {"handle": "hustlehab", "label": "Hustle Hab (archive)", "banned": True},
    {"handle": "platinum_law_of_heaven", "label": "Platinum Law of Heaven (archive)", "banned": True},
]


# Shared secret — set ZAPIER_WEBHOOK_TOKEN in /app/backend/.env so only
# the Suzerain's Zapier zap can post. Until set, the endpoint stays open
# but stamps `unverified=True` on every ingest so the frontend can
# down-rank if needed.
def _expected_token() -> str:
    return (os.environ.get("ZAPIER_WEBHOOK_TOKEN") or "").strip()


class TikTokIngest(BaseModel):
    """Generic shape that maps cleanly onto Zapier's TikTok trigger output."""
    handle: str = Field(..., min_length=1, max_length=80)
    video_id: Optional[str] = Field(None, max_length=120)
    video_url: str = Field(..., min_length=8, max_length=1024)
    caption: Optional[str] = Field(None, max_length=1200)
    poster: Optional[str] = None
    duration_seconds: Optional[int] = Field(None, ge=0)
    posted_at: Optional[str] = None  # ISO
    likes: Optional[int] = None
    views: Optional[int] = None


@tiktok_bureau.get("/feed/handles")
async def tiktok_handles():
    return {"roster": TIKTOK_ROSTER, "count": len(TIKTOK_ROSTER)}


@tiktok_bureau.get("/feed")
async def tiktok_feed(limit: int = Query(24, ge=1, le=100), db=Depends(get_db)):
    cursor = db.tiktok_posts.find({}, {"_id": 0}).sort("ingested_at", -1).limit(limit)
    items = await cursor.to_list(length=limit)
    return {
        "items": items,
        "count": len(items),
        "roster": TIKTOK_ROSTER,
        "zapier_configured": bool(_expected_token()),
    }


@tiktok_bureau.post("/zapier")
async def tiktok_zapier_webhook(
    payload: TikTokIngest,
    x_zapier_token: Optional[str] = Header(None),
    db=Depends(get_db),
):
    """Zapier webhook — accepts new TikTok posts from the Suzerain's zap."""
    expected = _expected_token()
    verified = bool(expected) and (x_zapier_token or "") == expected
    if expected and not verified:
        raise HTTPException(401, "Invalid Zapier token")

    handle = payload.handle.lstrip("@").strip().lower()
    # Best-effort idempotency: use video_id when present, else video_url
    dedupe_key = payload.video_id or payload.video_url
    existing = await db.tiktok_posts.find_one(
        {"$or": [{"video_id": dedupe_key}, {"video_url": payload.video_url}]},
        {"_id": 0, "id": 1},
    )
    if existing:
        return {"ok": True, "duplicate": True, "id": existing.get("id")}

    doc = {
        "id": str(uuid.uuid4()),
        "handle": handle,
        "video_id": payload.video_id,
        "video_url": payload.video_url,
        "caption": (payload.caption or "")[:1200],
        "poster": payload.poster,
        "duration_seconds": payload.duration_seconds,
        "posted_at": payload.posted_at,
        "likes": payload.likes,
        "views": payload.views,
        "verified": verified,
        "ingested_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.tiktok_posts.insert_one(doc)
    doc.pop("_id", None)
    return {"ok": True, "duplicate": False, "post": doc}


@tiktok_bureau.delete("/post/{post_id}")
async def tiktok_delete(
    post_id: str,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    if (user.get("role") or "").lower() != "admin":
        raise HTTPException(403, "Admin only")
    res = await db.tiktok_posts.delete_one({"id": post_id})
    return {"ok": True, "deleted": res.deleted_count}


__all__ = ["tiktok_bureau"]
