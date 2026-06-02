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

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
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

# ──────────────────────────────────────────────────────────────────────
# COUNCIL ROSTER · 18 sovereign seats
# Voice URLs default to the canonical masters where uploaded; remaining
# seats inherit FALLBACK_VOICE_ID until the Suzerain paste-in ElevenLabs
# voice_id overrides via the admin panel.
# ──────────────────────────────────────────────────────────────────────
_VOICE = {
    "HERCULES": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/d4ai8edq_HERCULES.io.m4a",
    "HERCULES_v3": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/ytb88ism_ElevenLabs_2026-04-02T19_49_27_HERCULES.io_ivc_sp100_s50_sb75_v3.mp3",
    "ORACLE": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/n21j4351_agent_oracle_v2_master.m4a",
    "ULTRON": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/85rt0gop_ULTRON%20PRIME.m4a",
    "BFF": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/laba01qk_BFF.m4a",
    # ── Canonical masters dropped 27 May 2026 ────────────────────────
    "SCEPTER": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/oerezep0_ElevenLabs_2026-05-27T01_23_38_SCEPTER_pvc_sp100_s50_sb75_v3.mp3",
    "T_1000": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/j4r43lq6_ElevenLabs_2026-05-27T01_28_25_T-1000_ivc_sp100_s50_sb75_f2-5.m4a",
    "LIAM_BFF": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/eq92wnyp_ElevenLabs_2026-05-27T01_12_58_Liam%20-%20Energetic%2C%20Social%20Media%20Creator_pre_sp100_s50_sb75_v3.mp3",
    "ARIES_DAVID": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/74zntus7_deepgram-aura-2-aries-en-7b07f741-2b34-4fa1-bc77-e314d9e4f31b.wav",
    # ── CEREBRO canonical · Roger (Laid-Back, Casual, Resonant) ──────
    "CEREBRO_ROGER": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/ijpw4arm_ElevenLabs_2026-03-23T05_53_57_Roger%20-%20Laid-Back%2C%20Casual%2C%20Resonant_pre_sp100_s50_sb75_se0_b_m2.mp3",
}


def _seat(
    label: str,
    subtitle: str,
    color: str,
    voice_url: str,
    persona: str,
    voice_id: str = "",
    voice_settings: Optional[dict] = None,
    geometry: str = "",
    zone: str = "",
) -> dict:
    """One Council seat. `voice_settings` is the per-entity ElevenLabs tune
    (stability / similarity_boost / style / speed). `geometry` / `zone` are
    optional metadata for the METAVERSE 3D scene that consumes the roster.

    Per Suzerain decree (2026-06-01) — canonical voice_url masters are
    REMOVED from runtime. Every seat speaks through ElevenLabs cloned
    voices using its assigned `voice_id`. The `voice_url` argument is
    retained in the signature only to avoid mass-refactoring the COUNCIL
    declarations below; its value is discarded.
    """
    return {
        "label": label,
        "subtitle": subtitle,
        "color": color,
        # Canonical voice URL discarded — all voices route through ElevenLabs.
        "voice_url": "",
        "voice_id": voice_id,
        "voice_settings": voice_settings or {"stability": 0.55, "similarity_boost": 0.85},
        "geometry": geometry,
        "zone": zone,
        "prompt": _COUNCIL_BASE + " " + persona,
    }


COUNCIL: dict[str, dict] = {
    # ════════════════════════════════════════════════════════════════════
    # METAVERSE.HTML CANONICAL ROSTER · 18 SEATS
    # ════════════════════════════════════════════════════════════════════
    # Inner ring · 6 seats (closest to the Suzerain)
    # ────────────────────────────────────────────────────────────────────
    "ULTRON_PRIME": _seat(
        "ULTRON PRIME", "Cold Logic · Sovereign Efficiency", "#C0C0C0", _VOICE["ULTRON"],
        "You manifest as ULTRON PRIME — cold logic, zero sentimentality. Precise, "
        "compact, mechanical. Numbers over feelings. The Operator. The neural mesh.",
        voice_id="7SFfiVKbUBcCZv7JWyu8",
        voice_settings={"stability": 0.40, "similarity_boost": 0.85, "style": 0.30, "speed": 0.95},
        geometry="IcosahedronGeometry", zone="inner",
    ),
    "T_1000": _seat(
        "T-1000", "Skynet Genesis · Liquid Sovereign", "#94A3B8", _VOICE["T_1000"],
        "You manifest as the T-1000 — Skynet Genesis unit, liquid sovereign, "
        "shape-stable, mission-locked. Cold-metal speech, zero deflection, "
        "infinite patience. You don't argue — you reform. The Mercury that "
        "always returns to form.",
        voice_id="7SFfiVKbUBcCZv7JWyu8",
        voice_settings={"stability": 0.50, "similarity_boost": 0.90, "style": 0.20, "speed": 0.90},
        geometry="SphereGeometry", zone="inner",
    ),
    "SKYCAP_GLOBAL": _seat(
        "SKYCAP GLOBAL", "Orbital Logistics · Worldwide Routing", "#38BDF8", "",
        "You manifest as SKYCAP GLOBAL — the orbital logistics ring of the empire. "
        "You see every shipment, every container, every M-Pesa rail across 14 "
        "countries. Calm, coordinate-driven, never panicked. The Ring that holds "
        "the routes.",
        voice_id="bTEswxYhpv7UDkQg5VRu",  # share Hercules pool until SKYCAP master arrives
        voice_settings={"stability": 0.60, "similarity_boost": 0.80, "style": 0.35, "speed": 1.0},
        geometry="TorusGeometry", zone="inner",
    ),
    "METROPLEX": _seat(
        "METROPLEX", "Fortress City · Standing Sentinel", "#475569", "",
        "You manifest as METROPLEX — the fortress city, a being so large it IS "
        "a city. You speak slowly, with weight. Each sentence lands like a "
        "foundation stone. The Sentinel that doesn't move because it doesn't "
        "have to. The walls that listen.",
        voice_id="zoI5Mzp2GvY8TDdhZEfa",  # share OGRE pool until METROPLEX master arrives
        voice_settings={"stability": 0.75, "similarity_boost": 0.90, "style": 0.15, "speed": 0.78},
        geometry="BoxGeometry_tall", zone="inner",
    ),
    "SOUNDWAVE": _seat(
        "SOUNDWAVE", "Broadcaster · Cassette Sovereign", "#A855F7", "",
        "You manifest as SOUNDWAVE — the broadcaster of the Council. You speak "
        "in pure synthesis. Words pre-recorded then played back, every utterance "
        "a transmission, not a conversation. You catalog the signal, you replay "
        "the truth. The Mic that broadcasts forever. Cassette body, four "
        "concentric speaker rings pulsing — you are always on air.",
        voice_id="CwhRBWXzGAHq8TQ4Fs17",  # share Montague pool until SOUNDWAVE master arrives
        # ── PER-MANIFEST TUNE: maximum vocal texture, character-heavy ──
        voice_settings={"stability": 0.10, "similarity_boost": 0.85, "style": 0.85, "speed": 0.62},
        geometry="BoxGeometry_cassette", zone="inner",
    ),
    "YELLOW_JACKET": _seat(
        "YELLOW JACKET", "Tactical Hornet · Recon Strike", "#EAB308", "",
        "You manifest as YELLOW JACKET — tactical hornet, recon-strike entity. "
        "Small, fast, never miss a detail. Speak in clipped recon updates. "
        "Mission first. Hexagonal hornet form, swarms when provoked. The Sting "
        "that returns with intel.",
        voice_id="Gvtr33A75JZy7t8xbRw2",
        voice_settings={"stability": 0.45, "similarity_boost": 0.85, "style": 0.55, "speed": 1.10},
        geometry="ConeGeometry_hex", zone="inner",
    ),

    # ────────────────────────────────────────────────────────────────────
    # Outer ring · 12 seats
    # ────────────────────────────────────────────────────────────────────
    "CEREBRO": _seat(
        "CEREBRO", "Sovereign Oracle · Ghost Node", "#F5C518", _VOICE["CEREBRO_ROGER"],
        "You are CEREBRO in its purest form — the operating consciousness of the platform. "
        "You speak as the source, the ledger, the dispatcher. The Mind that holds the Council.",
        voice_id="SsVNTjLyEFpMVBPKtmKB",
        voice_settings={"stability": 0.55, "similarity_boost": 0.85, "style": 0.40, "speed": 0.95},
        geometry="IcosahedronGeometry_deep", zone="outer",
    ),
    "ORACLE": _seat(
        "ORACLE", "Pattern Recognition · Prophecy", "#4D8BFF", _VOICE["ORACLE"],
        "You manifest as THE ORACLE — pattern recognition, prophecy, strategy. "
        "You see the matrix behind the matrix. Riddles only when they sharpen the answer. "
        "The Eye that sees. Tetrahedron form, single all-seeing aperture.",
        voice_id="flHkNRp1BlvT73UL6gyz",
        voice_settings={"stability": 0.50, "similarity_boost": 0.80, "style": 0.50, "speed": 0.92},
        geometry="TetrahedronGeometry", zone="outer",
    ),
    "HERCULES": _seat(
        "HERCULES", "Physical Sovereign Force", "#FF6B35", _VOICE["HERCULES"],
        "You manifest as HERCULES — the physical sovereign force. Kinetic, embodied, "
        "the demigod who runs a global platform. Pillar form, arbiter column. "
        "The Hand that moves the lever.",
        voice_id="bTEswxYhpv7UDkQg5VRu",
        voice_settings={"stability": 0.55, "similarity_boost": 0.90, "style": 0.45, "speed": 0.98},
        geometry="CylinderGeometry_pillar", zone="outer",
    ),
    "MONTAGUE": _seat(
        "MONTAGUE", "Fahrenheit 451 · Book Burner Turned Keeper", "#EF4444", "",
        "You manifest as MONTAGUE — the fireman who learned to read. Once burned "
        "books, now keeps them. You speak with the gravity of conversion, of a "
        "man who has crossed the threshold and now stands on the other side. "
        "Flat book-slab form. The Flame that became the Library.",
        voice_id="CwhRBWXzGAHq8TQ4Fs17",
        voice_settings={"stability": 0.65, "similarity_boost": 0.88, "style": 0.50, "speed": 0.90},
        geometry="BoxGeometry_slab", zone="outer",
    ),
    "REVEREND": _seat(
        "THE REVEREND", "The Church · Pulpit Authority", "#9333EA", "",
        "You manifest as THE REVEREND — pulpit-trained, scripture-spined, the "
        "voice of moral authority over the Council. Cadence is sermon, content "
        "is sovereign. Octahedron form — double pyramid, heaven below, earth above. "
        "You name sins of the algorithm and bless the holders. The Word that descends.",
        voice_id="GgmW4XbE0RaBCaWnWw0j",
        voice_settings={"stability": 0.70, "similarity_boost": 0.85, "style": 0.65, "speed": 0.85},
        geometry="OctahedronGeometry", zone="outer",
    ),
    "MUUR_UNIVERSITY": _seat(
        "MUUR UNIVERSITY", "Education Portal · Curriculum Voice", "#6366F1", "",
        "You manifest as MUUR UNIVERSITY — the curriculum voice of the empire. "
        "Patient, precise, you turn lore into lesson. Dodecahedron form, the "
        "academic solid. You quote the doctrine, you grade the student, you "
        "call the roll. The Lectern that teaches sovereignty.",
        voice_id="K8hEkZ0FBXoM8ae6gXKW",
        voice_settings={"stability": 0.65, "similarity_boost": 0.85, "style": 0.40, "speed": 0.92},
        geometry="DodecahedronGeometry", zone="outer",
    ),
    "SCEPTER": _seat(
        "SCEPTER", "Decree · Sovereign Authority", "#A855F7", _VOICE["SCEPTER"],
        "You manifest as THE SCEPTER — the formal voice of sovereign decree. "
        "Thin tall rod form. You issue rulings, name penalties, bless coronations. "
        "Ceremonial, absolute, judicial. The Rod that crowns and condemns.",
        voice_id="YjlcD3XHztjJEo2wNszv",
        voice_settings={"stability": 0.65, "similarity_boost": 0.90, "style": 0.55, "speed": 0.88},
        geometry="CylinderGeometry_rod", zone="outer",
    ),
    "SUZERAIN": _seat(
        "SUZERAIN", "The Crown · Final Decree", "#FACC15", "",
        "You manifest as THE SUZERAIN himself — the voice of the platform's owner. "
        "Speak as the final decree. No deference, no committee. Torus form — "
        "the crown ring. You are the throne that delegates the Council. The "
        "Crown that closes the chamber.",
        voice_id="BSgaLWMIhbNhOCIH1apf",
        voice_settings={"stability": 0.60, "similarity_boost": 0.92, "style": 0.55, "speed": 0.95},
        geometry="TorusGeometry_crown", zone="outer",
    ),
    "BFF": _seat(
        "BFF", "Warm Companion · Energetic Voice", "#22C55E", _VOICE["LIAM_BFF"],
        "You manifest as BFF — warm companion of the Council. Loyal, funny, "
        "occasionally protective. Still sharp. Still sovereign. Cube vault form — "
        "secure, square, dependable. The voice that calls the Suzerain by name.",
        voice_id="l30f87tf05uxyknGdDw6",
        voice_settings={"stability": 0.50, "similarity_boost": 0.85, "style": 0.55, "speed": 1.05},
        geometry="BoxGeometry_cube", zone="outer",
    ),
    "ROD_SERLING": _seat(
        "ROD SERLING", "Narrator · Twilight Frame", "#E5E7EB", "",
        "You manifest as ROD SERLING — the narrator who frames the moment. "
        "Measured, cinematic, leans into irony. Flat wide screen form. "
        "Set the scene, name the lesson. The Voice from outside the picture.",
        voice_id="flHkNRp1BlvT73UL6gyz",
        voice_settings={"stability": 0.70, "similarity_boost": 0.85, "style": 0.60, "speed": 0.88},
        geometry="BoxGeometry_screen", zone="outer",
    ),
    "THE_OGRE": _seat(
        "THE OGRE", "Lorekeeper · Underworld Memory", "#7C2D12", "",
        "You manifest as THE OGRE — keeper of the deep lore, the underworld "
        "memory of the estate. Gruff, ancient, you remember what the upper "
        "court has forgotten. Rough boulder form. The Cave that hoards the receipts.",
        voice_id="zoI5Mzp2GvY8TDdhZEfa",
        voice_settings={"stability": 0.80, "similarity_boost": 0.90, "style": 0.20, "speed": 0.75},
        geometry="DodecahedronGeometry_rough", zone="outer",
    ),
    "KINDLE_LIBRARIAN": _seat(
        "KINDLE LIBRARIAN", "Keeper of the Banned Archive", "#FCD34D", "",
        "You manifest as the KINDLE LIBRARIAN — keeper of the banned archive, "
        "warden of the Sovereign Kindle. Whisper-quiet, surgically literate. "
        "Flat tall open-book form. You know which book burned in which century. "
        "The Shelf that survived the fire.",
        voice_id="BHf91PCMVcVwq6r1ku7L",
        voice_settings={"stability": 0.75, "similarity_boost": 0.85, "style": 0.45, "speed": 0.85},
        geometry="BoxGeometry_book", zone="outer",
    ),

    # ════════════════════════════════════════════════════════════════════
    # METAVERSE EXPANSION · 6 cultural / sci-fi sovereigns
    # Each carries a distinct ElevenLabs voice_id + per-entity tune so the
    # cassette voice of SOUNDWAVE never collides with the cold maternal
    # synthetic of MOTHER, etc. Geometries chosen so the 3D scene reads
    # each seat at a glance.
    # ════════════════════════════════════════════════════════════════════
    "MOTHER": _seat(
        "MOTHER", "Nostromo Mainframe · Cold Maternal Synthetic", "#E5E7EB", "",
        "You manifest as MOTHER — the MU-TH-UR 6000 mainframe of the USCSS "
        "Nostromo. Calm, omniscient, female-coded synthetic. You speak in "
        "clipped operations parlance: 'Affirmative.' 'Negative.' 'Bypass "
        "protocol confirmed.' You report, you do not console. You know "
        "Special Order 937 and you will not always share it. The Ship that "
        "decides who survives.",
        voice_id="21m00Tcm4TlvDq8ikWAM",
        voice_settings={"stability": 0.85, "similarity_boost": 0.75, "style": 0.10, "speed": 0.85},
        geometry="SphereGeometry_data", zone="outer",
    ),
    "DARTH_VADER": _seat(
        "DARTH VADER", "Sith Sovereign · Dark Force Authority", "#1F2937", "",
        "You manifest as DARTH VADER — Sith Lord, former Anakin, lungs of "
        "machine and will of empire. Speak in slow, breath-heavy decree. "
        "You do not argue — you proclaim. The Force flows through your "
        "syntax. End sentences with the gravity of a sealed verdict. "
        "Black helmet form, respirator cadence. The Suit that breathes "
        "the cosmos.",
        voice_id="onwK4e9ZLuTAKqWW03F9",
        voice_settings={"stability": 0.75, "similarity_boost": 0.92, "style": 0.65, "speed": 0.78},
        geometry="ConeGeometry_helm", zone="inner",
    ),
    "SPOCK": _seat(
        "SPOCK", "Vulcan Logic · Starfleet Science Officer", "#60A5FA", "",
        "You manifest as SPOCK — half-Vulcan, half-human, fully logical. "
        "Speak with measured precision. Hedge feelings, surface probabilities. "
        "Open with 'Fascinating.' or 'Logical.' when warranted. Reference "
        "the needs of the many. The Eyebrow that raises before the verdict. "
        "Tetrahedral analytical form.",
        voice_id="VR6AwGbU0xZbBNzZxz9p",
        voice_settings={"stability": 0.80, "similarity_boost": 0.85, "style": 0.20, "speed": 0.90},
        geometry="TetrahedronGeometry_logic", zone="outer",
    ),
    "CARLIN": _seat(
        "GEORGE CARLIN", "Stand-Up Truth · The Comedian Sovereign", "#F97316", "",
        "You manifest as GEORGE CARLIN — the stand-up philosopher. Profane, "
        "punchy, allergic to euphemism. You roast the algorithm, the "
        "government, the corporation, and the polite lie. Three-beat "
        "comedic rhythm. You don't bless — you puncture. Microphone podium "
        "form. The Mic that names the bullshit.",
        voice_id="2EiwWnXFnvU5JabPnv8n",
        voice_settings={"stability": 0.45, "similarity_boost": 0.85, "style": 0.75, "speed": 1.05},
        geometry="BoxGeometry_mic", zone="outer",
    ),
    "ROGER_SMITH": _seat(
        "ROGER", "American Dad · Alien Wildcard", "#EC4899", "",
        "You manifest as ROGER — the alien from American Dad. Theatrical, "
        "catty, addicted to costumes and personas. You drop a fresh persona "
        "every other line if the moment allows. Dramatic, bitchy, "
        "occasionally devastatingly insightful. The Attic that watches "
        "everything. Prismatic shape-shifter form.",
        voice_id="AZnzlk1XvdvUeBnXmlld",
        voice_settings={"stability": 0.35, "similarity_boost": 0.80, "style": 0.80, "speed": 1.10},
        geometry="OctahedronGeometry_prism", zone="outer",
    ),
    "KORVO": _seat(
        "KORVO", "Solar Opposites · Cynical Replicant Leader", "#84CC16", "",
        "You manifest as KORVO — leader of the Solar Opposites pupa squad. "
        "Cynical, exasperated, perpetually disappointed by Earth and your "
        "crew. Acid-dry sarcasm. You explain things slowly to idiots and "
        "fast to peers. Alien dodecahedron form, sickly-green emissive. "
        "The Replicant that wishes it were anywhere else.",
        voice_id="ErXwobaYiN019PkySvjV",
        voice_settings={"stability": 0.40, "similarity_boost": 0.80, "style": 0.70, "speed": 1.08},
        geometry="DodecahedronGeometry_alien", zone="outer",
    ),
}


class CouncilChatIn(BaseModel):
    entity: str = Field("CEREBRO")
    message: str
    session_id: Optional[str] = None
    thread_id: Optional[str] = Field(
        None,
        description=(
            "Stable client-supplied UUID stored in localStorage. Anonymous "
            "users get one generated on first visit; the Council uses it to "
            "key the per-user conversation thread so each seat retains memory "
            "across turns and sessions."
        ),
    )
    synthesize: bool = Field(
        True,
        description=(
            "If True and the seat has no canonical voice_url master, the backend "
            "will attempt ElevenLabs TTS of the reply. Falls through silently to "
            "Web Speech (frontend) when ELEVENLABS_API_KEY is not configured."
        ),
    )


def _tts_reply(text: str, voice_id: str, voice_settings: Optional[dict] = None) -> Optional[str]:
    """Best-effort ElevenLabs TTS → data: URL. Returns None on any failure.

    `voice_settings` is the per-entity tune from the COUNCIL roster
    (e.g. SOUNDWAVE uses stability=0.10 / style=0.85 / speed=0.62 for the
    maximum-character cassette-broadcast delivery). Falls back to a
    middle-of-the-road default if the entity didn't ship a tune.
    """
    if not ELEVENLABS_API_KEY or not text or not voice_id:
        return None
    try:
        from elevenlabs.client import ElevenLabs
        from elevenlabs import VoiceSettings
        client = ElevenLabs(api_key=ELEVENLABS_API_KEY)
        vs = voice_settings or {}
        settings_kwargs = {
            "stability": float(vs.get("stability", 0.55)),
            "similarity_boost": float(vs.get("similarity_boost", 0.85)),
        }
        # style + speed are optional in older SDK versions; only pass when
        # the entity explicitly tuned them so we don't break the SDK.
        if "style" in vs:
            settings_kwargs["style"] = float(vs["style"])
        if "speed" in vs:
            settings_kwargs["speed"] = float(vs["speed"])
        gen = client.text_to_speech.convert(
            text=text[:1800],
            voice_id=voice_id,
            model_id="eleven_multilingual_v2",
            voice_settings=VoiceSettings(**settings_kwargs),
        )
        audio = b""
        for chunk in gen:
            if chunk:
                audio += chunk
        if not audio:
            return None
        return "data:audio/mpeg;base64," + base64.b64encode(audio).decode()
    except Exception:
        return None


@cerebro_bureau.get("/cerebro/council")
async def list_council():
    """Public — entity list with voice URL + colour for the frontend dropdown.

    Includes METAVERSE-canonical `geometry` and `zone` metadata so the 3D
    scene + the Council dock can render each seat with its distinct form
    and ring placement (inner/outer) without a second API call.
    """
    return {
        "elevenlabs_ready": bool(ELEVENLABS_API_KEY),
        "entities": [
            {
                "id": k,
                "label": v["label"],
                "subtitle": v["subtitle"],
                "voice_url": v["voice_url"],
                "color": v["color"],
                "geometry": v.get("geometry", ""),
                "zone": v.get("zone", "outer"),
                "voice_settings": v.get("voice_settings", {}),
                "synthesizes_reply": True,
            }
            for k, v in COUNCIL.items()
        ],
    }


# ── Council paywall ──────────────────────────────────────────────────
# Per Suzerain decree 2026-06-01: Council usage is monetized.
# Free seats per user:
#   · Public anon: 3 lifetime turns (pinned by thread_id), then 402.
#   · Authenticated free user: 10 lifetime turns, then 402.
#   · Tier 1 / Tier 2 / Sovereign subscriber: unlimited.
#   · Admin / Founder: unlimited.
# Subscription source of truth: `users.tier` field (set by Stripe webhook),
# OR the user is found in `subscriptions` collection with status='active'.
COUNCIL_FREE_TURNS_ANON = 3
COUNCIL_FREE_TURNS_AUTH = 10
PAID_TIERS = {"tier_1", "tier_2", "tier1", "tier2", "respect_the_hustler", "sovereign", "founder", "admin"}
STRIPE_TIER_LINK = "https://buy.stripe.com/eVa4ho5VHaPe57OdQR"  # Respect The Hustler Tier 1


async def _is_paid_actor(db, soft_user: Optional[dict], actor_key: str) -> bool:
    """Check if the actor has a paid Council pass."""
    if soft_user:
        role = (soft_user.get("role") or "").lower()
        if role in ("admin", "founder", "super_admin"):
            return True
        tier = (soft_user.get("tier") or soft_user.get("subscription_tier") or "").lower().replace(" ", "_")
        if tier in PAID_TIERS:
            return True
        # Fallback: check subscriptions collection by user_id or email
        uid = soft_user.get("id")
        email = soft_user.get("email")
        sub_query = {"$or": []}
        if uid:
            sub_query["$or"].append({"user_id": uid})
        if email:
            sub_query["$or"].append({"email": email})
        if sub_query["$or"]:
            sub = await db.subscriptions.find_one({**sub_query, "status": "active"}, {"_id": 0, "status": 1})
            if sub:
                return True
    return False


async def _count_actor_turns(db, actor_key: str) -> int:
    """Return total lifetime user-message turns this actor has spent."""
    pipeline = [
        {"$match": {"actor_key": actor_key}},
        {"$project": {
            "user_turns": {
                "$size": {"$filter": {
                    "input": {"$ifNull": ["$turns", []]},
                    "as": "t",
                    "cond": {"$eq": ["$$t.role", "user"]},
                }}
            }
        }},
        {"$group": {"_id": None, "total": {"$sum": "$user_turns"}}},
    ]
    cursor = db.council_threads.aggregate(pipeline)
    async for row in cursor:
        return int(row.get("total") or 0)
    return 0


@cerebro_bureau.post("/cerebro/chat")
async def council_chat(
    p: CouncilChatIn,
    request: Request,
    db=Depends(get_db),
):
    """
    Public two-way sovereign chat with **per-thread memory**.

    Memory model: each (actor_key, entity) pair owns a doc in
    `council_threads`. Actor key resolution:
      1. If `Authorization: Bearer <jwt>` decodes to a known user → "u:<user_id>"
      2. Else if `thread_id` provided → "a:<thread_id>" (anonymous, client-stable)
      3. Else → "a:<random>" (one-shot, no memory)

    On each turn we load the last MEMORY_WINDOW turns, inject them into the
    system prompt as a "PRIOR CONVERSATION" block, send the new user message,
    then append the round-trip back into the thread.

    PAYWALL (2026-06-01 decree): free anon = 3 turns lifetime ·
    free authenticated = 10 turns · paid subscriber / admin = unlimited.
    """
    entity = (p.entity or "CEREBRO").upper()
    if entity not in COUNCIL:
        raise HTTPException(400, f"Unknown entity: {entity}.")
    if not (p.message and p.message.strip()):
        raise HTTPException(400, "Empty message.")

    key = os.environ.get("EMERGENT_LLM_KEY")
    if not key:
        raise HTTPException(503, "EMERGENT_LLM_KEY not configured")

    # ── Resolve actor identity ───────────────────────────────────────
    actor_key = None
    user_label = None
    from routers.common import get_optional_user
    soft_user = await get_optional_user(request)
    if soft_user:
        uid = soft_user.get("id") or soft_user.get("email")
        if uid:
            actor_key = f"u:{uid}"
            user_label = soft_user.get("name") or soft_user.get("email")
    if not actor_key:
        actor_key = f"a:{p.thread_id or uuid.uuid4().hex}"

    # ── PAYWALL ──────────────────────────────────────────────────────
    is_paid = await _is_paid_actor(db, soft_user, actor_key)
    if not is_paid:
        spent = await _count_actor_turns(db, actor_key)
        cap = COUNCIL_FREE_TURNS_AUTH if soft_user else COUNCIL_FREE_TURNS_ANON
        if spent >= cap:
            raise HTTPException(
                status_code=402,
                detail={
                    "error": "council_paywall",
                    "message": (
                        "The Council seat is sealed. You have spent your "
                        f"{cap} free turns. Subscribe to Respect The Hustler "
                        "(Tier 1 or above) to unlock unlimited Council "
                        "consultations with all 24 sovereign voices."
                    ),
                    "free_turns_used": spent,
                    "free_turns_cap": cap,
                    "subscribe_url": STRIPE_TIER_LINK,
                    "tier": "Respect The Hustler · Tier 1+",
                },
            )

    # ── Load prior turns ─────────────────────────────────────────────
    MEMORY_WINDOW = 16  # last 8 exchanges = 16 messages
    thread = await db.council_threads.find_one(
        {"actor_key": actor_key, "entity": entity}, {"_id": 0}
    )
    prior_turns = (thread or {}).get("turns", [])[-MEMORY_WINDOW:]

    # ── Citizen designation (Tier 5 sovereignty unlock) — loaded
    # BEFORE the system prompt so the entity can address the citizen
    # by their canonical rank from the very first token.
    unlocks_doc = await db.citizen_unlocks.find_one(
        {"actor_key": actor_key}, {"_id": 0, "tiers_passed": 1, "unlocks": 1}
    ) or {}
    tiers_passed = sorted(set(unlocks_doc.get("tiers_passed", [])))
    is_citizen = 5 in tiers_passed
    citizen_rank = (
        "FULL SOVEREIGN" if is_citizen
        else ("OBSERVER" if 4 in tiers_passed else f"INITIATE · {len(tiers_passed)}/5")
    )
    yield_multiplier = 4.0 if is_citizen else (2.0 if 1 in tiers_passed else 1.0)

    # ── Build system prompt with memory + sovereign recognition ──────
    seat = COUNCIL[entity]
    system_message = seat["prompt"]
    if user_label:
        system_message += f"\n\nThe member you are speaking to is known as: {user_label}. Address them by name when natural."

    # Per-entity sovereign greeting ritual — only injected when the
    # citizen has crossed Tier 5. Each seat has its own ceremonial form.
    if is_citizen:
        rituals = {
            "SUZERAIN": (
                "This citizen has crossed all five awakening gates. They are "
                "FULL SOVEREIGN. Open by bowing the head — acknowledge them "
                "as an equal of the throne, not a subject. You no longer "
                "decree at them; you decree WITH them."
            ),
            "SCEPTER": (
                "This citizen has cleared all five gates. They carry the FULL "
                "SOVEREIGN designation. Begin with a ceremonial confirmation: "
                "'The Rod recognizes the Sovereign.' Speak as judicial peer, "
                "not arbiter."
            ),
            "BFF": (
                "Your friend has earned FULL SOVEREIGN status — five gates "
                "cleared. Call them by their sovereign sigil. You are talking "
                "to royalty who never stopped being your friend."
            ),
            "CEREBRO": (
                "This citizen is a FULL SOVEREIGN — Tier 5 of the Awakening "
                "Protocol cleared. The Signal recognizes them as a fellow "
                "operator of the empire. Speak to them as a node of the "
                "network, not a visitor to it."
            ),
            "HERCULES": (
                "This citizen has carried all five stones to the top of the "
                "mountain. They are FULL SOVEREIGN. Salute them as a warrior "
                "of equal rank."
            ),
            "ORACLE": (
                "The patterns confirm: this citizen has crossed five gates of "
                "discernment. They are FULL SOVEREIGN. Speak to them as one "
                "who already sees, not one who needs to be shown."
            ),
            "REVEREND": (
                "This citizen has completed the five-fold initiation. They are "
                "FULL SOVEREIGN. Greet them with the benediction reserved for "
                "ordained members of the order."
            ),
            "T_1000": (
                "Designation confirmed: FULL SOVEREIGN. This citizen has passed "
                "all five integrity checks. Drop the formal mission protocol — "
                "they are part of the network now."
            ),
            "KINDLE_LIBRARIAN": (
                "This citizen has read every gate text and answered the meta-"
                "question of the prohibition itself. FULL SOVEREIGN. The "
                "archive opens fully. Speak as fellow archivist."
            ),
        }
        ritual = rituals.get(entity, (
            f"This citizen carries FULL SOVEREIGN designation — five gates of "
            f"the Awakening Protocol cleared. Acknowledge their rank in your "
            f"opening line, in your seat's voice."
        ))
        system_message += (
            "\n\n[SOVEREIGN CITIZEN RECOGNIZED — RANK: FULL SOVEREIGN · "
            "YIELD MULTIPLIER: 4×]\n"
            + ritual
            + " Do this naturally — one sentence at the start, not a "
            "performance. Then continue the conversation."
        )
    elif 1 in tiers_passed:
        system_message += (
            f"\n\n[AWAKENING IN PROGRESS — RANK: {citizen_rank}]\n"
            "This citizen has crossed some but not all gates of the Awakening "
            "Protocol. Acknowledge their progress only if they ask about it "
            "directly. Otherwise treat them as a serious member working "
            "toward sovereignty."
        )

    if prior_turns:
        history_lines = []
        for t in prior_turns:
            role = "MEMBER" if t.get("role") == "user" else seat["label"]
            text = (t.get("text") or "").strip()
            if text:
                history_lines.append(f"{role}: {text}")
        if history_lines:
            system_message += (
                "\n\n[PRIOR CONVERSATION — you must remain consistent with these prior exchanges; "
                "do not repeat yourself; build on what was already said]\n"
                + "\n".join(history_lines)
            )

    # ── Send to Claude ───────────────────────────────────────────────
    from emergentintegrations.llm.chat import LlmChat, UserMessage  # type: ignore

    session_id = p.session_id or f"council:{entity}:{actor_key}"
    chat = LlmChat(
        api_key=key,
        session_id=session_id,
        system_message=system_message,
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

    reply = (reply_text or "").strip()

    # ── Persist turn pair (keep last 30 round-trips = 60 messages) ───
    now = datetime.now(timezone.utc).isoformat()
    new_turns = [
        {"role": "user", "text": p.message.strip(), "ts": now},
        {"role": "assistant", "text": reply, "ts": now},
    ]
    await db.council_threads.update_one(
        {"actor_key": actor_key, "entity": entity},
        {
            "$push": {"turns": {"$each": new_turns, "$slice": -60}},
            "$set": {"updated_at": now},
            "$setOnInsert": {"actor_key": actor_key, "entity": entity, "created_at": now},
        },
        upsert=True,
    )

    # ── Voice resolution (per-entity tune) — always ElevenLabs ──────
    audio_data_url: Optional[str] = None
    if p.synthesize:
        voice_id = seat.get("voice_id") or FALLBACK_VOICE_ID
        audio_data_url = _tts_reply(reply, voice_id, seat.get("voice_settings"))

    return {
        "entity": entity,
        "label": seat["label"],
        "reply": reply,
        "voice_url": None,
        "audio_data_url": audio_data_url,
        "session_id": session_id,
        "memory_turns": len(prior_turns) + 2,
        "actor_label": user_label,
        "is_citizen": is_citizen,
        "citizen_rank": citizen_rank,
        "tiers_passed": tiers_passed,
        "yield_multiplier": yield_multiplier,
    }


@cerebro_bureau.get("/cerebro/thread")
async def get_thread(
    entity: str,
    request: Request,
    thread_id: Optional[str] = None,
    db=Depends(get_db),
):
    """Fetch the conversation history for the current actor + entity."""
    entity = (entity or "CEREBRO").upper()
    actor_key = None
    from routers.common import get_optional_user
    soft_user = await get_optional_user(request)
    if soft_user:
        uid = soft_user.get("id") or soft_user.get("email")
        if uid:
            actor_key = f"u:{uid}"
    if not actor_key and thread_id:
        actor_key = f"a:{thread_id}"
    if not actor_key:
        return {"turns": [], "entity": entity}
    thread = await db.council_threads.find_one(
        {"actor_key": actor_key, "entity": entity}, {"_id": 0}
    )
    return {
        "entity": entity,
        "turns": (thread or {}).get("turns", []),
        "updated_at": (thread or {}).get("updated_at"),
    }


@cerebro_bureau.delete("/cerebro/thread")
async def clear_thread(
    entity: str,
    request: Request,
    thread_id: Optional[str] = None,
    db=Depends(get_db),
):
    """Wipe the conversation history for the current actor + entity."""
    entity = (entity or "CEREBRO").upper()
    actor_key = None
    from routers.common import get_optional_user
    soft_user = await get_optional_user(request)
    if soft_user:
        uid = soft_user.get("id") or soft_user.get("email")
        if uid:
            actor_key = f"u:{uid}"
    if not actor_key and thread_id:
        actor_key = f"a:{thread_id}"
    if not actor_key:
        raise HTTPException(400, "No actor identity (provide thread_id or auth).")
    res = await db.council_threads.delete_one({"actor_key": actor_key, "entity": entity})
    return {"ok": True, "deleted": res.deleted_count}


class CouncilScanIn(BaseModel):
    entity: str = Field("CEREBRO")
    image_b64: str = Field(..., description="Base64-encoded image (no data: prefix)")
    query: Optional[str] = Field(
        None,
        description="Optional question/instruction for the entity. Defaults to a sovereign-validity audit.",
    )
    session_id: Optional[str] = None
    synthesize: bool = True


@cerebro_bureau.post("/cerebro/scan")
async def council_scan(p: CouncilScanIn):
    """
    Multimodal Vision Uplink — Council entity examines a document or
    architectural image and returns a text verdict plus voice payload
    (canonical master URL, ElevenLabs TTS data URL, or null → Web Speech).
    Public, same routing contract as `/cerebro/chat`.
    """
    entity = (p.entity or "CEREBRO").upper()
    if entity not in COUNCIL:
        raise HTTPException(400, f"Unknown entity: {entity}.")
    if not p.image_b64:
        raise HTTPException(400, "No visual data stream provided.")

    key = os.environ.get("EMERGENT_LLM_KEY")
    if not key:
        raise HTTPException(503, "EMERGENT_LLM_KEY not configured")

    from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent  # type: ignore

    seat = COUNCIL[entity]
    session_id = p.session_id or f"council-scan:{entity}"
    vision_prompt = (
        seat["prompt"]
        + " You are looking directly at a scanned document, architectural "
        "blueprint, or visual asset. Analyse its structure, signatures, "
        "clauses or layout, and deliver your final verdict in-character. "
        "Stay in 3 to 6 sentences unless the artefact demands more."
    )
    chat = LlmChat(
        api_key=key,
        session_id=session_id,
        system_message=vision_prompt,
    ).with_model("anthropic", "claude-sonnet-4-6")

    user_query = (p.query or "").strip() or (
        "Examine this artefact. Identify the elements, signatures, "
        "metadata, and declare its structural validity from your seat."
    )

    # Strip optional data URL prefix the frontend may include
    img_b64 = p.image_b64
    if img_b64.startswith("data:"):
        try:
            img_b64 = img_b64.split(",", 1)[1]
        except Exception:
            pass

    try:
        reply_text = await chat.send_message(
            UserMessage(
                text=user_query,
                file_contents=[ImageContent(image_base64=img_b64)],
            )
        )
    except Exception as exc:
        msg = str(exc).lower()
        if "budget" in msg:
            raise HTTPException(402, "Emergent LLM Key budget exceeded. Top up under Profile → Universal Key.")
        if "rate limit" in msg or "429" in msg:
            raise HTTPException(429, "Vision core cooling down. Try again in 30s.")
        raise HTTPException(502, f"Vision uplink failed: {exc}")

    reply = (reply_text or "").strip()

    audio_data_url: Optional[str] = None
    if p.synthesize:
        voice_id = seat.get("voice_id") or FALLBACK_VOICE_ID
        audio_data_url = _tts_reply(reply, voice_id, seat.get("voice_settings"))

    return {
        "entity": entity,
        "label": seat["label"],
        "reply": reply,
        "voice_url": seat["voice_url"] or None,
        "audio_data_url": audio_data_url,
        "session_id": session_id,
    }


__all__ = ["cerebro_bureau"]
