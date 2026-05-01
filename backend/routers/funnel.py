"""
Funnel Bureau · FLIXX-TROJAN-HORSE-001
======================================
Operation: THE SINGULARITY · The Trojan Horse

Two-tier broadcast funnel:
  bait_tier    · 45-min cap on Web2 simulcast, hard fade to blackout card
                 (the 44:30 cut is enforced by Restream Studio overlay; this
                  bureau exposes the same cutoff to the in-app player)
  premium_vault · 4K uncut, 2h 07m, gated by:
                  - SZNX hold (any positive balance, configurable threshold)
                  - active Free Trial session (within FREE_TRIAL_DAYS of register)
                  - Roku 858946 device-link (header X-Roku-Device-Id matches a
                    record in roku_links collection)

Routes
------
GET  /api/player/tier              · auth-aware tier resolver (premium|bait)
GET  /api/funnel/blackout-card     · public · text + CTAs for the 45:00 fade
POST /api/earn                     · alias of /api/sznx/watch-ping (the spec's
                                     external code expects this exact path)
POST /api/auth/roku-link           · admin-only · binds Roku device → user
GET  /api/auth/roku-link/me        · self · current Roku link status
"""
from __future__ import annotations

import os
from datetime import datetime, timezone, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel, EmailStr, Field

from routers.common import get_current_user, get_db, get_optional_user

funnel_bureau = APIRouter(tags=["funnel"])

BAIT_CUTOFF_SECONDS = int(os.environ.get("BAIT_CUTOFF_SECONDS", "2700"))     # 45:00
BLACKOUT_HOLD_SECONDS = int(os.environ.get("BLACKOUT_HOLD_SECONDS", "5"))    # 5s hold
PREMIUM_RUNTIME_SECONDS = int(os.environ.get("PREMIUM_RUNTIME_SECONDS", "7620"))  # 2h 07m
FREE_TRIAL_DAYS = int(os.environ.get("FREE_TRIAL_DAYS", "3"))
SZNX_PREMIUM_THRESHOLD = int(os.environ.get("SZNX_PREMIUM_THRESHOLD", "1"))
ROKU_CHANNEL = os.environ.get("ROKU_CHANNEL", "858946")
TRIAL_URL = os.environ.get("TRIAL_REDIRECT_URL", "https://suzerain.online/").rstrip("/")


def _premium_reasons(user: Optional[dict], roku_device_id: Optional[str], roku_record: Optional[dict]) -> list[str]:
    reasons: list[str] = []
    if roku_device_id and roku_record:
        # Treat Roku 858946 device link as a sovereign passport.
        reasons.append(f"ROKU_LINK · channel {ROKU_CHANNEL}")
        return reasons
    if not user:
        return reasons
    bal = int(user.get("sznx_balance") or 0)
    if bal >= SZNX_PREMIUM_THRESHOLD:
        reasons.append(f"SZNX_HOLD · balance={bal}")
    created = user.get("created_at")
    if created:
        try:
            created_dt = datetime.fromisoformat(str(created).replace("Z", "+00:00"))
            if datetime.now(timezone.utc) - created_dt < timedelta(days=FREE_TRIAL_DAYS):
                reasons.append(f"FREE_TRIAL · {FREE_TRIAL_DAYS}d window")
        except Exception:
            pass
    if (user.get("role") or "").lower() == "admin":
        reasons.append("ADMIN_PASSTHROUGH")
    return reasons


@funnel_bureau.get("/player/tier")
async def player_tier(
    request: Request,
    x_roku_device_id: Optional[str] = Header(None, alias="X-Roku-Device-Id"),
    user=Depends(get_optional_user),
    db=Depends(get_db),
):
    """Anonymous callers get bait tier with the 45:00 cutoff. Authenticated
    callers escalate to premium when ANY gate fires (SZN hold / free trial /
    Roku link / admin)."""
    roku_record = None
    if x_roku_device_id:
        roku_record = await db.roku_links.find_one(
            {"device_id": x_roku_device_id.strip(), "active": True}, {"_id": 0}
        )
    reasons = _premium_reasons(user, x_roku_device_id, roku_record)
    is_premium = bool(reasons)
    return {
        "tier": "premium" if is_premium else "bait",
        "reasons": reasons,
        "cutoff_seconds": None if is_premium else BAIT_CUTOFF_SECONDS,
        "premium_runtime_seconds": PREMIUM_RUNTIME_SECONDS,
        "blackout_hold_seconds": BLACKOUT_HOLD_SECONDS,
        "user_email": (user or {}).get("email"),
        "evaluated_at": datetime.now(timezone.utc).isoformat(),
    }


@funnel_bureau.get("/funnel/blackout-card")
async def blackout_card():
    """Static spec for the 45:00 blackout card · used by both the in-app
    player and external Restream overlay generators."""
    return {
        "headline": "THE FREE SIGNAL ENDS HERE",
        "rule": "Web2 algorithms throttle culture. The Sovereign Signal does not.",
        "ctas": [
            {"label": f"Roku {ROKU_CHANNEL}", "url": f"https://www.roku.com/channels/{ROKU_CHANNEL}"},
            {"label": "suzerain.online", "url": TRIAL_URL},
        ],
        "footer": "4K · UNCUT · WATCH-TO-EARN SZNX",
        "voice_cue": (
            "The free signal ends here. Web2 algorithms throttle culture. "
            "The full broadcast — uncut, four-K, no skips — continues on the "
            "Sovereign Signal. Roku channel eight-five-eight, nine-four-six. "
            "Or claim your seat at suzerain.online."
        ),
        "cutoff_seconds": BAIT_CUTOFF_SECONDS,
        "blackout_hold_seconds": BLACKOUT_HOLD_SECONDS,
    }


# ────────────── /api/earn alias ──────────────
class EarnPayload(BaseModel):
    content_id: Optional[str] = None
    module: Optional[str] = None
    sector: Optional[str] = None
    seconds_watched: Optional[int] = Field(None, ge=0, le=86400)


@funnel_bureau.post("/earn")
async def earn_alias(
    payload: EarnPayload,
    user: dict = Depends(get_current_user),
):
    """Spec'd alias of /api/sznx/watch-ping. The external services/watch_earn.js
    calls POST /api/earn every 60s of playback; this endpoint mirrors the
    canonical heartbeat exactly so we don't fork the ledger."""
    from server import watch_ping, WatchPing
    return await watch_ping(
        WatchPing(
            content_id=payload.content_id,
            module=payload.module,
            sector=payload.sector,
        ),
        user,
    )


# ────────────── Roku device link ──────────────
class RokuLinkRequest(BaseModel):
    device_id: str = Field(..., min_length=4, max_length=80)
    email: EmailStr
    note: Optional[str] = None


@funnel_bureau.post("/auth/roku-link")
async def link_roku(
    payload: RokuLinkRequest,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    if (user.get("role") or "").lower() != "admin":
        raise HTTPException(403, "Admin only")
    target = await db.users.find_one({"email": payload.email.lower().strip()}, {"_id": 0})
    if not target:
        raise HTTPException(404, f"No vassal with email {payload.email}")
    doc = {
        "device_id": payload.device_id.strip(),
        "channel": ROKU_CHANNEL,
        "user_id": target["id"],
        "email": target["email"],
        "active": True,
        "note": payload.note or "",
        "linked_at": datetime.now(timezone.utc).isoformat(),
        "linked_by": user.get("email"),
    }
    await db.roku_links.update_one(
        {"device_id": doc["device_id"]},
        {"$set": doc},
        upsert=True,
    )
    return {"ok": True, "link": doc}


@funnel_bureau.get("/auth/roku-link/me")
async def my_roku_link(user: dict = Depends(get_current_user), db=Depends(get_db)):
    cursor = db.roku_links.find({"user_id": user["id"], "active": True}, {"_id": 0})
    items = await cursor.to_list(length=20)
    return {"links": items, "count": len(items), "channel": ROKU_CHANNEL}


__all__ = ["funnel_bureau"]
