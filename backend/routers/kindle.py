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


# ─── CURATED BANNED-BOOKS CATALOG ──────────────────────────────────────────
# Books the founder has explicitly uploaded to customer-assets and wants
# surfaced inside /sovereign-kindle. This is read by the frontend AS WELL AS
# the Jellyfin "Banned Books" library (when it exists). Adding new books here
# is the standard workflow until the founder creates a dedicated Jellyfin
# library on his Mac.
CURATED_BOOKS = [
    {
        "id": "1984",
        "title": "1984",
        "author": "George Orwell",
        "year": "1949",
        "category": "DOCTRINE",
        "kind": "pdf",
        "url": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/7ezr9j8v_1984.Pdf",
        "ban_note": "Banned in the USSR + Soviet bloc + US school boards. Ur-text of surveillance dystopia.",
        "excerpt": "Big Brother is watching you. The Party told you to reject the evidence of your eyes and ears. It was their final, most essential command.",
        "accent": "#EF4444",
    },
    {
        "id": "book-of-god",
        "title": "Book of God",
        "author": "Sovereign Archive",
        "year": "—",
        "category": "DOCTRINE",
        "kind": "pdf",
        "url": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/tvxsnbg2_book-of-god-pdf.pdf",
        "ban_note": "Apocryphal theology · withheld from canonical religious instruction.",
        "excerpt": "And it came to pass that the words of the seer were sealed, that the assembly might not know the hour of the awakening.",
        "accent": "#FCD34D",
    },
    {
        "id": "tibetan-book-of-the-dead",
        "title": "Secret Doctrines of the Tibetan Book of the Dead",
        "author": "Bardo Thödol · Curated Edition",
        "year": "14th c. · trans.",
        "category": "ESOTERIC",
        "kind": "pdf",
        "url": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/xk06veif_Secret%20Doctrines%20of%20the%20Tibetan%20Book%20of%20the%20Dead.pdf",
        "ban_note": "Suppressed across colonial-era India + post-1959 Tibet under PRC occupation.",
        "excerpt": "O nobly born, listen. Now thou art experiencing the radiance of the Clear Light of Pure Reality. Recognize it. Recognize it.",
        "accent": "#A855F7",
    },
    {
        "id": "cicero-golden-dawn-pt2",
        "title": "Self Initiation into the Golden Dawn Tradition · Part 02",
        "author": "Chic & Tabatha Cicero",
        "year": "1995",
        "category": "ESOTERIC",
        "kind": "pdf",
        "url": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/sm73zmky_Cicero%20-%20Self%20Initiation%20into%20the%20Golden%20Dawn%20Tradition_Part%2002.pdf",
        "ban_note": "Hermetic instruction · suppressed from US Christian-fundamentalist book bans.",
        "excerpt": "The student must understand: the temple is built within, not without. Every grade is a death, every initiation a resurrection.",
        "accent": "#22D3EE",
    },
    {
        "id": "behold-a-pale-horse",
        "title": "Behold a Pale Horse",
        "author": "William Cooper",
        "year": "1991",
        "category": "DOCTRINE",
        "kind": "pdf",
        "url": "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/2o72feze_Cooper%2C%20William%20-%20Behold%20a%20Pale%20Horse.pdf",
        "ban_note": "The Suzerain's cornerstone · Cooper was killed for this book. The Matrix's user manual.",
        "excerpt": "I read enough of the truth to have determined that my country has been taken over by the forces of darkness — the silent weapons are deployed.",
        "accent": "#FF2A2A",
    },
    # ── Synthesis 3.0 anchor pieces ─────────────────────────────────────
    {
        "id": "inquisition-of-the-puritans",
        "title": "The Inquisition of the Puritans",
        "author": "A.T. Jones · Suzerain Synthesis 3.0",
        "year": "1895",
        "category": "BOUNTY",
        "kind": "external",
        "url": "https://archive.org/details/ecclesiasticalem00jone",
        "ban_note": "Defines the enemy: merger of Church and State. Council reading to comprehend the 'Image of the Beast'.",
        "excerpt": "When religion takes hold of the civil power to enforce its dogmas, the Inquisition begins — and liberty dies.",
        "accent": "#F5C518",
        "bounty_sznx": 50,
    },
    {
        "id": "the-two-republics",
        "title": "The Two Republics · Rome & The United States",
        "author": "A.T. Jones",
        "year": "1891",
        "category": "BOUNTY",
        "kind": "external",
        "url": "https://archive.org/details/two-republics-rome-and-the-united-states-of-america-a-t-jones",
        "ban_note": "Parallel jurisdiction · the unseen framework of asset protection and entity structuring.",
        "excerpt": "There were two republics. One died. The other was born. And the same forces that destroyed the first now feed upon the second.",
        "accent": "#F5C518",
        "bounty_sznx": 50,
    },
]


@kindle_bureau.get("/books")
async def kindle_books():
    """Public · returns the founder's curated banned-book catalog.

    These books are served from customer-assets (PDFs) or external archives.
    They render alongside any Jellyfin Banned Books library content in the
    `/sovereign-kindle` page.
    """
    # Merge curated + any books bulk-ingested into MongoDB
    extra = []
    try:
        from server import db  # type: ignore
        async for doc in db.kindle_books_extra.find({}, {"_id": 0}).sort("added_at", -1):
            extra.append(doc)
    except Exception:
        pass
    all_books = CURATED_BOOKS + extra
    return {
        "books": all_books,
        "count": len(all_books),
        "curated": len(CURATED_BOOKS),
        "user_added": len(extra),
        "inquisition_bounty_sznx": 50,
        "note": "Books tagged BOUNTY mint 50 SZNX on watch-to-earn ping (filename contains 'inquisition' or 'two republics').",
    }


# ─── BULK INGEST ───────────────────────────────────────────────────────────
class BulkBookEntry(BaseModel):
    title: str
    url: str
    author: Optional[str] = "Sovereign Archive"
    year: Optional[str] = "—"
    category: Optional[str] = "ARCHIVE"
    kind: Optional[str] = "pdf"
    ban_note: Optional[str] = ""
    excerpt: Optional[str] = ""
    accent: Optional[str] = "#F5C518"


class BulkBookIngest(BaseModel):
    books: list[BulkBookEntry]


@kindle_bureau.post("/books/bulk")
async def kindle_bulk_ingest(payload: BulkBookIngest):
    """Bulk-ingest banned books into the catalog.

    Each entry persists into MongoDB `kindle_books_extra`. The `/api/kindle/books`
    endpoint merges them with the hardcoded `CURATED_BOOKS` list. Idempotent
    by URL — re-posting the same URL updates the existing entry instead of
    creating a duplicate.
    """
    from datetime import datetime, timezone
    from server import db  # type: ignore
    now = datetime.now(timezone.utc).isoformat()
    ingested = []
    for b in payload.books:
        slug = (
            b.title.lower()
            .replace(" ", "-")
            .replace("/", "-")
            .replace("'", "")
            .replace('"', "")
        )[:80]
        doc = {
            "id": slug,
            "title": b.title,
            "author": b.author,
            "year": b.year,
            "category": (b.category or "ARCHIVE").upper(),
            "kind": b.kind or "pdf",
            "url": b.url,
            "ban_note": b.ban_note or "Sovereign archive · founder-added.",
            "excerpt": b.excerpt or "",
            "accent": b.accent or "#F5C518",
            "added_at": now,
        }
        await db.kindle_books_extra.update_one(
            {"url": b.url},
            {"$set": doc, "$setOnInsert": {"created_at": now}},
            upsert=True,
        )
        ingested.append(slug)
    return {"ok": True, "ingested": ingested, "count": len(ingested)}


# ─── BANNED FILMS CATALOG ──────────────────────────────────────────────────
# The 5 anchor films the founder explicitly named. Renders on /sovereign-kindle
# as a separate "Banned Films" shelf so visitors see exactly what the Matrix
# has been showing them all along.
BANNED_FILMS = [
    {
        "id": "cryptopia",
        "title": "Cryptopia · Bitcoin, Blockchains & the Future of the Internet",
        "year": "2020",
        "director": "Torsten Hoffmann",
        "category": "FILM",
        "url": "https://www.imdb.com/title/tt7407502/",
        "stream_url": "https://thehustlerhaberdashery.vhx.tv/products",
        "ban_note": "Demystifies the on-chain economy the cartels do not want you to understand.",
        "accent": "#F5C518",
    },
    {
        "id": "they-live",
        "title": "They Live",
        "year": "1988",
        "director": "John Carpenter",
        "category": "FILM",
        "url": "https://www.imdb.com/title/tt0096256/",
        "stream_url": "https://archive.org/details/john-carpenters-they-live-1988",
        "ban_note": "The subliminal-control allegory · MONTAGUE seat doctrine.",
        "accent": "#0EA5E9",
    },
    {
        "id": "fahrenheit-451",
        "title": "Fahrenheit 451",
        "year": "1966",
        "director": "François Truffaut",
        "category": "FILM",
        "url": "https://www.imdb.com/title/tt0060390/",
        "stream_url": "https://archive.org/details/fahrenheit-451-1966",
        "ban_note": "Book-burning regime parable · book-burners + their descendants still operate.",
        "accent": "#F97316",
    },
    {
        "id": "1984-film",
        "title": "1984 (Nineteen Eighty-Four)",
        "year": "1984",
        "director": "Michael Radford",
        "category": "FILM",
        "url": "https://www.imdb.com/title/tt0087803/",
        "stream_url": "https://archive.org/details/1984-1984",
        "ban_note": "The ur-text on screen · companion to the Orwell PDF.",
        "accent": "#EF4444",
    },
    {
        "id": "2001-space-odyssey",
        "title": "2001: A Space Odyssey",
        "year": "1968",
        "director": "Stanley Kubrick",
        "category": "FILM",
        "url": "https://www.imdb.com/title/tt0062622/",
        "stream_url": "https://archive.org/details/2001-a-space-odyssey-1968",
        "ban_note": "Monolith doctrine · AI singularity prophesy. Kubrick was killed for telling.",
        "accent": "#A855F7",
    },
]


@kindle_bureau.get("/films")
async def kindle_films():
    """Public · returns the founder's curated Banned Films anchor shelf."""
    return {"films": BANNED_FILMS, "count": len(BANNED_FILMS)}


# Re-export so server picks up the new endpoint
__all__ = ["kindle_bureau", "CURATED_BOOKS", "BANNED_FILMS"]
