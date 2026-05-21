"""
Originals Bureau · The Singularity Trinity
==========================================
Operation: THE SINGULARITY · Pillar 3

Catalogs the three master assets ingested into /Volumes/Sovereign_Core/01_Originals.
Masters live on the Suzerain's local sovereign-core drive (disk4); this pod never
touches them directly. Each entry carries a `source_path` (for provenance) and a
`stream_url` (null until the master is uploaded to an HLS-capable CDN). Until
`stream_url` is set the frontend renders the entry as
**COMING SOON · Singularity Uplink**.

Routes
------
GET  /api/originals                · list of gated originals (public, no PII)
POST /api/originals/upsert         · admin — set stream_url or edit metadata
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from routers.common import get_current_user, get_db

originals_bureau = APIRouter(tags=["originals"])

GENESIS_TRINITY = [
    {
        "id": "BINGE_AWARDS_001",
        "title": "The Binge TV Awards",
        "subtitle": "Master · Genesis Block",
        "source_path": "/Volumes/Sovereign_Core/01_Originals/BTV_Awards_Master.mov",
        "kind": "awards",
        "poster": "https://images.unsplash.com/photo-1598899134739-24c46f58b8c0?w=1200&q=80",
        "preview_seconds": 900,
        "gated": True,
        "stream_url": None,
    },
    {
        "id": "CHAINFLOWER_LIVE",
        "title": "Chainflower · Opening Act",
        "subtitle": "Live · Genesis Block",
        "source_path": "/Volumes/Sovereign_Core/01_Originals/Chainflower_Opening.mp4",
        "kind": "live",
        "poster": "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1200&q=80",
        "preview_seconds": 900,
        "gated": True,
        "stream_url": None,
    },
    {
        "id": "POET_SAAV_01",
        "title": "Poet Saav · Performance",
        "subtitle": "Original · Genesis Block",
        "source_path": "/Volumes/Sovereign_Core/01_Originals/Poet_Saav_Perf.mp4",
        "kind": "performance",
        "poster": "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1200&q=80",
        "preview_seconds": 900,
        "gated": True,
        "stream_url": None,
    },
]


async def _seed_if_empty(db):
    existing = await db.originals.count_documents({})
    if existing == 0:
        now = datetime.now(timezone.utc).isoformat()
        await db.originals.insert_many(
            [{**doc, "created_at": now, "updated_at": now} for doc in GENESIS_TRINITY]
        )


class UpsertRequest(BaseModel):
    id: str
    title: Optional[str] = None
    subtitle: Optional[str] = None
    source_path: Optional[str] = None
    kind: Optional[str] = None
    stream_url: Optional[str] = None
    poster: Optional[str] = None
    preview_seconds: Optional[int] = Field(None, ge=30, le=7200)
    gated: Optional[bool] = None


@originals_bureau.get("/originals")
async def list_originals(db=Depends(get_db)):
    await _seed_if_empty(db)
    cursor = db.originals.find({}, {"_id": 0}).sort("created_at", 1)
    items = await cursor.to_list(length=100)
    return {"originals": items, "count": len(items)}


@originals_bureau.post("/originals/upsert")
async def upsert_original(
    payload: UpsertRequest,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    if (user.get("role") or "").lower() != "admin":
        raise HTTPException(403, "Admin only")
    await _seed_if_empty(db)
    patch = {k: v for k, v in payload.model_dump().items() if v is not None and k != "id"}
    if not patch:
        raise HTTPException(400, "nothing to update")
    now = datetime.now(timezone.utc).isoformat()
    patch["updated_at"] = now
    existing = await db.originals.find_one({"id": payload.id}, {"_id": 0})
    if existing:
        await db.originals.update_one({"id": payload.id}, {"$set": patch})
    else:
        # Create-if-missing path so new Genesis Block entries (Emerald Tablet,
        # Luciferase, future masters) can be added without redeploying constants.
        doc = {"id": payload.id, "created_at": now, "gated": True, "preview_seconds": 900, **patch}
        await db.originals.insert_one(doc)
    doc = await db.originals.find_one({"id": payload.id}, {"_id": 0})
    return {"ok": True, "original": doc, "created": not bool(existing)}


__all__ = ["originals_bureau"]
