"""
Decree Bureau · Sovereign Broadcasts to the Public Network
==========================================================
Issues a Decree: persists an internal record + optionally fires it to Bluesky
via the free AT-Protocol rail (no paywalled X API required).

Routes (mounted at /api/decree/*):
  POST /issue     · admin-only · title + body + broadcast flag → (db, bsky)
  GET  /recent    · public · last 20 decrees + bluesky uri/web_url
  GET  /channel   · public · bluesky channel metadata (handle, profile URL, live?)
"""
from __future__ import annotations

import os
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from routers.common import get_current_user, get_db
from services.bluesky import broadcast_signal

router = APIRouter(prefix="/decree", tags=["decree"])

DEFAULT_HASHTAGS = "#SZN #HustlerHaberdashery"


class DecreePayload(BaseModel):
    title: str = Field(..., min_length=2, max_length=80)
    body: str = Field(..., min_length=2, max_length=2000)
    urgent: bool = False
    broadcast: bool = True
    hashtags: Optional[str] = None  # override default


def _format_signal(title: str, body: str, hashtags: Optional[str], urgent: bool) -> str:
    prefix = "🚨 " if urgent else ""
    tags = (hashtags or DEFAULT_HASHTAGS).strip()
    return f"{prefix}{title.upper()}\n\n{body.strip()}\n\n{tags}".strip()


@router.post("/issue")
async def issue_decree(
    p: DecreePayload,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    """Admin-only. Persists the decree + (optionally) broadcasts to Bluesky."""
    if user.get("role") != "admin":
        raise HTTPException(403, "Only the Suzerain may issue Decrees.")

    decree_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()

    record = {
        "id": decree_id,
        "title": p.title,
        "body": p.body,
        "urgent": p.urgent,
        "broadcast_requested": p.broadcast,
        "author_id": user["id"],
        "author_email": user.get("email"),
        "created_at": now,
        "bluesky": None,
    }

    signal = None
    if p.broadcast:
        signal_text = _format_signal(p.title, p.body, p.hashtags, p.urgent)
        result = await broadcast_signal(signal_text)
        record["bluesky"] = result
        signal = result

    await db.decrees.insert_one(dict(record))

    return {
        "status": "PUBLISHED",
        "decree_id": decree_id,
        "internal": {"persisted": True},
        "bluesky": signal,
        "public_uplink": (signal or {}).get("web_url") if signal else None,
    }


@router.get("/recent")
async def recent_decrees(db=Depends(get_db)):
    """Public feed of the last 20 decrees (excludes archived)."""
    rows = []
    async for r in (
        db.decrees.find({"archived_at": {"$exists": False}}, {"_id": 0})
        .sort("created_at", -1)
        .limit(20)
    ):
        bsky = r.get("bluesky") or {}
        rows.append(
            {
                "id": r["id"],
                "title": r["title"],
                "body": r["body"],
                "urgent": r.get("urgent", False),
                "created_at": r["created_at"],
                "bluesky_ok": bool(bsky.get("ok")),
                "bluesky_web_url": bsky.get("web_url"),
                "bluesky_uri": bsky.get("uri"),
                "via": r.get("via"),
            }
        )
    return {"decrees": rows}


@router.post("/scrub")
async def scrub_decrees(
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
    days: int = 90,
):
    """Admin-only · soft-archive decrees older than `days`. Preserves the
    ledger (archived_at stamp) while removing them from the public /recent feed.
    Also invoked automatically by the decree_scrubber_loop background task."""
    if user.get("role") != "admin":
        raise HTTPException(403, "Admin only.")
    return await _scrub_decrees(db, days)


async def _scrub_decrees(db, days: int = 90) -> dict:
    """Internal scrub — called by admin endpoint + background cron."""
    now = datetime.now(timezone.utc)
    cutoff = (now - timedelta(days=days)).isoformat()
    stamp = now.isoformat()
    result = await db.decrees.update_many(
        {"created_at": {"$lt": cutoff}, "archived_at": {"$exists": False}},
        {"$set": {"archived_at": stamp, "archive_reason": f"AGE_GT_{days}D"}},
    )
    return {
        "archived": result.modified_count,
        "cutoff_date": cutoff,
        "at": stamp,
        "policy_days": days,
    }


@router.get("/channel")
async def channel_info():
    """Public metadata about the broadcast channel."""
    handle = os.environ.get("BLUESKY_HANDLE")
    has_pw = bool(os.environ.get("BLUESKY_APP_PASSWORD"))
    return {
        "network": "Bluesky (AT Protocol)",
        "handle": handle,
        "profile_url": f"https://bsky.app/profile/{handle}" if handle else None,
        "live": bool(handle) and has_pw,
        "cost": "FREE",
        "comparison": "Free alternative to X API ($100/mo paywall for write access).",
    }
