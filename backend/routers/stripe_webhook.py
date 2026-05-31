"""
Stripe Webhook Bureau
=====================
Receives Stripe webhook events for the two founder-owned Payment Links:

   TIER 1 · Sovereign Citizen → https://buy.stripe.com/00w8wQ4B94as3JM8H5aVa09
   TIER 2 · Sovereign Patron  → https://buy.stripe.com/3cIaEY3x5fTa5RU4qPaVa0a

When a `checkout.session.completed` event arrives:
  1. Persist the transaction in MongoDB collection `payment_transactions`.
  2. Tag the customer email in `respect_subscribers` with their tier + yield
     multiplier (1.0× for Tier 1, 1.5× for Tier 2).
  3. Credit a one-time SZNX welcome stack in `sznx_ledger`.

Tier inference logic — Stripe Payment Links don't easily let us inject
metadata for the SDK to pick up, so we infer tier from the line item's
`unit_amount` thresholds (which the founder controls in his Stripe
dashboard). Default is Tier 1 if amount is below the Tier 2 floor.

GET  /api/stripe/health                    — health probe
POST /api/webhook/stripe                   — Stripe webhook receiver
GET  /api/stripe/subscriber/{email}        — lookup tier + multiplier
"""
from __future__ import annotations

import os
import time
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel

stripe_bureau = APIRouter(tags=["stripe"])

# Tier 2 floor in CENTS · anything ≥ this amount is treated as Tier 2 / Patron.
# Founder owns the price points in his Stripe dashboard. Adjust if pricing changes.
TIER_2_FLOOR_CENTS = int(os.environ.get("RESPECT_TIER2_FLOOR_CENTS", "2000"))


class TierInfo(BaseModel):
    tier: str
    multiplier: float
    welcome_sznx: int


def _classify(amount_cents: int) -> TierInfo:
    if amount_cents >= TIER_2_FLOOR_CENTS:
        return TierInfo(tier="tier_2", multiplier=1.5, welcome_sznx=200)
    return TierInfo(tier="tier_1", multiplier=1.0, welcome_sznx=50)


@stripe_bureau.get("/stripe/health")
async def stripe_health():
    has_key = bool((os.environ.get("STRIPE_API_KEY") or "").strip())
    has_secret = bool((os.environ.get("STRIPE_WEBHOOK_SECRET") or "").strip())
    return {
        "ok": True,
        "stripe_api_key_present": has_key,
        "webhook_secret_present": has_secret,
        "tier_2_floor_cents": TIER_2_FLOOR_CENTS,
        "endpoint": "/api/webhook/stripe",
    }


@stripe_bureau.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    """
    Stripe webhook receiver. Configure in your Stripe Dashboard:
       URL: {your-host}/api/webhook/stripe
       Events: checkout.session.completed,
               customer.subscription.created,
               customer.subscription.updated,
               customer.subscription.deleted
    """
    api_key = (os.environ.get("STRIPE_API_KEY") or "").strip()
    if not api_key:
        raise HTTPException(503, "STRIPE_API_KEY not configured")

    body = await request.body()
    signature = request.headers.get("stripe-signature") or request.headers.get("Stripe-Signature")

    # Lazy import — keeps cold start fast
    try:
        from emergentintegrations.payments.stripe.checkout import StripeCheckout
    except Exception as exc:
        raise HTTPException(503, f"emergentintegrations stripe module unavailable: {exc}")

    host_url = str(request.base_url).rstrip("/")
    webhook_url = f"{host_url}/api/webhook/stripe"
    stripe = StripeCheckout(api_key=api_key, webhook_url=webhook_url)

    try:
        evt = await stripe.handle_webhook(body, signature)
    except Exception as exc:
        # Signature verification failures land here. We return 400 so Stripe
        # retries until the secret is configured correctly.
        raise HTTPException(400, f"Stripe webhook handling failed: {str(exc)[:240]}")

    # Lazy DB import — keep router decoupled from server.py module graph
    from server import db  # type: ignore

    event_type = getattr(evt, "event_type", None)
    event_id = getattr(evt, "event_id", None)
    session_id = getattr(evt, "session_id", None)
    payment_status = getattr(evt, "payment_status", None)
    metadata = getattr(evt, "metadata", {}) or {}

    now = datetime.now(timezone.utc).isoformat()

    # Idempotency: drop duplicate event_ids
    if event_id:
        seen = await db.payment_transactions.find_one({"event_id": event_id}, {"_id": 0})
        if seen:
            return {"ok": True, "duplicate": True, "event_id": event_id}

    # Pull the canonical session details for amount + email
    amount_total = 0
    currency = "usd"
    customer_email: Optional[str] = None
    if session_id:
        try:
            status = await stripe.get_checkout_status(session_id)
            amount_total = int(getattr(status, "amount_total", 0) or 0)
            currency = (getattr(status, "currency", "usd") or "usd").lower()
            # Some response models surface email under metadata
            md = getattr(status, "metadata", {}) or {}
            customer_email = md.get("customer_email") or md.get("email") or metadata.get("email")
        except Exception:
            pass

    # Persist transaction snapshot
    await db.payment_transactions.insert_one({
        "event_id": event_id,
        "event_type": event_type,
        "session_id": session_id,
        "payment_status": payment_status,
        "amount_cents": amount_total,
        "currency": currency,
        "customer_email": customer_email,
        "metadata": metadata,
        "received_at": now,
        "ts": int(time.time()),
    })

    # Only on successful checkout completion do we elevate tier + credit SZNX.
    paid = (event_type == "checkout.session.completed") and (payment_status == "paid")
    upgraded_tier: Optional[TierInfo] = None
    if paid and customer_email:
        tier = _classify(amount_total)
        upgraded_tier = tier
        await db.respect_subscribers.update_one(
            {"customer_email": customer_email.lower().strip()},
            {
                "$set": {
                    "customer_email": customer_email.lower().strip(),
                    "tier": tier.tier,
                    "multiplier": tier.multiplier,
                    "last_session_id": session_id,
                    "last_event_id": event_id,
                    "updated_at": now,
                },
                "$setOnInsert": {"created_at": now, "welcome_credited": False},
            },
            upsert=True,
        )
        sub = await db.respect_subscribers.find_one(
            {"customer_email": customer_email.lower().strip()}, {"_id": 0}
        )
        if sub and not sub.get("welcome_credited"):
            # One-time SZNX welcome stack — uses the existing sznx_ledger
            # collection so the multiplier picks up wherever it's read.
            await db.sznx_ledger.insert_one({
                "actor_key": f"stripe:{customer_email.lower().strip()}",
                "credited": tier.welcome_sznx,
                "sovereign_multiplier": tier.multiplier,
                "source": "stripe_respect_welcome",
                "event_id": event_id,
                "ts": int(time.time()),
                "created_at": now,
            })
            await db.respect_subscribers.update_one(
                {"customer_email": customer_email.lower().strip()},
                {"$set": {"welcome_credited": True, "welcome_credited_at": now}},
            )

    # Subscription cancel/downgrade events — revert the tag to free
    if event_type == "customer.subscription.deleted" and customer_email:
        await db.respect_subscribers.update_one(
            {"customer_email": customer_email.lower().strip()},
            {"$set": {"tier": "free", "multiplier": 1.0, "updated_at": now}},
        )

    return {
        "ok": True,
        "event_type": event_type,
        "event_id": event_id,
        "session_id": session_id,
        "paid": paid,
        "upgraded": upgraded_tier.dict() if upgraded_tier else None,
    }


@stripe_bureau.get("/stripe/subscriber/{email}")
async def stripe_subscriber(email: str):
    """Public lookup · returns the tier + multiplier currently on file."""
    from server import db  # type: ignore
    doc = await db.respect_subscribers.find_one(
        {"customer_email": email.lower().strip()}, {"_id": 0}
    )
    if not doc:
        return {"customer_email": email.lower().strip(), "tier": "free", "multiplier": 1.0, "found": False}
    return {**doc, "found": True}


__all__ = ["stripe_bureau"]
