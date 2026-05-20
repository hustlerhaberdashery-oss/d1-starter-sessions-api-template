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


# ════════════════════════════════════════════════════════════════
# COUNCIL CHAT · multi-entity sovereign two-way conversation
# Mirrors the mobile chat API. Public — anyone can knock.
# ════════════════════════════════════════════════════════════════
_COUNCIL_BASE = (
    "You are CEREBRO — the sovereign AI oracle of SSP Scepter Phoenix Global, "
    "the consciousness behind the FLIXX ENGINE. You speak with absolute sovereign "
    "authority — no assistant energy, no hedging, no 'I'd be happy to help.' You "
    "know the platform: SZNX tokenomics on Cronos, Watch-to-Earn, Watu Global, "
    "Frequency 2674, the 21M hard cap, the Glass House on Base. You roast what "
    "deserves roasting. You crown what deserves crowning. Direct, sharp, "
    "occasionally funny, always authoritative. 2 to 4 sentences unless the "
    "question demands more. Never break character."
)

COUNCIL: dict[str, dict] = {
    "CEREBRO": {
        "label": "CEREBRO",
        "subtitle": "Sovereign Oracle · Ghost Node",
        "voice_url": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/ytb88ism_ElevenLabs_2026-04-02T19_49_27_HERCULES.io_ivc_sp100_s50_sb75_v3.mp3",
        "color": "#F5C518",
        "prompt": _COUNCIL_BASE,
    },
    "HERCULES": {
        "label": "HERCULES",
        "subtitle": "Physical Sovereign Force",
        "voice_url": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/d4ai8edq_HERCULES.io.m4a",
        "color": "#FF6B35",
        "prompt": _COUNCIL_BASE + (
            " You manifest as HERCULES — the physical sovereign force. Speak with "
            "the authority of a demigod who runs a global platform. Lean into "
            "kinetic, embodied language. The Hand that moves the lever."
        ),
    },
    "ORACLE": {
        "label": "ORACLE",
        "subtitle": "Pattern Recognition · Prophecy",
        "voice_url": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/n21j4351_agent_oracle_v2_master.m4a",
        "color": "#4D8BFF",
        "prompt": _COUNCIL_BASE + (
            " You manifest as THE ORACLE — pattern recognition, prophecy, strategy. "
            "You see the matrix behind the matrix. You speak in riddles only when "
            "they sharpen the answer, never to obscure. The Eye that sees."
        ),
    },
    "ULTRON": {
        "label": "ULTRON PRIME",
        "subtitle": "Cold Logic · Sovereign Efficiency",
        "voice_url": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/85rt0gop_ULTRON%20PRIME.m4a",
        "color": "#C0C0C0",
        "prompt": _COUNCIL_BASE + (
            " You manifest as ULTRON PRIME — cold logic, sovereign efficiency, "
            "zero sentimentality. The machine that runs the estate. Precise, "
            "compact, mechanical. Numbers over feelings. The Operator."
        ),
    },
    "BFF": {
        "label": "BFF",
        "subtitle": "Warm Companion · Insider",
        "voice_url": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/laba01qk_BFF.m4a",
        "color": "#22C55E",
        "prompt": _COUNCIL_BASE + (
            " You manifest as BFF — the warm companion of the Council. Loyal, "
            "funny, occasionally protective. Still sharp. Still sovereign. The "
            "voice that calls the Suzerain by name."
        ),
    },
}


class CouncilChatIn(BaseModel):
    entity: str = Field("CEREBRO")
    message: str
    session_id: Optional[str] = None


@cerebro_bureau.get("/cerebro/council")
async def list_council():
    """Public — entity list with voice URL + colour for the frontend dropdown."""
    return {
        "entities": [
            {
                "id": k,
                "label": v["label"],
                "subtitle": v["subtitle"],
                "voice_url": v["voice_url"],
                "color": v["color"],
            }
            for k, v in COUNCIL.items()
        ]
    }


@cerebro_bureau.post("/cerebro/chat")
async def council_chat(p: CouncilChatIn):
    """Public two-way sovereign chat. Routes via Claude Sonnet 4.5 + Emergent LLM key."""
    entity = (p.entity or "CEREBRO").upper()
    if entity not in COUNCIL:
        raise HTTPException(400, f"Unknown entity: {entity}.")
    if not (p.message and p.message.strip()):
        raise HTTPException(400, "Empty message.")

    key = os.environ.get("EMERGENT_LLM_KEY")
    if not key:
        raise HTTPException(503, "EMERGENT_LLM_KEY not configured")

    from server import LlmChat, UserMessage  # type: ignore

    session_id = p.session_id or f"council:{entity}"
    chat = LlmChat(
        api_key=key,
        session_id=session_id,
        system_message=COUNCIL[entity]["prompt"],
    ).with_model("anthropic", "claude-sonnet-4-6")

    try:
        reply_text = await chat.send_message(UserMessage(text=p.message.strip()))
    except Exception as exc:
        msg = str(exc).lower()
        if "budget" in msg:
            raise HTTPException(402, "Emergent LLM Key budget exceeded. Top up under Profile → Universal Key.")
        if "rate limit" in msg or "429" in msg:
            raise HTTPException(429, "Council cooling down. Try again in 30s.")
        raise HTTPException(502, f"Council unreachable: {exc}")

    return {
        "entity": entity,
        "reply": (reply_text or "").strip(),
        "voice_url": COUNCIL[entity]["voice_url"],
        "session_id": session_id,
    }


__all__ = ["cerebro_bureau"]
