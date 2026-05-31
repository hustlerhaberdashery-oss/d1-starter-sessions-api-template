"""
Kindle Bureau · Sovereign Narration Engine
==========================================
Public endpoints for the /sovereign-kindle Banned Book Protocol.

POST /api/kindle/narrate          — synthesize 5-600-char excerpt via ElevenLabs
GET  /api/kindle/narrators        — list narrator voice metadata
GET  /api/kindle/health           — confirms ELEVENLABS_API_KEY wired

The endpoint is intentionally PUBLIC (no auth) so the Banned Book Protocol
page can let any visitor hear an agent narrate a passage. Text length is
capped at 600 characters; the IP is rate-limited to 12 calls / hour via an
in-memory bucket to avoid abuse of the founder's ElevenLabs quota.
"""
from __future__ import annotations

import base64
import os
import time
from collections import defaultdict
from typing import Optional

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

kindle_bureau = APIRouter(prefix="/kindle", tags=["kindle"])

ELEVENLABS_API_KEY = (os.environ.get("ELEVENLABS_API_KEY") or "").strip()
SOVEREIGN_VOICE_ID = (os.environ.get("ELEVENLABS_VOICE_ID") or "").strip()
FALLBACK_VOICE_ID = (os.environ.get("ELEVENLABS_FALLBACK_VOICE_ID") or "pNInz6obpgDQGcFmaJgB").strip()

# Public narrator catalog · maps narrator_id -> ElevenLabs voice_id +
# optional pre-recorded preview asset. The frontend uses the same ids.
NARRATORS = {
    "serling":  {"name": "Rod Serling",  "subtitle": "Kindle Host",                       "voice_id": SOVEREIGN_VOICE_ID or FALLBACK_VOICE_ID, "preview_url": None},
    "cerebro":  {"name": "CEREBRO",      "subtitle": "Oracle",                            "voice_id": SOVEREIGN_VOICE_ID or FALLBACK_VOICE_ID, "preview_url": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/ytb88ism_ElevenLabs_2026-04-02T19_49_27_HERCULES.io_ivc_sp100_s50_sb75_v3.mp3"},
    "hercules": {"name": "HERCULES",     "subtitle": "Supreme Intelligence · Freq 2674",  "voice_id": SOVEREIGN_VOICE_ID or FALLBACK_VOICE_ID, "preview_url": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/azq44l2n_HERCULES.io.m4a"},
    "foghorn":  {"name": "Foghorn",      "subtitle": "Sovereign Counsel",                 "voice_id": FALLBACK_VOICE_ID,                       "preview_url": None},
    "ant":      {"name": "The Ant",      "subtitle": "Field Operative",                   "voice_id": FALLBACK_VOICE_ID,                       "preview_url": None},
}

# Simple in-memory rate limit: ip -> [timestamps]
_BUCKET: dict[str, list[float]] = defaultdict(list)
_RATE_WINDOW = 3600.0   # 1 hour
_RATE_LIMIT = 12        # calls per IP per window


class NarrateRequest(BaseModel):
    narrator: str = Field("hercules", description="Narrator id (see /api/kindle/narrators)")
    text: str = Field(..., min_length=5, max_length=600, description="Excerpt to narrate (≤600 chars)")
    book_id: Optional[str] = Field(None, description="Optional book slug for analytics")
    stability: float = Field(0.55, ge=0.0, le=1.0)
    similarity_boost: float = Field(0.85, ge=0.0, le=1.0)


@kindle_bureau.get("/health")
async def kindle_health():
    return {
        "ok": True,
        "elevenlabs_ready": bool(ELEVENLABS_API_KEY),
        "narrators": list(NARRATORS.keys()),
        "fallback_voice_id": FALLBACK_VOICE_ID,
    }


@kindle_bureau.get("/narrators")
async def kindle_narrators():
    out = []
    for nid, n in NARRATORS.items():
        out.append({
            "id": nid,
            "name": n["name"],
            "subtitle": n["subtitle"],
            "preview_url": n["preview_url"],
            "tts_ready": bool(ELEVENLABS_API_KEY and n.get("voice_id")),
        })
    return {"narrators": out, "count": len(out)}


@kindle_bureau.post("/narrate")
async def kindle_narrate(payload: NarrateRequest, request: Request):
    if not ELEVENLABS_API_KEY:
        raise HTTPException(503, "ELEVENLABS_API_KEY not configured · narration unavailable")

    narrator = NARRATORS.get(payload.narrator)
    if not narrator:
        raise HTTPException(404, f"Unknown narrator '{payload.narrator}'")
    voice_id = narrator.get("voice_id") or FALLBACK_VOICE_ID
    if not voice_id:
        raise HTTPException(503, "No ElevenLabs voice configured")

    # Rate limit per client IP
    ip = (request.client.host if request.client else "anon") or "anon"
    now = time.time()
    bucket = [t for t in _BUCKET[ip] if now - t < _RATE_WINDOW]
    if len(bucket) >= _RATE_LIMIT:
        retry_in = int(_RATE_WINDOW - (now - bucket[0]))
        raise HTTPException(429, f"Narration quota reached · retry in {retry_in}s")
    bucket.append(now)
    _BUCKET[ip] = bucket

    # Synthesize via ElevenLabs SDK (lazy import to keep startup fast)
    try:
        from elevenlabs.client import ElevenLabs
        from elevenlabs import VoiceSettings
        client = ElevenLabs(api_key=ELEVENLABS_API_KEY)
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
    except Exception as exc:
        # Surface quota_exceeded as a clean 402 so the frontend can prompt
        # the founder to top up ElevenLabs credits.
        msg = str(exc)
        if "quota_exceeded" in msg or "exceeds your quota" in msg:
            raise HTTPException(
                402,
                "ElevenLabs credit balance is too low to synthesize this excerpt. "
                "Top up at https://elevenlabs.io/app/subscription to re-enable narration.",
            )
        raise HTTPException(502, f"ElevenLabs TTS failed: {msg[:300]}")

    if not audio:
        raise HTTPException(502, "ElevenLabs returned empty audio")

    b64 = base64.b64encode(audio).decode()
    return {
        "ok": True,
        "narrator": payload.narrator,
        "narrator_name": narrator["name"],
        "book_id": payload.book_id,
        "voice_id": voice_id,
        "bytes": len(audio),
        "audio_url": f"data:audio/mpeg;base64,{b64}",
    }


__all__ = ["kindle_bureau"]
