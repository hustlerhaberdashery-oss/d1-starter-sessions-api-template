"""
Vigil Bureau · Autonomous Router
================================
Sovereign Vigil · Dead Man's Switch — isolated from the monolith so that if
server.py falters, the panic channel stays clean.

Routes:
  POST /api/vigil/sos        · fires distress beacon (auth OPTIONAL — works even
                               when session is expired)
  GET  /api/vigil/incidents  · lists past dispatches (auth required; admin sees all)

Outbound rails (silent failures, env-driven):
  - Telegram Bot (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID)
  - Twilio SMS   (TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN + TWILIO_FROM + TWILIO_ALERT_TO)

Why lazy imports? `server.py` owns the Mongo handle, JWT helpers and the
`get_current_user` dependency. Importing them at module-load time would create
a circular reference during FastAPI startup. Deferring the import until the
request handler runs is a well-known FastAPI micro-modularization pattern.
"""
from __future__ import annotations

import os
import uuid
from datetime import datetime, timezone
from typing import Optional

import httpx
import jwt
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel

router = APIRouter(prefix="/vigil", tags=["vigil"])

# ---------- Outbound dispatch env (read once at import) ----------
TELEGRAM_BOT_TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN")
TELEGRAM_CHAT_ID = os.environ.get("TELEGRAM_CHAT_ID")
TWILIO_SID = os.environ.get("TWILIO_ACCOUNT_SID")
TWILIO_TOKEN = os.environ.get("TWILIO_AUTH_TOKEN")
TWILIO_FROM = os.environ.get("TWILIO_FROM")
TWILIO_TO = os.environ.get("TWILIO_ALERT_TO")


class VigilSOS(BaseModel):
    lat: Optional[float] = None
    lng: Optional[float] = None
    accuracy: Optional[float] = None
    timestamp: Optional[int] = None
    threat_level: Optional[str] = "RED"
    note: Optional[str] = None


async def _dispatch_vigil(payload: dict) -> list[str]:
    """Fan out the SOS to all configured channels. Silent failures — we never
    let a delivery error bubble up to the Sovereign; the incident is already
    logged in Mongo with dispatch_id."""
    channels: list[str] = []
    msg_lines = [
        f"🚨 VIGIL · {payload.get('threat_level', 'RED')}",
        f"Dispatch ID: {payload['dispatch_id']}",
        f"Sovereign: {payload.get('user_email') or 'anonymous'}",
    ]
    if payload.get("lat") is not None and payload.get("lng") is not None:
        msg_lines.append(f"Lat/Lng: {payload['lat']:.6f}, {payload['lng']:.6f}")
        msg_lines.append(f"Maps: https://maps.google.com/?q={payload['lat']},{payload['lng']}")
    if payload.get("note"):
        msg_lines.append(f"Note: {payload['note']}")
    msg_lines.append(f"Time: {payload['iso_time']}")
    msg = "\n".join(msg_lines)

    # Telegram
    if TELEGRAM_BOT_TOKEN and TELEGRAM_CHAT_ID:
        try:
            async with httpx.AsyncClient(timeout=5) as c:
                r = await c.post(
                    f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage",
                    json={"chat_id": TELEGRAM_CHAT_ID, "text": msg},
                )
                if r.status_code == 200:
                    channels.append("telegram")
        except Exception:
            pass

    # Twilio SMS
    if TWILIO_SID and TWILIO_TOKEN and TWILIO_FROM and TWILIO_TO:
        try:
            async with httpx.AsyncClient(timeout=5, auth=(TWILIO_SID, TWILIO_TOKEN)) as c:
                r = await c.post(
                    f"https://api.twilio.com/2010-04-01/Accounts/{TWILIO_SID}/Messages.json",
                    data={"From": TWILIO_FROM, "To": TWILIO_TO, "Body": msg[:1600]},
                )
                if r.status_code in (200, 201):
                    channels.append("twilio_sms")
        except Exception:
            pass
    return channels


@router.post("/sos")
async def vigil_sos(p: VigilSOS, request: Request):
    """Sovereign Vigil · Dead Man's Switch. Always returns 200 (silent failure).
    Logs incident to `vigil_incidents` with dispatch_id + attempts outbound channels."""
    # Lazy import — resolves after server.py finishes loading.
    from server import db, _secret, JWT_ALGORITHM  # type: ignore  # noqa: E402

    dispatch_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)

    # Auth is OPTIONAL — panic button works even if session expired
    user_id: Optional[str] = None
    user_email: Optional[str] = None
    try:
        token = request.cookies.get("access_token")
        auth = request.headers.get("authorization")
        if auth and auth.lower().startswith("bearer "):
            token = auth.split(" ", 1)[1]
        if token:
            data = jwt.decode(token, _secret(), algorithms=[JWT_ALGORITHM])
            if data and data.get("type") == "access":
                u = await db.users.find_one({"id": data["sub"]}, {"_id": 0, "email": 1, "id": 1})
                if u:
                    user_id = u["id"]
                    user_email = u.get("email")
    except Exception:
        pass

    incident = {
        "id": dispatch_id,
        "dispatch_id": dispatch_id,
        "user_id": user_id,
        "user_email": user_email,
        "lat": p.lat,
        "lng": p.lng,
        "accuracy": p.accuracy,
        "threat_level": p.threat_level or "RED",
        "note": p.note,
        "iso_time": now.isoformat(),
        "client_timestamp": p.timestamp,
        "client_ip": (request.client.host if request.client else None),
        "user_agent": request.headers.get("user-agent"),
    }
    try:
        await db.vigil_incidents.insert_one(dict(incident))
    except Exception:
        pass

    # Fire outbound channels (silent failure semantics)
    channels: list[str] = []
    try:
        channels = await _dispatch_vigil(incident)
    except Exception:
        pass

    return {
        "status": "RECEIVED",
        "dispatch_id": dispatch_id,
        "channels_attempted": channels or [],
        "authenticated": bool(user_id),
    }


@router.get("/incidents")
async def vigil_incidents(request: Request):
    """List this user's past Vigil dispatches (their own only unless admin)."""
    from server import db, get_current_user  # type: ignore  # noqa: E402

    # Manually invoke the dependency — we can't use Depends here in the signature
    # because the function is defined before get_current_user exists at import time.
    user = await get_current_user(request)
    if not user:
        raise HTTPException(401, "Authentication required")

    q = {} if user.get("role") == "admin" else {"user_id": user["id"]}
    rows: list[dict] = []
    async for r in db.vigil_incidents.find(q, {"_id": 0}).sort("iso_time", -1).limit(20):
        rows.append(r)
    return {"incidents": rows}
