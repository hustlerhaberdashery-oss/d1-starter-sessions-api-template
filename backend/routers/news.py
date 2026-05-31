"""
News Bureau · Sovereign WordPress + Meta Business Suite Feed
============================================================
Proxies the founder's public WordPress blog feed into a clean JSON shape
that the frontend can render as a "News & Reports" shelf.

  Source:  https://thehustlershaberdashery.wordpress.com/feed/

GET /api/news      — latest 20 posts
GET /api/news/health
"""
from __future__ import annotations

import os
import time
import xml.etree.ElementTree as ET
from datetime import datetime
from typing import Optional

import httpx
from fastapi import APIRouter, HTTPException

news_bureau = APIRouter(prefix="/news", tags=["news"])

WORDPRESS_FEED = (
    os.environ.get("WORDPRESS_FEED_URL")
    or "https://thehustlershaberdashery.wordpress.com/feed/"
)

# Cheap in-memory cache so we don't hammer WordPress.
_CACHE: dict = {"ts": 0.0, "data": None}
_CACHE_TTL = 600.0  # 10 minutes


def _strip_html(s: Optional[str]) -> str:
    if not s:
        return ""
    import re as _re
    t = _re.sub(r"<[^>]+>", "", s)
    t = _re.sub(r"\s+", " ", t).strip()
    return t[:480]


def _parse_pubdate(s: Optional[str]) -> Optional[str]:
    if not s:
        return None
    try:
        # RFC 822 → ISO
        from email.utils import parsedate_to_datetime
        d = parsedate_to_datetime(s)
        return d.isoformat()
    except Exception:
        return s


async def _fetch_feed():
    async with httpx.AsyncClient(timeout=12.0, follow_redirects=True) as client:
        r = await client.get(WORDPRESS_FEED, headers={"User-Agent": "FlixxEngine/1.0"})
        r.raise_for_status()
        return r.text


@news_bureau.get("/health")
async def news_health():
    return {"ok": True, "feed_url": WORDPRESS_FEED, "cache_ttl_seconds": _CACHE_TTL}


@news_bureau.get("")
async def news_index(limit: int = 20):
    now = time.time()
    if _CACHE["data"] and (now - _CACHE["ts"]) < _CACHE_TTL:
        items = _CACHE["data"]
        return {"items": items[:limit], "count": len(items), "cached": True, "source": "wordpress"}
    try:
        xml_text = await _fetch_feed()
    except Exception as exc:
        raise HTTPException(502, f"WordPress feed unreachable: {str(exc)[:200]}")

    items = []
    try:
        root = ET.fromstring(xml_text)
        ns = {"content": "http://purl.org/rss/1.0/modules/content/"}
        for item in root.findall(".//item"):
            title = (item.findtext("title") or "").strip()
            link = (item.findtext("link") or "").strip()
            descr = item.findtext("description") or item.findtext("content:encoded", default="", namespaces=ns)
            pub = item.findtext("pubDate")
            categories = [c.text for c in item.findall("category") if c.text]
            items.append({
                "title": title,
                "link": link,
                "summary": _strip_html(descr),
                "published": _parse_pubdate(pub),
                "categories": categories[:5],
            })
    except Exception as exc:
        raise HTTPException(502, f"Failed to parse WordPress feed: {str(exc)[:200]}")

    _CACHE["ts"] = now
    _CACHE["data"] = items
    return {"items": items[:limit], "count": len(items), "cached": False, "source": "wordpress"}


__all__ = ["news_bureau"]
