"""
Magic Link Bureau · The Haberdashery Loop
=========================================
Operation: THE SINGULARITY · Pillar 3 (commerce lure)

Every physical item is a Key. When a Shopify order clears, this bureau:
  1. Verifies the Shopify HMAC signature (if SHOPIFY_WEBHOOK_SECRET is set).
  2. Generates a short-lived JWT magic link scoped to the buyer's email.
  3. Grants a one-month "SZNX Premium" credit (600 SZN bundle) to their ledger.
  4. Emails the link via Resend (if RESEND_API_KEY is wired) — otherwise
     drops the link into /api/magic-links/recent for the admin console.
  5. Returns 200 to Shopify in <5s so the webhook isn't retried.

Routes
------
POST /api/shopify/webhook/order-paid   · Shopify 'orders/paid' webhook target
GET  /api/magic-links/recent           · admin · fallback console when email is down
GET  /api/magic-links/consume          · exchange link → session (sets Bearer token client-side)
"""
from __future__ import annotations

import asyncio
import base64
import hashlib
import hmac
import json
import logging
import os
import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional

import jwt
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel

from routers.common import get_current_user, get_db

logger = logging.getLogger(__name__)
magic_link_bureau = APIRouter(tags=["magic-link"])

RESEND_API_KEY = os.environ.get("RESEND_API_KEY", "").strip()
SENDER_EMAIL = os.environ.get("SENDER_EMAIL", "").strip()
SHOPIFY_WEBHOOK_SECRET = os.environ.get("SHOPIFY_WEBHOOK_SECRET", "").strip()
TRIAL_URL = os.environ.get("TRIAL_REDIRECT_URL", "https://suzerain.online/").rstrip("/")
APP_PUBLIC_URL = os.environ.get("APP_PUBLIC_URL", TRIAL_URL).rstrip("/")
MAGIC_LINK_TTL_MIN = int(os.environ.get("MAGIC_LINK_TTL_MIN", "30"))
HABERDASHERY_BUNDLE_SZN = int(os.environ.get("HABERDASHERY_BUNDLE_SZN", "600"))  # 1-month premium


def _secret() -> str:
    from server import _secret as _monolith_secret  # reuse the monolith JWT secret
    return _monolith_secret()


def _mint_magic_token(email: str, bundle_id: str) -> str:
    payload = {
        "sub": email.lower().strip(),
        "type": "magic_link",
        "bundle_id": bundle_id,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=MAGIC_LINK_TTL_MIN),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, _secret(), algorithm="HS256")


def _verify_shopify_hmac(raw_body: bytes, hmac_header: str) -> bool:
    if not SHOPIFY_WEBHOOK_SECRET:
        # No secret configured = trust-mode; log but don't reject (ship-today posture)
        logger.warning("SHOPIFY_WEBHOOK_SECRET not set — webhook accepted without verification")
        return True
    if not hmac_header:
        return False
    digest = hmac.new(
        SHOPIFY_WEBHOOK_SECRET.encode("utf-8"),
        raw_body,
        hashlib.sha256,
    ).digest()
    computed = base64.b64encode(digest).decode()
    return hmac.compare_digest(computed, hmac_header)


async def _send_magic_email(to_email: str, magic_url: str, order_name: str, product_title: str) -> dict:
    """Best-effort Resend send. Returns {sent: bool, reason: str, email_id: str|None}."""
    if not (RESEND_API_KEY and SENDER_EMAIL):
        return {"sent": False, "reason": "Resend not configured (RESEND_API_KEY / SENDER_EMAIL missing)"}
    import resend
    resend.api_key = RESEND_API_KEY
    html = f"""
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#050505;padding:48px 16px;font-family:-apple-system,sans-serif;color:#f4f4f5;">
      <tr><td align="center">
        <table width="560" cellpadding="0" cellspacing="0" style="background:#0f0f0f;border:1px solid #22c55e33;border-radius:14px;padding:40px 36px;">
          <tr><td align="center" style="padding-bottom:12px;">
            <div style="font-size:10px;letter-spacing:.35em;color:#22c55e;text-transform:uppercase;">Hustler Haberdashery · Singularity Key</div>
          </td></tr>
          <tr><td align="center" style="padding-bottom:24px;">
            <h1 style="font-size:32px;margin:0;letter-spacing:-.02em;color:#fff;">The Key has been minted.</h1>
          </td></tr>
          <tr><td style="color:#a1a1aa;font-size:14px;line-height:1.7;padding-bottom:20px;">
            Order <strong style="color:#f5c518;">{order_name}</strong> — your <strong>{product_title}</strong> unlocks one month of
            <strong style="color:#22c55e;">SZNX Premium</strong> (+{HABERDASHERY_BUNDLE_SZN} SZN credit). The link below auto-logs you in.
          </td></tr>
          <tr><td align="center" style="padding:8px 0 28px;">
            <a href="{magic_url}" style="background:#22c55e;color:#050505;font-weight:700;text-decoration:none;padding:14px 36px;border-radius:999px;letter-spacing:.08em;text-transform:uppercase;font-size:12px;">Claim the Throne →</a>
          </td></tr>
          <tr><td style="color:#52525b;font-size:11px;line-height:1.6;border-top:1px solid #27272a;padding-top:20px;">
            Link expires in {MAGIC_LINK_TTL_MIN} minutes. If you didn't place this order, ignore this message.
          </td></tr>
        </table>
        <div style="color:#52525b;font-size:10px;letter-spacing:.3em;margin-top:24px;">FLIXX · SUZERAIN · SZNX/2674</div>
      </td></tr>
    </table>
    """.strip()
    params = {
        "from": SENDER_EMAIL,
        "to": [to_email],
        "subject": f"Your Haberdashery Key · Order {order_name}",
        "html": html,
    }
    try:
        email = await asyncio.to_thread(resend.Emails.send, params)
        return {"sent": True, "email_id": (email or {}).get("id"), "reason": "ok"}
    except Exception as e:
        logger.exception("Resend dispatch failed")
        return {"sent": False, "reason": f"Resend error: {e}"}


async def _grant_szn_credit(db, email: str, amount: int, bundle_id: str):
    """Issues +amount SZN to the user's ledger. If the user doesn't exist yet, the
    credit is parked on a pending-vassals collection keyed by email — when the
    magic link redeems, the ledger entry is created on the fly."""
    user = await db.users.find_one({"email": email.lower().strip()}, {"_id": 0})
    now = datetime.now(timezone.utc).isoformat()
    ledger_entry = {
        "id": str(uuid.uuid4()),
        "bundle_id": bundle_id,
        "email": email.lower().strip(),
        "delta": int(amount),
        "reason": "HABERDASHERY_KEY",
        "at": now,
    }
    await db.sznx_ledger.insert_one(ledger_entry)
    if user:
        await db.users.update_one(
            {"id": user["id"]},
            {"$inc": {"sznx_balance": int(amount)}, "$set": {"last_bundle_at": now}},
        )
        return {"applied_to_user": user["id"], "amount": amount}
    # user doesn't exist yet → park the grant so magic-link consume applies it
    await db.pending_haberdashery_grants.update_one(
        {"email": email.lower().strip()},
        {"$inc": {"pending_szn": int(amount)}, "$setOnInsert": {"created_at": now}},
        upsert=True,
    )
    return {"parked_for_email": email, "amount": amount}


@magic_link_bureau.post("/shopify/webhook/order-paid")
async def shopify_order_paid(request: Request, db=Depends(get_db)):
    raw = await request.body()
    hmac_header = request.headers.get("x-shopify-hmac-sha256", "")
    if not _verify_shopify_hmac(raw, hmac_header):
        raise HTTPException(401, "Invalid Shopify HMAC")
    try:
        order = json.loads(raw or b"{}")
    except json.JSONDecodeError:
        raise HTTPException(400, "Invalid JSON body")

    email = (order.get("email") or order.get("customer", {}).get("email") or "").strip().lower()
    order_name = order.get("name") or order.get("order_number") or str(order.get("id") or "?")
    line_items = order.get("line_items") or []
    product_title = (line_items[0].get("title") if line_items else "Haberdashery Key") or "Haberdashery Key"
    if not email:
        raise HTTPException(400, "Order missing customer email")

    bundle_id = str(uuid.uuid4())
    token = _mint_magic_token(email, bundle_id)
    magic_url = f"{APP_PUBLIC_URL}/trial?magic={token}"

    # Grant SZN credit BEFORE sending email so the user sees balance on first load
    grant = await _grant_szn_credit(db, email, HABERDASHERY_BUNDLE_SZN, bundle_id)

    send = await _send_magic_email(email, magic_url, str(order_name), str(product_title))

    doc = {
        "id": bundle_id,
        "email": email,
        "order_name": str(order_name),
        "product_title": str(product_title),
        "magic_url": magic_url,
        "token_preview": token[:16] + "..." + token[-6:],
        "szn_bundle": HABERDASHERY_BUNDLE_SZN,
        "sent": bool(send.get("sent")),
        "email_reason": send.get("reason"),
        "email_id": send.get("email_id"),
        "grant": grant,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "consumed_at": None,
    }
    await db.magic_links.insert_one(doc)
    return {"ok": True, "bundle_id": bundle_id, "emailed": send.get("sent", False)}


@magic_link_bureau.get("/magic-links/recent")
async def recent_magic_links(
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    if (user.get("role") or "").lower() != "admin":
        raise HTTPException(403, "Admin only")
    cursor = db.magic_links.find({}, {"_id": 0}).sort("created_at", -1).limit(50)
    items = await cursor.to_list(length=50)
    return {
        "resend_configured": bool(RESEND_API_KEY and SENDER_EMAIL),
        "shopify_secret_configured": bool(SHOPIFY_WEBHOOK_SECRET),
        "links": items,
        "count": len(items),
    }


class ConsumePayload(BaseModel):
    token: str


@magic_link_bureau.post("/magic-links/consume")
async def consume_magic_link(payload: ConsumePayload, db=Depends(get_db)):
    """Exchanges a magic-link token for an access token. Creates the user if they
    don't exist yet (passwordless bootstrap) and applies any parked SZN grants."""
    try:
        data = jwt.decode(payload.token, _secret(), algorithms=["HS256"])
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "Magic link expired")
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid magic link")
    if data.get("type") != "magic_link":
        raise HTTPException(401, "Not a magic link token")

    email = (data.get("sub") or "").lower().strip()
    bundle_id = data.get("bundle_id")
    if not email:
        raise HTTPException(400, "Token missing subject")

    from server import create_access_token  # reuse monolith auth helper
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user:
        # Passwordless bootstrap — seed a user shell; they can set a password later via reset
        user_id = str(uuid.uuid4())
        user = {
            "id": user_id,
            "email": email,
            "password_hash": "",  # unusable — forces reset flow if they want password login
            "name": email.split("@")[0],
            "role": "citizen",
            "sznx_balance": 0,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "via": "haberdashery_magic_link",
        }
        await db.users.insert_one(user)

    # Apply any parked SZN bundles for this email
    parked = await db.pending_haberdashery_grants.find_one({"email": email}, {"_id": 0})
    if parked and parked.get("pending_szn"):
        await db.users.update_one(
            {"id": user["id"]},
            {"$inc": {"sznx_balance": int(parked["pending_szn"])}},
        )
        await db.pending_haberdashery_grants.delete_one({"email": email})

    await db.magic_links.update_one(
        {"id": bundle_id},
        {"$set": {"consumed_at": datetime.now(timezone.utc).isoformat()}},
    )

    token = create_access_token(user["id"], email)
    return {
        "ok": True,
        "access_token": token,
        "user": {"id": user["id"], "email": email, "name": user.get("name"), "role": user.get("role", "citizen")},
    }


__all__ = ["magic_link_bureau"]
