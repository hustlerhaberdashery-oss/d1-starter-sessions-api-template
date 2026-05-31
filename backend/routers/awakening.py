"""
AWAKENING PROTOCOL — Suzerain Decree

Five comprehension gates that ascend the citizenship ladder. Each gate
asks an open-ended question the citizen must answer in their own words.
Claude Sonnet acts as the grader using a depth-specificity-personal-
claim rubric. The platform stores every attestation as part of the
citizen's permanent record.

Tiers:
  1. The Spook Who Sat by the Door     → Watu Banking Access
  2. The Murder of Fred Hampton        → SZNX Staking Multiplier
  3. S.O.S. Tidal Wave                 → Frequency 2674 Inner Circle
  4. The Wizard of Oz                  → Glass House Observer Status
  5. Little Black Sambo                → Full Citizen Sovereignty

Storage: `citizen_attestations` keyed by actor_key (user.id or guest UUID).
"""
from __future__ import annotations

import os
import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field

from routers.common import get_db

awakening_bureau = APIRouter(prefix="/awakening", tags=["awakening"])


TIERS = {
    1: {
        "title": "The Spook Who Sat by the Door",
        "subtitle": "Infiltration before liberation",
        "unlock": "Watu Banking Access",
        "question": (
            "Freeman's method was infiltration before liberation. "
            "Name the system you are currently inside, and your exit strategy."
        ),
        "mindset": "Train within the system. Strike from without.",
        "color": "#0EA5E9",
    },
    2: {
        "title": "The Murder of Fred Hampton",
        "subtitle": "How the State neutralizes unity",
        "unlock": "SZNX Staking Multiplier",
        "question": (
            "The Rainbow Coalition was neutralized within 18 months of "
            "formation. Identify the mechanism used and its modern equivalent."
        ),
        "mindset": "They do not fear violence; they fear Unity.",
        "color": "#DC2626",
    },
    3: {
        "title": "S.O.S. Tidal Wave",
        "subtitle": "The screen is a weapon",
        "unlock": "Frequency 2674 Inner Circle Access",
        "question": (
            "The fake disaster aired on television. Name one broadcast event "
            "in your lifetime that fits the same structural template."
        ),
        "mindset": "The Screen is a weapon. Do not trust the Broadcast.",
        "color": "#A855F7",
    },
    4: {
        "title": "The Wizard of Oz",
        "subtitle": "The man behind the curtain",
        "unlock": "Glass House Observer Status",
        "question": (
            "Who is pulling the levers in the system closest to your daily "
            "life? Name them. A shallow answer locks the tier."
        ),
        "mindset": "Ignore the spectral projection. Look at the little man pulling the levers.",
        "color": "#22C55E",
    },
    5: {
        "title": "Little Black Sambo",
        "subtitle": "The ban is the message",
        "unlock": "Full Citizen Sovereignty Designation",
        "question": (
            "You read what you were told not to read. What did the "
            "prohibition itself teach you — independent of the text?"
        ),
        "mindset": "I read what I am told not to read.",
        "color": "#7C2D12",
    },
}


@awakening_bureau.get("/protocol")
async def get_protocol():
    """Public — returns the full 5-tier curriculum and question set."""
    return {"tiers": [{"id": k, **v} for k, v in sorted(TIERS.items())]}


async def _resolve_actor(request: Request, thread_id: Optional[str]) -> tuple[str, Optional[str]]:
    """Return (actor_key, user_label) — copied pattern from cerebro router."""
    from routers.common import get_optional_user
    soft_user = await get_optional_user(request)
    if soft_user:
        uid = soft_user.get("id") or soft_user.get("email")
        if uid:
            return f"u:{uid}", soft_user.get("name") or soft_user.get("email")
    if thread_id:
        return f"a:{thread_id}", None
    return f"a:{uuid.uuid4().hex}", None


class AttestationIn(BaseModel):
    tier: int = Field(..., ge=1, le=5)
    answer: str
    thread_id: Optional[str] = None


@awakening_bureau.post("/submit")
async def submit_attestation(
    p: AttestationIn,
    request: Request,
    db=Depends(get_db),
):
    """Submit a citizen's answer for grading + permanent record."""
    if p.tier not in TIERS:
        raise HTTPException(400, f"Unknown tier {p.tier}")
    answer = (p.answer or "").strip()
    if len(answer) < 20:
        raise HTTPException(400, "Attestation too short. The Council requires depth.")

    actor_key, user_label = await _resolve_actor(request, p.thread_id)
    tier = TIERS[p.tier]

    # ── Grade with Claude ────────────────────────────────────────────
    key = os.environ.get("EMERGENT_LLM_KEY")
    if not key:
        raise HTTPException(503, "Grading engine offline (EMERGENT_LLM_KEY missing).")
    from emergentintegrations.llm.chat import LlmChat, UserMessage  # type: ignore

    rubric_system = (
        "You are the SCEPTER — judge of the Awakening Protocol. Grade the "
        "citizen's open-ended response strictly on three axes:\n"
        "  1. SPECIFICITY — names actual systems/events/institutions (not vague).\n"
        "  2. DEPTH — explains mechanism, not surface description.\n"
        "  3. PERSONAL CLAIM — connects to the citizen's own circumstance.\n\n"
        "Return ONLY valid JSON of the form:\n"
        "{\"verdict\": \"PASS\" or \"LOOP\", \"score\": 0-100, "
        "\"reasoning\": \"two-sentence judicial summary\", "
        "\"sigil\": \"one short title for the citizen's awakening level\"}\n\n"
        "PASS threshold: score >= 65. Below 65 is LOOP (cycle them back to "
        "the text). Reasoning addresses the citizen as 'Citizen' in second "
        "person, in the voice of a sovereign judge."
    )

    grader = LlmChat(
        api_key=key,
        session_id=f"awakening:{actor_key}:{p.tier}",
        system_message=rubric_system,
    ).with_model("anthropic", "claude-sonnet-4-6")

    grade_prompt = (
        f"TIER {p.tier}: {tier['title']}\n"
        f"QUESTION: {tier['question']}\n"
        f"MINDSET TARGET: {tier['mindset']}\n\n"
        f"CITIZEN ANSWER:\n{answer}\n\nGrade now."
    )

    try:
        raw = await grader.send_message(UserMessage(text=grade_prompt))
    except Exception as exc:
        raise HTTPException(502, f"Grader unreachable: {exc}")

    # Parse JSON best-effort
    import json
    import re
    verdict_data = {"verdict": "LOOP", "score": 0, "reasoning": "Grader returned no parseable verdict.", "sigil": "Unanchored"}
    try:
        m = re.search(r"\{.*\}", raw or "", re.S)
        if m:
            verdict_data = json.loads(m.group(0))
    except Exception:
        pass

    verdict = verdict_data.get("verdict", "LOOP").upper()
    score = int(verdict_data.get("score", 0) or 0)
    if verdict not in ("PASS", "LOOP"):
        verdict = "PASS" if score >= 65 else "LOOP"

    now = datetime.now(timezone.utc).isoformat()
    record = {
        "id": str(uuid.uuid4()),
        "actor_key": actor_key,
        "user_label": user_label,
        "tier": p.tier,
        "tier_title": tier["title"],
        "unlock": tier["unlock"],
        "question": tier["question"],
        "answer": answer,
        "verdict": verdict,
        "score": score,
        "reasoning": verdict_data.get("reasoning", ""),
        "sigil": verdict_data.get("sigil", "Citizen"),
        "created_at": now,
    }
    await db.citizen_attestations.insert_one(record)
    record.pop("_id", None)

    # On PASS, persist tier unlock on citizen ledger
    if verdict == "PASS":
        await db.citizen_unlocks.update_one(
            {"actor_key": actor_key},
            {
                "$addToSet": {"tiers_passed": p.tier, "unlocks": tier["unlock"]},
                "$set": {"last_pass_at": now, "actor_key": actor_key},
            },
            upsert=True,
        )

    return record


@awakening_bureau.get("/status")
async def get_status(
    request: Request,
    thread_id: Optional[str] = None,
    db=Depends(get_db),
):
    """Citizen's awakening record — which tiers passed, which still loop."""
    actor_key, user_label = await _resolve_actor(request, thread_id)
    unlocks = await db.citizen_unlocks.find_one({"actor_key": actor_key}, {"_id": 0}) or {}
    attestations = await db.citizen_attestations.find(
        {"actor_key": actor_key}, {"_id": 0, "answer": 0}
    ).sort("created_at", -1).to_list(length=50)
    passed = set(unlocks.get("tiers_passed", []))
    return {
        "actor_key": actor_key,
        "user_label": user_label,
        "tiers_passed": sorted(passed),
        "unlocks": unlocks.get("unlocks", []),
        "attestations": attestations,
        "is_full_citizen": len(passed) == 5,
    }


# ── XP accrual (Council Arena progression) ───────────────────────────
class XpHeartbeat(BaseModel):
    entity: str
    minutes: float = Field(1.0, ge=0.0, le=60.0)
    thread_id: Optional[str] = None
    source: Optional[str] = None  # e.g. "free-channel-guide" / "kindle"


@awakening_bureau.post("/xp/accrue")
async def accrue_xp(
    p: XpHeartbeat,
    request: Request,
    db=Depends(get_db),
):
    """Heartbeat: grant XP to the entity the citizen most recently
    summoned. One minute of Watch-to-Earn / Read-to-Earn = +1 XP."""
    actor_key, _ = await _resolve_actor(request, p.thread_id)
    entity = (p.entity or "").upper()
    if not entity:
        raise HTTPException(400, "entity required")
    inc = max(0.0, min(60.0, float(p.minutes)))
    now = datetime.now(timezone.utc).isoformat()
    await db.council_xp.update_one(
        {"actor_key": actor_key, "entity": entity},
        {
            "$inc": {"xp": inc},
            "$set": {"updated_at": now, "last_source": p.source or "unknown"},
            "$setOnInsert": {"actor_key": actor_key, "entity": entity, "created_at": now},
        },
        upsert=True,
    )
    doc = await db.council_xp.find_one(
        {"actor_key": actor_key, "entity": entity}, {"_id": 0}
    )
    return {"ok": True, "xp": doc.get("xp", 0), "entity": entity}


@awakening_bureau.get("/xp/roster")
async def xp_roster(
    request: Request,
    thread_id: Optional[str] = None,
    db=Depends(get_db),
):
    """Current XP totals across all entities for this citizen."""
    actor_key, _ = await _resolve_actor(request, thread_id)
    rows = await db.council_xp.find(
        {"actor_key": actor_key}, {"_id": 0}
    ).to_list(length=100)
    return {"actor_key": actor_key, "entities": rows}


__all__ = ["awakening_bureau"]
