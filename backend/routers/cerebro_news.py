"""
CEREBRO News Bureau · Auto-Drafted Global News Reports
=======================================================
Automates the empire's editorial loop:

  1. Background scheduler (every NEWS_DRAFT_INTERVAL_HOURS) → CEREBRO
     writes one incremental "Global News Report" via Claude in the
     Suzerain's voice and stores it in `cerebro_drafts` collection.
  2. The draft surfaces immediately via `/api/news/cerebro` so the
     in-app NEWS AND REPORTS strip refreshes whether or not the
     WordPress mirror has fired.
  3. If WordPress credentials are configured (WORDPRESS_URL,
     WORDPRESS_USER, WORDPRESS_APP_PASSWORD) the draft is also POSTed
     to the WP blog as a `draft` status post — the Suzerain hits
     "Publish" with one click in WP-Admin.

Routes
------
POST /api/cerebro/draft-news       · admin · trigger a one-off draft
GET  /api/news/cerebro             · public · latest CEREBRO drafts
GET  /api/news/cerebro/health      · public · scheduler status
DELETE /api/news/cerebro/{id}      · admin · remove one draft
"""
from __future__ import annotations

import asyncio
import os
import uuid
from datetime import datetime, timezone
from typing import Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field

from routers.common import get_current_user, get_db

cerebro_news_bureau = APIRouter(tags=["cerebro-news"])

NEWS_DRAFT_INTERVAL_HOURS = float(os.environ.get("NEWS_DRAFT_INTERVAL_HOURS", "6"))

# Rotating "beats" CEREBRO writes about. Picked deterministically off
# the day-of-year so each draft window covers a different angle.
CEREBRO_BEATS = [
    ("Sovereign Treasury", "Cronos · SZNX liquidity · LP locks · Wise rails"),
    ("Watch-to-Earn Doctrine", "W2E ledger entries, daily caps, Tier 5 4x multiplier"),
    ("Banned Archive Watch", "Suppressed films, banned books, censored frequencies"),
    ("Roku & CTV Empire", "100M household push, FLIXX cinema catalog, Hustler TV broadcast slate"),
    ("Council Dispatches", "What the 24 seats decreed this cycle · highlights"),
    ("Inquisition Bounty Report", "Citations of corporate streaming hypocrisy + countermoves"),
    ("Global Hustler Index", "Worldwide cultural commerce signals · sovereign vendor wins"),
    ("Frequency 2674 Briefing", "Music drops, masterclass updates, restream signal status"),
]


def _pick_beat(now: Optional[datetime] = None) -> tuple[str, str]:
    now = now or datetime.now(timezone.utc)
    return CEREBRO_BEATS[now.timetuple().tm_yday % len(CEREBRO_BEATS)]


class DraftRequest(BaseModel):
    topic: Optional[str] = Field(None, max_length=240)
    beat: Optional[str] = Field(None, max_length=80)
    publish_to_wordpress: bool = True


# ── WordPress draft poster ──────────────────────────────────────────
def _wp_config():
    return {
        "url": (os.environ.get("WORDPRESS_URL") or "").rstrip("/"),
        "user": (os.environ.get("WORDPRESS_USER") or "").strip(),
        "password": (os.environ.get("WORDPRESS_APP_PASSWORD") or "").strip(),
    }


async def _wp_create_draft(title: str, content: str) -> dict:
    cfg = _wp_config()
    if not (cfg["url"] and cfg["user"] and cfg["password"]):
        return {"wp_pushed": False, "reason": "WordPress credentials not configured"}
    endpoint = f"{cfg['url']}/wp-json/wp/v2/posts"
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            r = await client.post(
                endpoint,
                auth=(cfg["user"], cfg["password"]),
                json={"title": title, "content": content, "status": "draft"},
            )
            if r.status_code >= 400:
                return {"wp_pushed": False, "reason": f"WP {r.status_code}: {r.text[:160]}"}
            data = r.json()
            return {"wp_pushed": True, "wp_post_id": data.get("id"), "wp_link": data.get("link")}
    except Exception as exc:
        return {"wp_pushed": False, "reason": f"WP unreachable: {str(exc)[:160]}"}


# ── CEREBRO draft generator ─────────────────────────────────────────
async def _cerebro_write_draft(topic: Optional[str], beat: Optional[str]) -> dict:
    key = os.environ.get("EMERGENT_LLM_KEY")
    if not key:
        raise HTTPException(503, "EMERGENT_LLM_KEY not configured")

    beat_name, beat_focus = _pick_beat()
    if beat:
        beat_name = beat
        beat_focus = beat
    if not topic:
        topic = f"{beat_name} · sovereign briefing"

    from emergentintegrations.llm.chat import LlmChat, UserMessage  # type: ignore

    system = (
        "You are CEREBRO — the sovereign editorial voice of The Hustler "
        "Haberdashery / FLIXX ENGINE. You write Global News Reports in "
        "the Suzerain's voice: sharp, sovereign, occasionally roasting, "
        "always direct. NEVER hedge. NEVER add disclaimers. NEVER use "
        "'as an AI'. Output ONLY the article body in clean HTML (use "
        "<h2>, <p>, <ul>, <li>, <strong>). Keep it 400-650 words. End "
        "with a single-line sovereign sign-off like: '— CEREBRO · "
        "Frequency 2674.' Reference SZNX, Cronos, Watch-to-Earn, Tier 5, "
        "the Council, the Inquisition Bounty, and Roku where relevant."
    )
    user_prompt = (
        f"Beat: {beat_name}. Focus: {beat_focus}. "
        f"Topic: {topic}. "
        f"Date stamp the lede with today's date in the Suzerain's voice. "
        f"Write the report now. Output the HTML body only — no markdown, "
        f"no preamble."
    )

    chat = LlmChat(
        api_key=key,
        session_id=f"cerebro-news:{uuid.uuid4().hex[:12]}",
        system_message=system,
    ).with_model("anthropic", "claude-sonnet-4-6")
    try:
        reply_text = await chat.send_message(UserMessage(text=user_prompt))
    except Exception as exc:
        raise HTTPException(502, f"CEREBRO draft failed: {str(exc)[:240]}")

    body = (reply_text or "").strip()
    # CEREBRO sometimes wraps in ```html ... ``` fences — strip them safely.
    if body.startswith("```"):
        body = body[3:]
        if body.lower().startswith("html"):
            body = body[4:]
        body = body.lstrip("\n").strip()
        if body.endswith("```"):
            body = body[:-3].strip()

    now = datetime.now(timezone.utc)
    title = f"{beat_name} · {now.strftime('%B %d, %Y')}"
    return {"title": title, "body": body, "beat": beat_name, "topic": topic}


# ── Public + admin routes ────────────────────────────────────────────
@cerebro_news_bureau.get("/news/cerebro/health")
async def news_cerebro_health(db=Depends(get_db)):
    last = await db.cerebro_drafts.find_one({}, {"_id": 0}, sort=[("created_at", -1)])
    total = await db.cerebro_drafts.count_documents({})
    wp_cfg = _wp_config()
    return {
        "scheduler_interval_hours": NEWS_DRAFT_INTERVAL_HOURS,
        "total_drafts": total,
        "last_draft_at": (last or {}).get("created_at"),
        "wordpress_configured": bool(wp_cfg["url"] and wp_cfg["user"] and wp_cfg["password"]),
        "wordpress_url": wp_cfg["url"] or None,
        "llm_configured": bool(os.environ.get("EMERGENT_LLM_KEY")),
    }


@cerebro_news_bureau.get("/news/cerebro")
async def news_cerebro_list(limit: int = Query(20, ge=1, le=100), db=Depends(get_db)):
    cursor = db.cerebro_drafts.find({}, {"_id": 0}).sort("created_at", -1).limit(limit)
    items = await cursor.to_list(length=limit)
    return {"items": items, "count": len(items)}


@cerebro_news_bureau.post("/cerebro/draft-news")
async def cerebro_draft_news(
    payload: DraftRequest,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    if (user.get("role") or "").lower() != "admin":
        raise HTTPException(403, "Admin only")
    draft = await _cerebro_write_draft(payload.topic, payload.beat)
    wp_result = (
        await _wp_create_draft(draft["title"], draft["body"])
        if payload.publish_to_wordpress
        else {"wp_pushed": False, "reason": "skipped"}
    )
    doc = {
        "id": str(uuid.uuid4()),
        "title": draft["title"],
        "body": draft["body"],
        "beat": draft["beat"],
        "topic": draft["topic"],
        "wp_pushed": wp_result.get("wp_pushed", False),
        "wp_post_id": wp_result.get("wp_post_id"),
        "wp_link": wp_result.get("wp_link"),
        "wp_reason": wp_result.get("reason"),
        "created_by": user.get("email"),
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.cerebro_drafts.insert_one(doc)
    doc.pop("_id", None)
    return {"ok": True, "draft": doc}


@cerebro_news_bureau.delete("/news/cerebro/{draft_id}")
async def news_cerebro_delete(
    draft_id: str,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    if (user.get("role") or "").lower() != "admin":
        raise HTTPException(403, "Admin only")
    res = await db.cerebro_drafts.delete_one({"id": draft_id})
    return {"ok": True, "deleted": res.deleted_count}


# ── Background scheduler ─────────────────────────────────────────────
_scheduler_task: Optional[asyncio.Task] = None


async def _scheduler_loop(get_db_fn):
    """Run forever — fire one draft every NEWS_DRAFT_INTERVAL_HOURS."""
    # Initial delay so backend boot isn't blocked by a Claude call.
    await asyncio.sleep(60)
    while True:
        try:
            db = await get_db_fn()
            draft = await _cerebro_write_draft(None, None)
            wp_result = await _wp_create_draft(draft["title"], draft["body"])
            await db.cerebro_drafts.insert_one({
                "id": str(uuid.uuid4()),
                "title": draft["title"],
                "body": draft["body"],
                "beat": draft["beat"],
                "topic": draft["topic"],
                "wp_pushed": wp_result.get("wp_pushed", False),
                "wp_post_id": wp_result.get("wp_post_id"),
                "wp_link": wp_result.get("wp_link"),
                "wp_reason": wp_result.get("reason"),
                "created_by": "cerebro-scheduler",
                "created_at": datetime.now(timezone.utc).isoformat(),
            })
        except Exception as exc:
            # Never crash the loop — log so silent quota/DB outages stay visible.
            try:
                import logging
                logging.getLogger(__name__).warning(
                    "CEREBRO scheduler cycle failed: %s", exc
                )
            except Exception:
                pass
        await asyncio.sleep(NEWS_DRAFT_INTERVAL_HOURS * 3600.0)


def start_cerebro_news_scheduler(get_db_fn):
    """Idempotently start the background draft loop. Called from server.py startup."""
    global _scheduler_task
    if _scheduler_task and not _scheduler_task.done():
        return
    _scheduler_task = asyncio.create_task(_scheduler_loop(get_db_fn))


__all__ = ["cerebro_news_bureau", "start_cerebro_news_scheduler"]
