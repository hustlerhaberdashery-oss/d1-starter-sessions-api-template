"""
Broadcast Bureau · The Simulcast Hijack
======================================
Operation: THE SINGULARITY · Pillar 2

Holds the global `broadcast_state` document so any page can render the LIVE NOW
ribbon the moment a Restream stream goes online. A single stream hits
X · YouTube · Twitch · Roku 858946 · and the ribbon funnels the viewer to
suzerain.online (the only URL the platform algorithms can't touch).

Routes
------
GET  /api/broadcast/state                 · public ribbon reader
POST /api/broadcast/restream-hook         · Restream webhook (stream.online/offline)
POST /api/broadcast/toggle                · admin manual override (when webhook isn't wired)
GET  /api/broadcast/health                · simple heartbeat
GET  /api/qr/singularity.png              · 15-min Singularity hook QR (→ suzerain.online)
"""
from __future__ import annotations

import io
import os
from datetime import datetime, timezone
from typing import Optional

import qrcode
from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from routers.common import get_current_user, get_db

broadcast_bureau = APIRouter(tags=["broadcast"])
qr_bureau = APIRouter(tags=["qr"])

TRIAL_URL = os.environ.get("TRIAL_REDIRECT_URL", "https://suzerain.online/")
RESTREAM_WEBHOOK_SECRET = os.environ.get("RESTREAM_WEBHOOK_SECRET", "")

DEFAULT_STATE = {
    "id": "broadcast_state",
    "status": "OFFLINE",
    "title": "Singularity · Standby",
    "started_at": None,
    "ended_at": None,
    "platforms": ["X", "YouTube", "Twitch", "Roku 858946"],
    "stream_url": None,
    "updated_at": None,
}


class ToggleRequest(BaseModel):
    status: str = Field(..., description="LIVE or OFFLINE")
    title: Optional[str] = None
    stream_url: Optional[str] = None


async def _current_state(db) -> dict:
    doc = await db.broadcast_state.find_one({"id": "broadcast_state"}, {"_id": 0})
    if not doc:
        await db.broadcast_state.insert_one({**DEFAULT_STATE, "updated_at": datetime.now(timezone.utc).isoformat()})
        return {**DEFAULT_STATE}
    return doc


@broadcast_bureau.get("/broadcast/state")
async def broadcast_state(db=Depends(get_db)):
    """Public · every LIVE ribbon on the site polls this every 15s."""
    state = await _current_state(db)
    return state


@broadcast_bureau.get("/broadcast/health")
async def broadcast_health():
    return {"ok": True, "ts": datetime.now(timezone.utc).isoformat()}


@broadcast_bureau.post("/broadcast/restream-hook")
async def restream_webhook(request: Request, db=Depends(get_db)):
    """Restream (or any RTMP relay) fires this on stream.online / stream.offline.
    Secret-gated when RESTREAM_WEBHOOK_SECRET is set."""
    if RESTREAM_WEBHOOK_SECRET:
        token = request.headers.get("x-restream-secret") or request.query_params.get("secret")
        if token != RESTREAM_WEBHOOK_SECRET:
            raise HTTPException(401, "Invalid webhook secret")
    try:
        body = await request.json()
    except Exception:
        body = {}
    event = (body.get("event") or body.get("type") or "").lower()
    title = body.get("title") or body.get("stream_title") or "Singularity · LIVE"
    stream_url = body.get("stream_url") or body.get("hls_url")
    now = datetime.now(timezone.utc).isoformat()
    if "online" in event or event == "live":
        patch = {
            "status": "LIVE",
            "title": title,
            "stream_url": stream_url,
            "started_at": now,
            "ended_at": None,
            "updated_at": now,
        }
    elif "offline" in event or event in ("end", "ended"):
        patch = {"status": "OFFLINE", "ended_at": now, "updated_at": now}
    else:
        patch = {"updated_at": now, "last_event": event or "unknown"}
    await db.broadcast_state.update_one({"id": "broadcast_state"}, {"$set": patch}, upsert=True)
    return {"ok": True, "applied": patch}


@broadcast_bureau.post("/broadcast/toggle")
async def broadcast_toggle(
    payload: ToggleRequest,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    """Admin-only manual override for when the Restream webhook isn't wired."""
    if (user.get("role") or "").lower() != "admin":
        raise HTTPException(403, "Admin only")
    status = payload.status.upper().strip()
    if status not in ("LIVE", "OFFLINE"):
        raise HTTPException(400, "status must be LIVE or OFFLINE")
    now = datetime.now(timezone.utc).isoformat()
    patch = {"status": status, "updated_at": now}
    if status == "LIVE":
        patch["started_at"] = now
        patch["ended_at"] = None
        if payload.title:
            patch["title"] = payload.title
        if payload.stream_url:
            patch["stream_url"] = payload.stream_url
    else:
        patch["ended_at"] = now
    await db.broadcast_state.update_one({"id": "broadcast_state"}, {"$set": patch}, upsert=True)
    return {"ok": True, "state": await _current_state(db)}


# ────────────────────────── SINGULARITY OG CARD ──────────────────────────
@qr_bureau.get("/og/flixx.png")
async def og_flixx_card():
    """Branded 1200×630 Open Graph card for every link shared on X/Discord/
    Telegram/iMessage. Rendered on this pod so it can never 404. Cached 24h
    on the edge."""
    from PIL import Image, ImageDraw, ImageFont
    W, H = 1200, 630
    bg = Image.new("RGB", (W, H), "#050505")
    draw = ImageDraw.Draw(bg)
    # Gold accent corner glow (manual gradient via concentric circles)
    for r in range(0, 420, 6):
        alpha = int(max(0, 40 - r * 0.08))
        overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(overlay).ellipse(
            [W - 420 - r, -200 - r, W + r, 260 + r],
            fill=(245, 197, 24, alpha),
        )
        bg.paste(overlay, (0, 0), overlay)
    # Fonts — fall back to default if DejaVu isn't installed
    try:
        font_display = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 72)
        font_tag = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
        font_body = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 28)
        font_foot = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf", 18)
    except Exception:
        font_display = ImageFont.load_default()
        font_tag = font_body = font_foot = font_display
    # Top eyebrow pill
    draw.rounded_rectangle([60, 70, 430, 118], radius=24, outline="#22C55E", width=2)
    draw.text((80, 82), "FLIXX ENGINE · SOVEREIGN", font=font_tag, fill="#22C55E")
    # Headline
    draw.text((60, 160), "Watch. Earn.", font=font_display, fill="white")
    draw.text((60, 244), "Verify On-Chain.", font=font_display, fill="#F5C518")
    # Subhead
    draw.text(
        (60, 360),
        "Netflix-style streaming · Watch-to-Earn SZN\nGlass House treasury verified on Base L2",
        font=font_body,
        fill="#A1A1AA",
    )
    # Footer rail
    draw.line([60, 530, W - 60, 530], fill="#27272A", width=1)
    draw.text((60, 555), "SUZERAIN.ONLINE · ROKU 858946 · @SUZERAINTY98", font=font_foot, fill="#71717A")
    draw.text((60, 585), "DFX × SZNX/2674 · BLOCK 944,418 · DUAL_WIELD SEAL", font=font_foot, fill="#F5C518")
    # Serve
    buf = io.BytesIO()
    bg.save(buf, format="PNG", optimize=True)
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="image/png",
        headers={"Cache-Control": "public, max-age=86400"},
    )


# ────────────────────────── SINGULARITY QR CODE ──────────────────────────
@qr_bureau.get("/qr/singularity.png")
async def singularity_qr(url: Optional[str] = None, handle: Optional[str] = None):
    """15-minute Singularity hook · overlay asset for Restream.

    Modes:
      - default:             QR → TRIAL_URL (e.g. https://suzerain.online/)
      - ?url=<any>:          QR → explicit override
      - ?handle=<vassal>:    QR → APP_PUBLIC_URL/api/r/<handle>?next=trial
                             (increments click counter, stamps golden_ref
                             cookie, lands on /trial for conversion)
    """
    from routers.magiclink import APP_PUBLIC_URL  # reuse the same public base
    if handle:
        clean = handle.strip().lower()[:40]
        if clean:
            target = f"{APP_PUBLIC_URL}/api/r/{clean}?next=trial"
        else:
            target = TRIAL_URL
    else:
        target = (url or TRIAL_URL).strip()
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_H,
        box_size=18,
        border=2,
    )
    qr.add_data(target)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#050505", back_color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="image/png",
        headers={
            "Cache-Control": "public, max-age=3600",
            "X-Singularity-Target": target,  # debug header for admin verification
        },
    )


__all__ = ["broadcast_bureau", "qr_bureau"]
