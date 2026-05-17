"""
Jellyfin Bureau · Sovereign Vault Bridge
=========================================
Proxies the Suzerain's locally-hosted Jellyfin server (exposed via the
Mac → Cloudflare tunnel at `vault.thehustlerhaberdashery.com`) into the
Flixx Engine. Until JELLYFIN_URL is set in env, all endpoints return
503 with a clear, non-leaking error so the frontend can render an "offline"
state without crashing.

Routes
------
GET /api/jellyfin/status     · ping + version of the linked Jellyfin server
GET /api/jellyfin/libraries  · list of top-level libraries (Movies / Shows / Music)
GET /api/jellyfin/items      · paginated items (?parentId=&limit=&startIndex=)
GET /api/jellyfin/play-url   · builds an HLS master.m3u8 URL for a given itemId
                                · admin only (API key never leaks to public response)
"""
from __future__ import annotations

import os
from typing import Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query

from routers.common import get_current_user

jellyfin_bureau = APIRouter(prefix="/jellyfin", tags=["jellyfin"])


def _config() -> tuple[str, str]:
    url = (os.environ.get("JELLYFIN_URL") or "").rstrip("/")
    key = os.environ.get("JELLYFIN_API_KEY") or ""
    if not url or not key:
        raise HTTPException(
            503,
            "Jellyfin not configured · set JELLYFIN_URL + JELLYFIN_API_KEY in backend env",
        )
    return url, key


def _headers(key: str) -> dict:
    # Jellyfin accepts the API key via header for v10.8+
    return {
        "X-Emby-Token": key,
        "X-Emby-Authorization": (
            f'MediaBrowser Client="FlixxEngine", Device="EmergentPod", '
            f'DeviceId="flixx-pod-001", Version="1.0", Token="{key}"'
        ),
        "Accept": "application/json",
    }


@jellyfin_bureau.get("/status")
async def jellyfin_status():
    """Public ping — confirms tunnel + Jellyfin server reachable."""
    try:
        url, _ = _config()
    except HTTPException as exc:
        return {"online": False, "configured": False, "error": exc.detail}
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            r = await client.get(f"{url}/System/Info/Public")
            r.raise_for_status()
            data = r.json()
        return {
            "online": True,
            "configured": True,
            "host": url,
            "server_name": data.get("ServerName"),
            "version": data.get("Version"),
            "product_name": data.get("ProductName"),
            "id": data.get("Id"),
        }
    except Exception as exc:
        return {"online": False, "configured": True, "host": url, "error": str(exc)[:200]}


@jellyfin_bureau.get("/libraries")
async def jellyfin_libraries(user: dict = Depends(get_current_user)):
    """Admin-gated · returns the top-level library views from Jellyfin."""
    if (user.get("role") or "").lower() != "admin":
        raise HTTPException(403, "Admin only")
    url, key = _config()
    async with httpx.AsyncClient(timeout=10.0) as client:
        r = await client.get(f"{url}/Library/MediaFolders", headers=_headers(key))
        r.raise_for_status()
        data = r.json()
    libs = [
        {
            "id": it.get("Id"),
            "name": it.get("Name"),
            "type": it.get("CollectionType") or it.get("Type"),
            "item_count": it.get("ChildCount"),
        }
        for it in data.get("Items", [])
    ]
    return {"libraries": libs, "count": len(libs)}


@jellyfin_bureau.get("/items")
async def jellyfin_items(
    parentId: Optional[str] = Query(None),
    limit: int = Query(50, ge=1, le=200),
    startIndex: int = Query(0, ge=0),
    user: dict = Depends(get_current_user),
):
    """Admin-gated · paginated item list. Supply parentId to list within a library."""
    if (user.get("role") or "").lower() != "admin":
        raise HTTPException(403, "Admin only")
    url, key = _config()
    params = {
        "Recursive": "true",
        "IncludeItemTypes": "Movie,Episode,Video,MusicVideo",
        "Limit": str(limit),
        "StartIndex": str(startIndex),
        "Fields": "Overview,PremiereDate,RunTimeTicks,ProductionYear",
        "EnableImageTypes": "Primary,Backdrop,Thumb",
    }
    if parentId:
        params["ParentId"] = parentId
    async with httpx.AsyncClient(timeout=15.0) as client:
        r = await client.get(f"{url}/Items", params=params, headers=_headers(key))
        r.raise_for_status()
        data = r.json()
    items = []
    for it in data.get("Items", []):
        ticks = it.get("RunTimeTicks") or 0
        items.append({
            "id": it.get("Id"),
            "name": it.get("Name"),
            "type": it.get("Type"),
            "year": it.get("ProductionYear"),
            "overview": (it.get("Overview") or "")[:300],
            "duration_seconds": int(ticks / 10_000_000) if ticks else None,
            "poster": f"{url}/Items/{it.get('Id')}/Images/Primary?maxHeight=480",
        })
    return {
        "items": items,
        "total": data.get("TotalRecordCount", len(items)),
        "start": startIndex,
        "limit": limit,
    }


@jellyfin_bureau.get("/play-url")
async def jellyfin_play_url(itemId: str, user: dict = Depends(get_current_user)):
    """Admin-gated · builds an HLS master URL for a specific itemId.
    The API key is embedded in the query string — only ever return this
    URL to admin role users."""
    if (user.get("role") or "").lower() != "admin":
        raise HTTPException(403, "Admin only")
    url, key = _config()
    # Validate the item exists before handing back a URL
    async with httpx.AsyncClient(timeout=8.0) as client:
        r = await client.get(f"{url}/Items/{itemId}", headers=_headers(key))
        if r.status_code == 404:
            raise HTTPException(404, "Jellyfin item not found")
        r.raise_for_status()
    hls = f"{url}/Videos/{itemId}/master.m3u8?api_key={key}&PlaySessionId=flixx-{itemId}"
    return {"item_id": itemId, "hls_url": hls}


__all__ = ["jellyfin_bureau"]
