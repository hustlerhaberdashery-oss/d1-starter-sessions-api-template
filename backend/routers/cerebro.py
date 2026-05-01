"""
CEREBRO Bureau · Sovereign Dispatch
===================================
Operation: THE SINGULARITY · Pillar 4

ElevenLabs voice-clone TTS. The Suzerain uploads a 1-minute voice sample once,
we register the cloned voice_id, then every text prompt becomes a high-production
MP3 "Sovereign Dispatch" for X / TikTok / Bluesky.

Routes (all admin-only)
-----------------------
GET  /api/cerebro/status            · reveals whether ELEVENLABS_API_KEY is wired
POST /api/cerebro/clone             · upload 1-min WAV/MP3 → creates voice_id
POST /api/cerebro/dispatch          · text → MP3 (base64 in JSON + logs dispatch)
GET  /api/cerebro/dispatches        · recent dispatches log
"""
from __future__ import annotations

import base64
import io
import os
import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel, Field

from routers.common import get_current_user, get_db

cerebro_bureau = APIRouter(tags=["cerebro"])

ELEVENLABS_API_KEY = os.environ.get("ELEVENLABS_API_KEY", "").strip()
SOVEREIGN_VOICE_ID = os.environ.get("ELEVENLABS_VOICE_ID", "").strip()
# Default stock voice (Onyx-alike timbre) if no clone is registered yet
FALLBACK_VOICE_ID = os.environ.get("ELEVENLABS_FALLBACK_VOICE_ID", "pNInz6obpgDQGcFmaJgB").strip()


def _client():
    if not ELEVENLABS_API_KEY:
        raise HTTPException(
            503,
            "ELEVENLABS_API_KEY not configured. Add the key to /app/backend/.env, "
            "then restart backend. Voice clone will activate on next request.",
        )
    from elevenlabs.client import ElevenLabs
    return ElevenLabs(api_key=ELEVENLABS_API_KEY)


def _require_admin(user: dict):
    if (user.get("role") or "").lower() != "admin":
        raise HTTPException(403, "Admin only")


class DispatchRequest(BaseModel):
    text: str = Field(..., min_length=4, max_length=1800)
    voice_id: Optional[str] = None
    stability: float = Field(0.55, ge=0.0, le=1.0)
    similarity_boost: float = Field(0.85, ge=0.0, le=1.0)


@cerebro_bureau.get("/cerebro/status")
async def cerebro_status(user: dict = Depends(get_current_user), db=Depends(get_db)):
    _require_admin(user)
    last_dispatch = await db.cerebro_dispatches.find_one({}, {"_id": 0}, sort=[("created_at", -1)])
    registered_voice = await db.cerebro_voices.find_one({}, {"_id": 0}, sort=[("created_at", -1)])
    return {
        "api_key_configured": bool(ELEVENLABS_API_KEY),
        "sovereign_voice_id": SOVEREIGN_VOICE_ID or (registered_voice or {}).get("voice_id") or None,
        "fallback_voice_id": FALLBACK_VOICE_ID,
        "registered_voice": registered_voice,
        "last_dispatch_at": (last_dispatch or {}).get("created_at"),
        "total_dispatches": await db.cerebro_dispatches.count_documents({}),
    }


@cerebro_bureau.post("/cerebro/clone")
async def clone_voice(
    file: UploadFile = File(...),
    name: str = Form("Sovereign"),
    description: str = Form("Suzerain · CEREBRO Sovereign Dispatch"),
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    _require_admin(user)
    client = _client()
    content = await file.read()
    if not content:
        raise HTTPException(400, "Empty voice sample")
    # ElevenLabs IVC (Instant Voice Cloning)
    try:
        voice = client.voices.ivc.create(
            name=name,
            description=description,
            files=[(file.filename or "sample.mp3", content)],
        )
    except Exception as e:
        raise HTTPException(502, f"ElevenLabs clone failed: {e}")
    voice_id = getattr(voice, "voice_id", None) or (voice.dict() if hasattr(voice, "dict") else {}).get("voice_id")
    if not voice_id:
        raise HTTPException(502, "ElevenLabs returned no voice_id")
    doc = {
        "id": str(uuid.uuid4()),
        "voice_id": voice_id,
        "name": name,
        "description": description,
        "source_filename": file.filename,
        "source_bytes": len(content),
        "created_by": user.get("email"),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.cerebro_voices.insert_one(doc)
    return {"ok": True, "voice_id": voice_id, "name": name}


@cerebro_bureau.post("/cerebro/dispatch")
async def generate_dispatch(
    payload: DispatchRequest,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    _require_admin(user)
    client = _client()
    voice_id = (
        payload.voice_id
        or SOVEREIGN_VOICE_ID
        or ((await db.cerebro_voices.find_one({}, {"_id": 0}, sort=[("created_at", -1)])) or {}).get("voice_id")
        or FALLBACK_VOICE_ID
    )
    try:
        from elevenlabs import VoiceSettings
        settings = VoiceSettings(
            stability=payload.stability,
            similarity_boost=payload.similarity_boost,
        )
        gen = client.text_to_speech.convert(
            text=payload.text,
            voice_id=voice_id,
            model_id="eleven_multilingual_v2",
            voice_settings=settings,
        )
        audio = b""
        for chunk in gen:
            if chunk:
                audio += chunk
    except Exception as e:
        raise HTTPException(502, f"ElevenLabs TTS failed: {e}")
    if not audio:
        raise HTTPException(502, "ElevenLabs returned empty audio")

    b64 = base64.b64encode(audio).decode()
    dispatch_id = str(uuid.uuid4())
    doc = {
        "id": dispatch_id,
        "text": payload.text,
        "voice_id": voice_id,
        "bytes": len(audio),
        "stability": payload.stability,
        "similarity_boost": payload.similarity_boost,
        "created_by": user.get("email"),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.cerebro_dispatches.insert_one(doc)
    return {
        "ok": True,
        "id": dispatch_id,
        "audio_url": f"data:audio/mpeg;base64,{b64}",
        "bytes": len(audio),
        "voice_id": voice_id,
    }


@cerebro_bureau.get("/cerebro/dispatches")
async def list_dispatches(user: dict = Depends(get_current_user), db=Depends(get_db)):
    _require_admin(user)
    cursor = db.cerebro_dispatches.find({}, {"_id": 0}).sort("created_at", -1).limit(50)
    items = await cursor.to_list(length=50)
    return {"dispatches": items, "count": len(items)}


__all__ = ["cerebro_bureau"]
