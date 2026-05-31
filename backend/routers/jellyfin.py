"""
Jellyfin Bureau · Sovereign Vault Bridge
=========================================
Proxies the Suzerain's locally-hosted Jellyfin server (exposed via the
Mac → Cloudflare tunnel at `vault.thehustlerhaberdashery.com`) into the
Flixx Engine.

PUBLIC ROUTES (no auth) · safe to share:
  GET /api/jellyfin/status                 — ping + version
  GET /api/jellyfin/banned-books           — items in the Banned Books library
  GET /api/jellyfin/library/{name}/items   — items in any named library
  GET /api/jellyfin/proxy/{itemId}         — streams the file through our domain
                                              (hides JELLYFIN_URL + API key)
  GET /api/jellyfin/poster/{itemId}        — proxies the Primary image

ADMIN ROUTES (role=admin):
  GET /api/jellyfin/libraries              — full library list with IDs
  GET /api/jellyfin/items                  — raw paginated query
  GET /api/jellyfin/play-url               — HLS master URL with embedded api_key
"""
from __future__ import annotations

import os
from typing import Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, Request
from fastapi.responses import StreamingResponse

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
    return {
        "X-Emby-Token": key,
        "X-Emby-Authorization": (
            f'MediaBrowser Client="FlixxEngine", Device="EmergentPod", '
            f'DeviceId="flixx-pod-001", Version="1.0", Token="{key}"'
        ),
        "Accept": "application/json",
    }


def _normalize_item(url: str, it: dict) -> dict:
    ticks = it.get("RunTimeTicks") or 0
    item_id = it.get("Id")
    return {
        "id": item_id,
        "name": it.get("Name"),
        "type": it.get("Type"),
        "year": it.get("ProductionYear"),
        "overview": (it.get("Overview") or "")[:600],
        "duration_seconds": int(ticks / 10_000_000) if ticks else None,
        # IMPORTANT: poster + stream URLs go through our domain — Jellyfin URL
        # + API key never reach the public client.
        "poster": f"/api/jellyfin/poster/{item_id}",
        "stream": f"/api/jellyfin/proxy/{item_id}",
    }


# ── PUBLIC ─────────────────────────────────────────────────────────────────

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


async def _find_library_id_by_name(client: httpx.AsyncClient, url: str, key: str, name_substr: str) -> Optional[str]:
    """Find a top-level library whose Name contains `name_substr` (case-insensitive)."""
    r = await client.get(f"{url}/Library/MediaFolders", headers=_headers(key))
    r.raise_for_status()
    for it in (r.json() or {}).get("Items", []):
        nm = (it.get("Name") or "").lower()
        if name_substr.lower() in nm:
            return it.get("Id")
    return None


@jellyfin_bureau.get("/banned-books")
async def jellyfin_banned_books(limit: int = Query(60, ge=1, le=200)):
    """Public · returns the founder's Banned Books library from Jellyfin.

    Stream + poster URLs are routed through `/api/jellyfin/proxy/*` so
    the Jellyfin host and API key never leak to the public client.
    """
    url, key = _config()
    async with httpx.AsyncClient(timeout=15.0) as client:
        lib_id = await _find_library_id_by_name(client, url, key, "banned")
        if not lib_id:
            # Fall back to any "Books" library so the page is never empty
            lib_id = await _find_library_id_by_name(client, url, key, "book")
        if not lib_id:
            return {"items": [], "total": 0, "library_id": None, "note": "No 'Banned Books' library found in Jellyfin · create one on the vault and the page populates."}
        params = {
            "Recursive": "true",
            "ParentId": lib_id,
            "IncludeItemTypes": "Book,AudioBook,MusicAlbum,Movie,Episode,Video,Photo",
            "Limit": str(limit),
            "Fields": "Overview,PremiereDate,ProductionYear,RunTimeTicks",
            "SortBy": "SortName",
            "SortOrder": "Ascending",
        }
        r = await client.get(f"{url}/Items", params=params, headers=_headers(key))
        r.raise_for_status()
        data = r.json()
    items = [_normalize_item(url, it) for it in data.get("Items", [])]
    return {"items": items, "total": data.get("TotalRecordCount", len(items)), "library_id": lib_id}


@jellyfin_bureau.get("/vault")
async def jellyfin_vault(per_library: int = Query(12, ge=1, le=40)):
    """Public · returns the founder's full library tree as a single payload.

    For every top-level library the founder has created, we return its
    metadata + a small sample of items (capped by `per_library`). Stream
    + poster URLs are proxied through our domain.
    """
    url, key = _config()
    out = {"server": None, "libraries": []}
    async with httpx.AsyncClient(timeout=20.0) as client:
        # Server name first
        try:
            ri = await client.get(f"{url}/System/Info/Public")
            if ri.status_code == 200:
                ji = ri.json()
                out["server"] = {"name": ji.get("ServerName"), "version": ji.get("Version")}
        except Exception:
            pass

        try:
            r = await client.get(f"{url}/Library/MediaFolders", headers=_headers(key))
            r.raise_for_status()
            folders = (r.json() or {}).get("Items", [])
        except Exception as exc:
            raise HTTPException(502, f"Jellyfin libraries unreachable: {str(exc)[:200]}")

        for folder in folders:
            fid = folder.get("Id")
            fname = folder.get("Name") or ""
            ftype = folder.get("CollectionType") or folder.get("Type")
            if not fid:
                continue
            params = {
                "Recursive": "true",
                "ParentId": fid,
                "IncludeItemTypes": "Book,AudioBook,MusicAlbum,Movie,Episode,Video,MusicVideo,Audio,Photo,Series",
                "Limit": str(per_library),
                "Fields": "Overview,ProductionYear,RunTimeTicks",
                "SortBy": "DateCreated,SortName",
                "SortOrder": "Descending",
            }
            items = []
            total = 0
            try:
                ri = await client.get(f"{url}/Items", params=params, headers=_headers(key), timeout=15.0)
                ri.raise_for_status()
                jd = ri.json()
                items = [_normalize_item(url, it) for it in jd.get("Items", [])]
                total = jd.get("TotalRecordCount", len(items))
            except Exception:
                # Skip silently — slower libraries don't block the rest of the vault
                items = []
                total = 0
            out["libraries"].append({
                "id": fid,
                "name": fname,
                "type": ftype,
                "total": total,
                "items": items,
            })
    out["library_count"] = len(out["libraries"])
    out["total_items"] = sum(lib.get("total", 0) for lib in out["libraries"])
    return out


@jellyfin_bureau.get("/library/{name}/items")
async def jellyfin_library_named(name: str, limit: int = Query(60, ge=1, le=200)):
    """Public · returns items in any library whose name contains `name`."""
    url, key = _config()
    async with httpx.AsyncClient(timeout=15.0) as client:
        lib_id = await _find_library_id_by_name(client, url, key, name)
        if not lib_id:
            return {"items": [], "total": 0, "library_id": None, "note": f"No library matching '{name}' found in Jellyfin."}
        params = {
            "Recursive": "true",
            "ParentId": lib_id,
            "IncludeItemTypes": "Book,AudioBook,MusicAlbum,Movie,Episode,Video,Photo",
            "Limit": str(limit),
            "Fields": "Overview,ProductionYear,RunTimeTicks",
            "SortBy": "SortName",
        }
        r = await client.get(f"{url}/Items", params=params, headers=_headers(key))
        r.raise_for_status()
        data = r.json()
    items = [_normalize_item(url, it) for it in data.get("Items", [])]
    return {"items": items, "total": data.get("TotalRecordCount", len(items)), "library_id": lib_id}


@jellyfin_bureau.get("/poster/{item_id}")
async def jellyfin_poster(item_id: str, maxHeight: int = Query(480, ge=64, le=1080)):
    """Public · proxies Jellyfin's Primary image for an item."""
    url, key = _config()
    target = f"{url}/Items/{item_id}/Images/Primary"
    async with httpx.AsyncClient(timeout=15.0) as client:
        r = await client.get(target, params={"maxHeight": maxHeight, "api_key": key})
        if r.status_code != 200:
            raise HTTPException(r.status_code, "Poster not available")
        return StreamingResponse(
            iter([r.content]),
            media_type=r.headers.get("content-type") or "image/jpeg",
            headers={"Cache-Control": "public, max-age=86400"},
        )


@jellyfin_bureau.get("/proxy/{item_id}")
async def jellyfin_proxy(item_id: str, request: Request):
    """Public · streams the underlying item file through our domain.

    For BOOKS → returns the original file (PDF / EPUB) via /Items/{id}/Download.
    For VIDEO/AUDIO → falls back to /Videos/{id}/stream (transcoded).

    Range headers are forwarded so iOS/Chrome/Safari can scrub the video.
    """
    url, key = _config()
    # Step 1: probe the item type
    async with httpx.AsyncClient(timeout=10.0) as probe:
        info = await probe.get(f"{url}/Items/{item_id}", headers=_headers(key))
        if info.status_code == 404:
            raise HTTPException(404, "Item not found")
        info.raise_for_status()
        meta = info.json()
    itype = (meta.get("Type") or "").lower()

    if itype in {"book", "audiobook"}:
        target = f"{url}/Items/{item_id}/Download"
    elif itype in {"movie", "episode", "video", "musicvideo"}:
        target = f"{url}/Videos/{item_id}/stream"
    elif itype in {"audio", "song", "musicalbum"}:
        target = f"{url}/Audio/{item_id}/stream"
    else:
        target = f"{url}/Items/{item_id}/Download"

    headers = {**_headers(key)}
    # Forward Range for video seeking
    rng = request.headers.get("range")
    if rng:
        headers["Range"] = rng

    client = httpx.AsyncClient(timeout=None)
    req = client.build_request("GET", target, headers=headers, params={"api_key": key})
    upstream = await client.send(req, stream=True)
    if upstream.status_code >= 400:
        body = await upstream.aread()
        await upstream.aclose()
        await client.aclose()
        raise HTTPException(upstream.status_code, body[:200].decode("utf-8", "replace"))

    async def gen():
        try:
            async for chunk in upstream.aiter_bytes(chunk_size=64 * 1024):
                yield chunk
        finally:
            await upstream.aclose()
            await client.aclose()

    # Mirror critical streaming headers (Content-Type, Content-Range, etc.)
    passthru = {
        k: v for k, v in upstream.headers.items()
        if k.lower() in {"content-type", "content-length", "content-range", "accept-ranges", "content-disposition"}
    }
    return StreamingResponse(
        gen(),
        status_code=upstream.status_code,
        headers=passthru,
        media_type=upstream.headers.get("content-type"),
    )


# ── ADMIN ──────────────────────────────────────────────────────────────────

@jellyfin_bureau.get("/libraries")
async def jellyfin_libraries(user: dict = Depends(get_current_user)):
    """Admin · raw library list including IDs."""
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
    """Admin · raw paginated query."""
    if (user.get("role") or "").lower() != "admin":
        raise HTTPException(403, "Admin only")
    url, key = _config()
    params = {
        "Recursive": "true",
        "IncludeItemTypes": "Book,AudioBook,Movie,Episode,Video,MusicVideo,MusicAlbum,Audio,Photo",
        "Limit": str(limit),
        "StartIndex": str(startIndex),
        "Fields": "Overview,PremiereDate,RunTimeTicks,ProductionYear",
    }
    if parentId:
        params["ParentId"] = parentId
    async with httpx.AsyncClient(timeout=15.0) as client:
        r = await client.get(f"{url}/Items", params=params, headers=_headers(key))
        r.raise_for_status()
        data = r.json()
    items = [_normalize_item(url, it) for it in data.get("Items", [])]
    return {
        "items": items,
        "total": data.get("TotalRecordCount", len(items)),
        "start": startIndex,
        "limit": limit,
    }


@jellyfin_bureau.get("/play-url")
async def jellyfin_play_url(itemId: str, user: dict = Depends(get_current_user)):
    """Admin · builds the HLS master URL (api_key embedded)."""
    if (user.get("role") or "").lower() != "admin":
        raise HTTPException(403, "Admin only")
    url, key = _config()
    async with httpx.AsyncClient(timeout=8.0) as client:
        r = await client.get(f"{url}/Items/{itemId}", headers=_headers(key))
        if r.status_code == 404:
            raise HTTPException(404, "Jellyfin item not found")
        r.raise_for_status()
    hls = f"{url}/Videos/{itemId}/master.m3u8?api_key={key}&PlaySessionId=flixx-{itemId}"
    return {"item_id": itemId, "hls_url": hls}


__all__ = ["jellyfin_bureau"]
