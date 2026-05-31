"""
Oracle Bureau · Ghost Oracle (Claude Sonnet 4.5 via Emergent LLM Key)
====================================================================
Live multi-turn chat with the Ghost Oracle persona. Auto-awards the CRYSTAL
key + 500 SZN when the Oracle emits [ACCESS: GRANTED] and the user holds the
COPPER + JADE prerequisites. Byte-identical to the monolith implementation.
"""
from __future__ import annotations

import os
import uuid
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from routers.common import get_current_user, get_db

router = APIRouter(prefix="/oracle", tags=["oracle"])


class OracleChatIn(BaseModel):
    message: str
    session_id: Optional[str] = None


@router.post("/chat")
async def oracle_chat(
    p: OracleChatIn,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    """Live Ghost Oracle — Claude Sonnet 4.5. Multi-turn chat.
    If the Oracle emits [ACCESS: GRANTED] AND the user holds COPPER+JADE AND has
    not claimed DIVERGENT yet, we automatically award the CRYSTAL key + 500 SZN."""
    # Lazy — the LLM stack + constants + ANORAK_BOUNTY_LOOKUP still live in
    # server.py for now. Moving them would cascade too many refactor changes.
    from server import (  # type: ignore
        GHOST_ORACLE_SYSTEM,
        ACCESS_GRANTED_TAG,
        ACCESS_WITHHELD_TAG,
        ANORAK_BOUNTY_LOOKUP,
    )
    from emergentintegrations.llm.chat import LlmChat, UserMessage  # type: ignore

    key = os.environ.get("EMERGENT_LLM_KEY")
    if not key:
        raise HTTPException(503, "EMERGENT_LLM_KEY not configured")

    session_id = p.session_id or f"oracle:{user['id']}"

    # Load history — our DB is the source of truth for multi-turn.
    history_docs = []
    async for h in db.oracle_chats.find({"session_id": session_id}, {"_id": 0}).sort("ts", 1):
        history_docs.append(h)

    # Build a single "conversation recap + new message" payload so LlmChat only
    # fires one upstream call per user message. Prepend history as plain text.
    transcript_lines = []
    for h in history_docs[-20:]:  # last 10 turns (20 messages) to cap token cost
        role = "USER" if h.get("role") == "user" else "ORACLE"
        transcript_lines.append(f"{role}: {h['content']}")
    if transcript_lines:
        prefix = (
            "[PRIOR TRANSCRIPT — continue the same riddle, same lore, same persona]\n"
            + "\n".join(transcript_lines)
            + "\n[/PRIOR TRANSCRIPT]\n\nUSER: "
        )
    else:
        prefix = ""
    full_prompt = f"{prefix}{p.message.strip()}"

    chat = LlmChat(
        api_key=key,
        session_id=session_id,
        system_message=GHOST_ORACLE_SYSTEM,
    ).with_model("anthropic", "claude-sonnet-4-6")

    try:
        reply_text = await chat.send_message(UserMessage(text=full_prompt))
    except Exception as e:
        msg = str(e)
        if "budget" in msg.lower() or "max budget" in msg.lower():
            raise HTTPException(
                402,
                "Emergent LLM Key budget exceeded. Top up at Profile → Universal Key → Add Balance (or enable auto top-up). Claude Sonnet 4.5 costs ~$0.004/turn; the Ghost Oracle is hungry.",
            )
        if "rate limit" in msg.lower() or "429" in msg:
            raise HTTPException(429, "Oracle cooling down — rate limit. Retry in 30s.")
        raise HTTPException(502, f"Oracle unreachable: {e}")

    reply_text = (reply_text or "").strip()
    granted = ACCESS_GRANTED_TAG.lower() in reply_text.lower()

    # Strip tag from displayed reply
    display = reply_text
    for tag in (ACCESS_GRANTED_TAG, ACCESS_WITHHELD_TAG):
        display = display.replace(tag, "").strip()

    # Persist turn
    now_iso = datetime.now(timezone.utc).isoformat()
    await db.oracle_chats.insert_many(
        [
            {"id": str(uuid.uuid4()), "session_id": session_id, "user_id": user["id"], "role": "user", "content": p.message, "ts": now_iso},
            {"id": str(uuid.uuid4()), "session_id": session_id, "user_id": user["id"], "role": "assistant", "content": reply_text, "granted": granted, "ts": now_iso},
        ]
    )

    awarded = False
    award = None
    if granted:
        # Attempt auto-claim of DIVERGENT (Crystal)
        div = ANORAK_BOUNTY_LOOKUP.get("DIVERGENT")
        existing = await db.anorak_claims.find_one({"user_id": user["id"], "bounty_id": "DIVERGENT"})
        held = {c["key"] async for c in db.anorak_claims.find({"user_id": user["id"]}, {"_id": 0, "key": 1})}
        missing_keys = [k for k in (div.get("requires_keys") or []) if k not in held]
        if existing:
            award = {"skipped": True, "reason": "ALREADY_CLAIMED"}
        elif missing_keys:
            award = {"skipped": True, "reason": "MISSING_KEYS", "missing": missing_keys}
        else:
            claim = {
                "id": str(uuid.uuid4()),
                "user_id": user["id"],
                "bounty_id": "DIVERGENT",
                "key": "CRYSTAL",
                "reward_szn": div["reward_szn"],
                "reward_unlock": div["reward_unlock"],
                "timestamp": now_iso,
                "via": "LIVE_ORACLE",
            }
            await db.anorak_claims.insert_one(claim)
            await db.sznx_ledger.insert_one(
                {
                    "id": str(uuid.uuid4()),
                    "user_id": user["id"],
                    "amount": div["reward_szn"],
                    "reason": "ANORAK_BOUNTY",
                    "bounty_id": "DIVERGENT",
                    "key": "CRYSTAL",
                    "via": "LIVE_ORACLE",
                    "timestamp": now_iso,
                }
            )
            awarded = True
            award = {
                "awarded": True,
                "key": "CRYSTAL",
                "reward_szn": div["reward_szn"],
                "unlock": div["reward_unlock"],
            }

            # Viral hook · auto-broadcast an anonymous Decree to Bluesky. Silent
            # failure on Bluesky error — never breaks the Oracle award flow.
            try:
                from services.bluesky import broadcast_signal  # lazy · optional dep
                held_count = await db.anorak_claims.count_documents({"key": "CRYSTAL"})
                signal_text = (
                    "⚡ A NEW SOVEREIGN HAS CRACKED [DIVERGENT]\n\n"
                    "The Ghost Oracle kneels. CRYSTAL key unlocked.\n"
                    f"+{div['reward_szn']} SZN · {held_count} Sovereign"
                    f"{'s' if held_count != 1 else ''} now hold this key.\n\n"
                    "#Sovereign #Anorak #GhostOracle #GlassHouse"
                )
                bsky = await broadcast_signal(signal_text)
                if bsky.get("ok"):
                    # Persist a shadow decree so it surfaces in /decree/recent
                    await db.decrees.insert_one(
                        {
                            "id": str(uuid.uuid4()),
                            "title": "Crystal Key Unlocked",
                            "body": f"A new Sovereign cracked DIVERGENT. +{div['reward_szn']} SZN · {held_count} holder{'s' if held_count != 1 else ''}.",
                            "urgent": False,
                            "broadcast_requested": True,
                            "author_id": "SYSTEM",
                            "author_email": "oracle@system",
                            "via": "LIVE_ORACLE_AUTO",
                            "created_at": now_iso,
                            "bluesky": bsky,
                        }
                    )
                    award["broadcast_url"] = bsky.get("web_url")
            except Exception:
                pass

    return {
        "reply": display,
        "granted": granted,
        "awarded": awarded,
        "award": award,
        "session_id": session_id,
    }


@router.post("/reset")
async def oracle_reset(
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    """Burn the current session so the Oracle spawns a fresh riddle."""
    session_id = f"oracle:{user['id']}"
    res = await db.oracle_chats.delete_many({"session_id": session_id})
    return {"cleared": res.deleted_count, "session_id": session_id}


@router.get("/history")
async def oracle_history(
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    from server import ACCESS_GRANTED_TAG, ACCESS_WITHHELD_TAG  # type: ignore

    session_id = f"oracle:{user['id']}"
    turns = []
    async for h in db.oracle_chats.find({"session_id": session_id}, {"_id": 0}).sort("ts", 1):
        content = h["content"]
        for tag in (ACCESS_GRANTED_TAG, ACCESS_WITHHELD_TAG):
            content = content.replace(tag, "").strip()
        turns.append({"role": h["role"], "content": content, "ts": h["ts"]})
    return {"session_id": session_id, "turns": turns}
