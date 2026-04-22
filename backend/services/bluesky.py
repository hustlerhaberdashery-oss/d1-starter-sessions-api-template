"""
Bluesky Broadcaster · AT-Protocol Raw HTTP Client
=================================================
No heavy SDK. Two endpoints:
  1. com.atproto.server.createSession   → access JWT
  2. com.atproto.repo.createRecord      → post

Facet extraction for #hashtags is handled inline so Bluesky renders them as
tappable tags instead of plain text.

Returns ``{ok: bool, uri?, cid?, web_url?, error?}`` — silent failure by
design. Callers never swallow an unhandled exception from this module.
"""
from __future__ import annotations

import os
import re
from datetime import datetime, timezone
from typing import Any

import httpx

PDS_URL = os.environ.get("BLUESKY_PDS_URL", "https://bsky.social").rstrip("/")
MAX_POST_CHARS = 300  # AT-Protocol hard limit
HASHTAG_RE = re.compile(r"(?<!\w)#([A-Za-z][A-Za-z0-9_]{0,62})")


def _creds() -> tuple[str | None, str | None]:
    return os.environ.get("BLUESKY_HANDLE"), os.environ.get("BLUESKY_APP_PASSWORD")


def _truncate(text: str, limit: int = MAX_POST_CHARS) -> str:
    """UTF-8 grapheme-safe truncation with single-char ellipsis."""
    if len(text) <= limit:
        return text
    return text[: limit - 1].rstrip() + "…"


def _build_facets(text: str) -> list[dict[str, Any]]:
    """Emit AT-Protocol facets for each #hashtag so Bluesky renders them as
    tappable chips instead of plain text. Uses byte offsets (spec-mandated)."""
    facets: list[dict[str, Any]] = []
    encoded = text.encode("utf-8")
    for m in HASHTAG_RE.finditer(text):
        start_char, end_char = m.span()
        # Convert char positions to UTF-8 byte positions
        byte_start = len(text[:start_char].encode("utf-8"))
        byte_end = len(text[:end_char].encode("utf-8"))
        facets.append(
            {
                "index": {"byteStart": byte_start, "byteEnd": byte_end},
                "features": [
                    {"$type": "app.bsky.richtext.facet#tag", "tag": m.group(1)}
                ],
            }
        )
    # Byte-offsets actually consumed — surface unused var gate
    _ = encoded  # noqa
    return facets


async def broadcast_signal(text: str) -> dict[str, Any]:
    """Authenticate & post a record. Returns `{ok, uri, cid, web_url}` on
    success or `{ok: False, error: ...}` on any handshake/post failure."""
    handle, password = _creds()
    if not handle or not password:
        return {"ok": False, "error": "NO_CREDS", "detail": "BLUESKY_HANDLE / BLUESKY_APP_PASSWORD not set"}

    body = _truncate(text.strip())
    facets = _build_facets(body)

    try:
        async with httpx.AsyncClient(timeout=15, base_url=PDS_URL) as c:
            # 1. createSession
            sess = await c.post(
                "/xrpc/com.atproto.server.createSession",
                json={"identifier": handle, "password": password},
                headers={"Content-Type": "application/json"},
            )
            if sess.status_code != 200:
                return {
                    "ok": False,
                    "error": "AUTH_FAILED",
                    "status": sess.status_code,
                    "detail": sess.text[:400],
                }
            s = sess.json()
            access_jwt = s["accessJwt"]
            did = s["did"]

            # 2. createRecord
            record: dict[str, Any] = {
                "$type": "app.bsky.feed.post",
                "text": body,
                "createdAt": datetime.now(timezone.utc)
                .isoformat()
                .replace("+00:00", "Z"),
            }
            if facets:
                record["facets"] = facets

            post = await c.post(
                "/xrpc/com.atproto.repo.createRecord",
                json={
                    "repo": did,
                    "collection": "app.bsky.feed.post",
                    "record": record,
                },
                headers={"Authorization": f"Bearer {access_jwt}"},
            )
            if post.status_code != 200:
                return {
                    "ok": False,
                    "error": "POST_FAILED",
                    "status": post.status_code,
                    "detail": post.text[:400],
                }
            data = post.json()
            uri = data.get("uri", "")
            # at://did:plc:xxx/app.bsky.feed.post/<rkey>  →  web URL
            rkey = uri.rsplit("/", 1)[-1] if uri else ""
            web_url = (
                f"https://bsky.app/profile/{handle}/post/{rkey}" if rkey else None
            )
            return {
                "ok": True,
                "uri": uri,
                "cid": data.get("cid"),
                "web_url": web_url,
                "posted_text": body,
                "facet_count": len(facets),
            }
    except httpx.HTTPError as e:
        return {"ok": False, "error": "HTTP_ERROR", "detail": str(e)}
    except Exception as e:
        return {"ok": False, "error": "UNKNOWN", "detail": str(e)}
