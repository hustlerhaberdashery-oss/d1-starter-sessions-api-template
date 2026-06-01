"""
SHUG WHITESHOW · Sovereign Artifacts of Antiquity
==================================================
Emits an M3U playlist for the founder's full archive collection. Two
sources, blended into one playlist:

  1. Jellyfin library named "SHUG WHITESHOW" (when reachable via the
     vault tunnel) — pulled live on every M3U request, no cache.
  2. Manually-ingested artifacts stored in `shug_artifacts` MongoDB
     collection (smb:// or https:// URLs the Suzerain paste-ingests).

The combined playlist is served as `/api/shug-whiteshow/playlist.m3u8`,
ready to drop into VLC / Jellyfin / Restream / IPTV clients.

Routes
------
GET    /api/shug-whiteshow/playlist.m3u8   · public M3U (text/plain)
GET    /api/shug-whiteshow/items           · public JSON list
POST   /api/shug-whiteshow/ingest          · admin · bulk add artifacts
DELETE /api/shug-whiteshow/{id}            · admin · remove one
POST   /api/shug-whiteshow/sync-jellyfin   · admin · trigger re-sync hint
"""
from __future__ import annotations

import os
import uuid
from datetime import datetime, timezone
from typing import List, Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import PlainTextResponse
from pydantic import BaseModel, Field

from routers.common import get_current_user, get_db

shug_whiteshow_bureau = APIRouter(prefix="/shug-whiteshow", tags=["shug-whiteshow"])

JELLYFIN_LIBRARY_NAME = "SHUG WHITESHOW"


def _require_admin(user: dict):
    if (user.get("role") or "").lower() != "admin":
        raise HTTPException(403, "Admin only")


class Artifact(BaseModel):
    title: str = Field(..., min_length=2, max_length=240)
    url: str = Field(..., min_length=4, max_length=1024)
    group: Optional[str] = Field(None, max_length=80)  # M3U group-title
    duration_seconds: Optional[int] = Field(None, ge=0)
    poster: Optional[str] = None


class IngestPayload(BaseModel):
    artifacts: List[Artifact]


async def _pull_jellyfin_artifacts() -> List[dict]:
    """Best-effort pull from Jellyfin 'SHUG WHITESHOW' library. Returns []
    silently if tunnel unreachable or library not present."""
    url = (os.environ.get("JELLYFIN_URL") or "").rstrip("/")
    key = os.environ.get("JELLYFIN_API_KEY") or ""
    if not url or not key:
        return []
    headers = {
        "X-Emby-Token": key,
        "X-Emby-Authorization": (
            f'MediaBrowser Client="FlixxEngine", Device="EmergentPod", '
            f'DeviceId="flixx-pod-001", Version="1.0", Token="{key}"'
        ),
        "Accept": "application/json",
    }
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            r = await client.get(f"{url}/Library/MediaFolders", headers=headers)
            r.raise_for_status()
            lib_id = None
            for it in (r.json() or {}).get("Items", []):
                nm = (it.get("Name") or "").lower()
                if "shug" in nm and "white" in nm:
                    lib_id = it.get("Id")
                    break
            if not lib_id:
                return []
            params = {
                "Recursive": "true",
                "ParentId": lib_id,
                "IncludeItemTypes": "Movie,Episode,Video,MusicVideo,Audio,MusicAlbum,Photo,Book,AudioBook",
                "Limit": "500",
                "Fields": "Overview,RunTimeTicks,ProductionYear",
                "SortBy": "SortName",
            }
            ri = await client.get(f"{url}/Items", params=params, headers=headers)
            ri.raise_for_status()
            data = ri.json()
    except Exception:
        return []
    out = []
    for it in data.get("Items", []):
        item_id = it.get("Id")
        ticks = it.get("RunTimeTicks") or 0
        out.append({
            "id": f"jf:{item_id}",
            "title": it.get("Name") or "Untitled",
            "url": f"/api/jellyfin/proxy/{item_id}",
            "group": JELLYFIN_LIBRARY_NAME + " · Sovereign Vault",
            "duration_seconds": int(ticks / 10_000_000) if ticks else None,
            "poster": f"/api/jellyfin/poster/{item_id}",
            "source": "jellyfin",
        })
    return out


async def _load_combined(db) -> List[dict]:
    jf_items = await _pull_jellyfin_artifacts()
    cursor = db.shug_artifacts.find(
        {}, {"_id": 0, "created_by": 0}
    ).sort("created_at", 1)
    manual = await cursor.to_list(length=1000)
    return jf_items + manual


@shug_whiteshow_bureau.get("/items")
async def shug_items(db=Depends(get_db)):
    items = await _load_combined(db)
    return {"items": items, "count": len(items), "library": JELLYFIN_LIBRARY_NAME}


@shug_whiteshow_bureau.get("/playlist.m3u8", response_class=PlainTextResponse)
async def shug_playlist_m3u(db=Depends(get_db)):
    """Public M3U playlist · drop into VLC / IPTV clients."""
    items = await _load_combined(db)
    lines = ["#EXTM3U", f'#PLAYLIST:{JELLYFIN_LIBRARY_NAME} · Sovereign Artifacts of Antiquity']
    for it in items:
        title = (it.get("title") or "Untitled").replace("\n", " ").strip()
        dur = it.get("duration_seconds") or -1
        group = (it.get("group") or "SOVEREIGN ARTIFACTS").replace('"', "'")
        poster = it.get("poster") or ""
        attrs = [f'group-title="{group}"']
        if poster:
            attrs.append(f'tvg-logo="{poster}"')
        attr_str = " ".join(attrs)
        lines.append(f"#EXTINF:{dur} {attr_str},{title}")
        lines.append(it.get("url") or "")
    body = "\n".join(lines) + "\n"
    return PlainTextResponse(
        body,
        media_type="audio/x-mpegurl",
        headers={
            "Content-Disposition": 'inline; filename="shug-whiteshow.m3u8"',
            "Cache-Control": "public, max-age=120",
        },
    )


@shug_whiteshow_bureau.post("/ingest")
async def shug_ingest(
    payload: IngestPayload,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    _require_admin(user)
    now = datetime.now(timezone.utc).isoformat()
    docs = []
    for a in payload.artifacts:
        docs.append({
            "id": str(uuid.uuid4()),
            "title": a.title.strip(),
            "url": a.url.strip(),
            "group": (a.group or "SOVEREIGN ARTIFACTS").strip(),
            "duration_seconds": a.duration_seconds,
            "poster": a.poster,
            "source": "manual",
            "created_by": user.get("email"),
            "created_at": now,
        })
    if docs:
        await db.shug_artifacts.insert_many(docs)
    return {"ok": True, "added": len(docs)}


@shug_whiteshow_bureau.delete("/{artifact_id}")
async def shug_delete(
    artifact_id: str,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    _require_admin(user)
    res = await db.shug_artifacts.delete_one({"id": artifact_id})
    return {"ok": True, "deleted": res.deleted_count}


@shug_whiteshow_bureau.post("/sync-jellyfin")
async def shug_sync_jellyfin(user: dict = Depends(get_current_user)):
    """Admin · health-checks the Jellyfin pull for the SHUG WHITESHOW library."""
    _require_admin(user)
    items = await _pull_jellyfin_artifacts()
    return {"ok": True, "vault_items": len(items), "library_probe": JELLYFIN_LIBRARY_NAME}


__all__ = ["shug_whiteshow_bureau"]
