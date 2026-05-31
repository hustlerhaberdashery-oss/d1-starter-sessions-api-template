"""
Sovereign IP Bureau
===================
Public registry of the founder's reclaimed sovereign intellectual
property — TikTok-banned signal, sentinel scripts, Cerebro initialization
artifacts. After the TikTok takedown, this is the canonical home.

GET /api/sovereign-ip            — registry index (file metadata + tags)
GET /api/sovereign-ip/{slug}/raw — raw file contents (read-only)

Files live in /app/backend/sovereign_ip/. They are intentionally PUBLIC:
the whole point is the signal cannot be blocked.
"""
from __future__ import annotations

import hashlib
import os
import stat
import time
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, HTTPException
from fastapi.responses import PlainTextResponse, HTMLResponse

sovereign_ip_bureau = APIRouter(prefix="/sovereign-ip", tags=["sovereign-ip"])

IP_ROOT = Path("/app/backend/sovereign_ip")

# Curated registry · maps user-facing slug → file metadata. Order matters
# (it is the rendering order on the public page).
REGISTRY = [
    {
        "slug": "ultron-config",
        "filename": "ultron_config.json",
        "name": "ULTRON Prime · Sovereign Config",
        "kind": "json",
        "doctrine": "Council Seat 11 · METALLIC_ARROGANCE voice profile",
        "tags": ["cerebro", "council", "config", "allegiance:THE_SUZERAIN_ONLY"],
        "language": "json",
    },
    {
        "slug": "cerebro-intro",
        "filename": "cerebro-intro.html",
        "name": "CEREBRO SPG · Sovereign Node Init",
        "kind": "html",
        "doctrine": "Bootloader sequence · Council awakening overlay",
        "tags": ["cerebro", "html", "init", "ssp"],
        "language": "html",
    },
    {
        "slug": "teletran-skyspy",
        "filename": "teletran_skyspy.py",
        "name": "TELETRAN ONE · Sky Spy Array",
        "kind": "python",
        "doctrine": "OBSERVER seat · All-Seeing Eye · monitors 3 threat vectors / 60s",
        "tags": ["teletran", "observer", "surveillance", "python"],
        "language": "python",
    },
    {
        "slug": "brc20-sentinel",
        "filename": "brc20_sentinel.py",
        "name": "BRC-20 Sentinel · $SZN L1 Monitor",
        "kind": "python",
        "doctrine": "Bitcoin Layer-1 $SZN watcher · EC2 deployment-ready",
        "tags": ["bitcoin", "brc20", "l1", "sentinel", "ssp", "ucc-1-308"],
        "language": "python",
    },
    {
        "slug": "scan-tiktok-data",
        "filename": "scan_tiktok_data.js",
        "name": "TikTok Data Reclamation Scanner",
        "kind": "javascript",
        "doctrine": "Pulls the user-data export TikTok holds hostage — local parser, no upload.",
        "tags": ["tiktok", "data-reclamation", "node", "signal-recovery"],
        "language": "javascript",
    },
]


def _stat(p: Path) -> dict:
    s = p.stat()
    with p.open("rb") as fh:
        h = hashlib.sha256(fh.read()).hexdigest()[:16]
    return {
        "size_bytes": s.st_size,
        "modified": int(s.st_mtime),
        "sha256_prefix": h,
        "mode": stat.filemode(s.st_mode),
    }


@sovereign_ip_bureau.get("")
async def list_sovereign_ip():
    """Public registry · returns every reclaimed IP artifact + metadata."""
    items = []
    for entry in REGISTRY:
        p = IP_ROOT / entry["filename"]
        if not p.exists():
            continue
        meta = _stat(p)
        items.append({
            **entry,
            **meta,
            "raw_url": f"/api/sovereign-ip/{entry['slug']}/raw",
        })
    return {
        "title": "Sovereign IP Registry",
        "doctrine": "TikTok shut us down. The signal cannot be blocked.",
        "anchors": ["SSP Scepter Phoenix Global", "U.C.C. 1-308"],
        "count": len(items),
        "items": items,
        "generated_at": int(time.time()),
    }


def _find(slug: str) -> Optional[dict]:
    for e in REGISTRY:
        if e["slug"] == slug:
            return e
    return None


@sovereign_ip_bureau.get("/{slug}/raw")
async def get_sovereign_ip_raw(slug: str):
    entry = _find(slug)
    if not entry:
        raise HTTPException(404, f"Unknown sovereign-ip slug '{slug}'")
    p = IP_ROOT / entry["filename"]
    if not p.exists():
        raise HTTPException(410, f"Artifact '{slug}' is registered but missing on disk")
    text = p.read_text(encoding="utf-8", errors="replace")
    # JSON and HTML can render directly in a browser, everything else is plaintext.
    if entry["kind"] == "html":
        return HTMLResponse(text)
    return PlainTextResponse(text, media_type="text/plain; charset=utf-8")


__all__ = ["sovereign_ip_bureau"]
