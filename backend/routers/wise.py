"""
Wise Bureau · Sovereign Treasury Rail
======================================
Service-account integration with Wise (api.transferwise.com).

Endpoints:
  GET  /api/wise/profiles            · list service-account profiles (admin)
  GET  /api/wise/balances            · live balance across all profiles (admin)
  GET  /api/wise/activities          · last 50 fiat events (admin)
  POST /api/wise/webhook             · public webhook receiver — Wise pings on transfer state change
  GET  /api/wise/treasury/summary    · aggregated USD-equivalent treasury figure (admin)

All admin endpoints require role=admin. Webhook is public but verifies the
HTTP-signature header when WISE_WEBHOOK_SECRET is set.

Storage:
  db.wise_events    · normalised event ledger (idempotent by event_id)
  db.wise_balances  · last seen balance per profile/currency
"""
from __future__ import annotations

import logging
import os
from datetime import datetime, timezone
from typing import Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request
from motor.motor_asyncio import AsyncIOMotorDatabase

from routers.common import get_current_user, get_db

log = logging.getLogger(__name__)
wise_bureau = APIRouter(prefix="/wise", tags=["wise"])


# ─────────────────────────────────────────────────────────────────
# helpers
# ─────────────────────────────────────────────────────────────────
def _cfg() -> tuple[str, str]:
    token = (os.environ.get("WISE_API_TOKEN") or "").strip()
    base = (os.environ.get("WISE_API_BASE") or "https://api.transferwise.com").rstrip("/")
    if not token:
        raise HTTPException(503, "Wise not configured · set WISE_API_TOKEN in backend env")
    return base, token


def _headers(token: str) -> dict:
    return {
        "Authorization": f"Bearer {token}",
        "Accept": "application/json",
        "User-Agent": "FlixxEngine/1.0",
    }


def _require_admin(user: dict) -> None:
    if (user.get("role") or "").lower() != "admin":
        raise HTTPException(403, "Admin only")


async def _wise_get(path: str, params: Optional[dict] = None) -> dict | list:
    base, token = _cfg()
    async with httpx.AsyncClient(timeout=12.0) as client:
        r = await client.get(f"{base}{path}", headers=_headers(token), params=params or {})
        if r.status_code == 401:
            raise HTTPException(401, "Wise token rejected. Rotate WISE_API_TOKEN.")
        r.raise_for_status()
        return r.json()


# ─────────────────────────────────────────────────────────────────
# Admin-only · live reads
# ─────────────────────────────────────────────────────────────────
@wise_bureau.get("/profiles")
async def wise_profiles(user: dict = Depends(get_current_user)):
    _require_admin(user)
    data = await _wise_get("/v2/profiles")
    return {
        "profiles": [
            {
                "id": p.get("id"),
                "type": p.get("type"),
                "name": (p.get("fullName") or p.get("businessName") or p.get("details", {}).get("name")),
            }
            for p in (data if isinstance(data, list) else [])
        ]
    }


@wise_bureau.get("/balances")
async def wise_balances(
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Live balance across every profile. Side-effect: caches each balance row
    into db.wise_balances so the public /wise/status endpoint can read a recent
    snapshot without hammering the upstream API."""
    _require_admin(user)
    profiles = await _wise_get("/v2/profiles")
    out: list[dict] = []
    total_usd = 0.0
    for p in profiles if isinstance(profiles, list) else []:
        pid = p.get("id")
        if not pid:
            continue
        try:
            bals = await _wise_get(f"/v4/profiles/{pid}/balances", {"types": "STANDARD"})
        except HTTPException:
            continue
        for b in bals if isinstance(bals, list) else []:
            amount = (b.get("amount") or {}).get("value") or 0
            currency = (b.get("amount") or {}).get("currency") or b.get("currency")
            row = {
                "profile_id": pid,
                "profile_type": p.get("type"),
                "currency": currency,
                "amount": amount,
                "name": b.get("name") or currency,
                "id": b.get("id"),
            }
            out.append(row)
            try:
                await db.wise_balances.update_one(
                    {"profile_id": pid, "currency": currency},
                    {"$set": {**row, "updated_at": datetime.now(timezone.utc).isoformat()}},
                    upsert=True,
                )
            except Exception as exc:
                log.warning("balance cache miss: %s", exc)
            if currency == "USD":
                total_usd += float(amount or 0)
    return {"balances": out, "total_usd": round(total_usd, 2), "count": len(out)}


@wise_bureau.get("/activities")
async def wise_activities(
    limit: int = 50,
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Recent activity stream across all profiles."""
    _require_admin(user)
    profiles = await _wise_get("/v2/profiles")
    items: list[dict] = []
    for p in profiles if isinstance(profiles, list) else []:
        pid = p.get("id")
        if not pid:
            continue
        try:
            data = await _wise_get(f"/v1/profiles/{pid}/activities", {"size": min(limit, 100)})
        except HTTPException:
            continue
        def _txt(v):
            # Wise sometimes returns plain strings, other times { text: "...", ... }
            if isinstance(v, dict):
                return v.get("text") or v.get("value") or None
            return v
        for a in (data.get("activities") if isinstance(data, dict) else data) or []:
            if not isinstance(a, dict):
                continue
            amt = a.get("primaryAmount") if isinstance(a.get("primaryAmount"), dict) else {}
            items.append({
                "id": a.get("id"),
                "profile_id": pid,
                "title": _txt(a.get("title")),
                "subtitle": _txt(a.get("subtitle")),
                "type": a.get("type"),
                "status": a.get("status"),
                "created_at": a.get("createdOn"),
                "amount": amt.get("value"),
                "currency": amt.get("currency"),
            })
    items.sort(key=lambda x: x.get("created_at") or "", reverse=True)
    return {"activities": items[:limit], "count": len(items[:limit])}


@wise_bureau.get("/treasury/summary")
async def treasury_summary(
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    """Aggregated treasury view — reads cached balances + last 7 days of events."""
    _require_admin(user)
    bals = await db.wise_balances.find({}, {"_id": 0}).to_list(length=100)
    total_usd = sum(float(b.get("amount") or 0) for b in bals if b.get("currency") == "USD")
    by_currency: dict[str, float] = {}
    for b in bals:
        c = b.get("currency") or "?"
        by_currency[c] = by_currency.get(c, 0) + float(b.get("amount") or 0)
    recent = await db.wise_events.find({}, {"_id": 0}).sort("created_at", -1).limit(10).to_list(length=10)
    return {
        "total_usd": round(total_usd, 2),
        "by_currency": {k: round(v, 2) for k, v in by_currency.items()},
        "recent_events": recent,
        "as_of": datetime.now(timezone.utc).isoformat(),
    }


# ─────────────────────────────────────────────────────────────────
# Public webhook receiver
# ─────────────────────────────────────────────────────────────────
@wise_bureau.post("/webhook")
async def wise_webhook(request: Request, db: AsyncIOMotorDatabase = Depends(get_db)):
    """Receives Wise webhook callbacks (balance updates, transfer state changes,
    etc.) and writes them idempotently to db.wise_events. Verifies HTTP signature
    when WISE_WEBHOOK_SECRET is configured."""
    body_bytes = await request.body()
    try:
        payload = await request.json()
    except Exception:
        raise HTTPException(400, "Invalid JSON body")

    # Signature check (Wise sends X-Signature-SHA256 derived from your webhook public key)
    secret = os.environ.get("WISE_WEBHOOK_SECRET") or ""
    if secret:
        import hashlib
        import hmac
        sig = request.headers.get("x-signature-sha256") or request.headers.get("X-Signature-SHA256") or ""
        expected = hmac.new(secret.encode(), body_bytes, hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected, sig):
            log.warning("Wise webhook signature mismatch")
            raise HTTPException(401, "Bad signature")

    event_id = payload.get("data", {}).get("resource", {}).get("id") or payload.get("event_id") or payload.get("id")
    event_type = payload.get("event_type") or payload.get("type")
    profile_id = payload.get("data", {}).get("resource", {}).get("profile_id") or payload.get("profile_id")
    amount = payload.get("data", {}).get("amount") or payload.get("amount")
    currency = payload.get("data", {}).get("currency") or payload.get("currency")
    state = payload.get("data", {}).get("current_state") or payload.get("state")

    doc = {
        "event_id": str(event_id) if event_id else f"wise:{datetime.now(timezone.utc).timestamp()}",
        "event_type": event_type,
        "profile_id": profile_id,
        "amount": amount,
        "currency": currency,
        "state": state,
        "raw": payload,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }

    # Idempotent — same event id is not double-recorded.
    # `inserted` flag drives downstream ledger mirroring so replays don't double-credit.
    inserted = False
    try:
        result = await db.wise_events.update_one(
            {"event_id": doc["event_id"]},
            {"$setOnInsert": doc},
            upsert=True,
        )
        inserted = result.upserted_id is not None
    except Exception as exc:
        log.error("wise webhook persist failed: %s", exc)
        raise HTTPException(500, "Persist failure")

    # Mirror credit to sznx_ledger ONLY on first ingest of this event_id.
    if inserted and state in ("INCOMING_PAYMENT_WAITING", "COMPLETED", "OUTGOING_PAYMENT_SENT") and amount and currency == "USD":
        try:
            await db.sznx_ledger.insert_one({
                "kind": "treasury.wise_inflow",
                "amount_usd": float(amount or 0),
                "source_event_id": doc["event_id"],
                "memo": f"Wise {state} · {currency}",
                "created_at": doc["created_at"],
            })
        except Exception as exc:
            log.warning("ledger mirror failed: %s", exc)

    return {"ok": True, "event_id": doc["event_id"]}


__all__ = ["wise_bureau"]
