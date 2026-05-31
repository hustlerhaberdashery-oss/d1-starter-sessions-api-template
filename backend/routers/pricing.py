"""
Pricing Bureau · Sovereign API Rate Card
=========================================
Public, machine-readable rate card for every metered surface in the
Hustler Haberdashery / FLIXX ENGINE platform.

Industry-aligned pricing (per-1k-call style, comparable to OpenAI / Anthropic
TTS / image-gen rate cards), denominated in USD with optional SZNX discount.

GET /api/pricing                         — full catalog
GET /api/pricing/{plan_id}               — single plan lookup
GET /api/pricing/quote?plan=...&units=N  — quote N units of a plan

There is NO secret here — this endpoint is intentionally public so
developers, investors, and partners can read the rate card without
authentication. Metering / billing enforcement happens elsewhere (in the
council, kindle, and oracle bureaus when keys are presented).
"""
from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, HTTPException, Query

pricing_bureau = APIRouter(prefix="/pricing", tags=["pricing"])


# Currency-of-record is USD. SZNX discount applies if caller pays in SZNX.
# Rates are aligned to industry benchmarks (OpenAI, Anthropic, ElevenLabs)
# for comparable workloads, then anchored to a Sovereign 20% SZNX discount.
PLANS = [
    {
        "id": "cerebro-council-chat",
        "category": "Cerebro Council",
        "name": "Council Chat · Standard",
        "summary": "Per-message chat with any of the 18 Cerebro Council entities.",
        "unit": "1k messages",
        "usd_per_unit": 12.00,
        "sznx_per_unit": 96,        # at SZNX = $0.10 (Cronos pool ref) · 20% discount on $12
        "free_tier": "10 messages / IP / day",
        "rate_limit": "60 / min · 1,500 / day per key",
        "anchors": [
            "Comparable: OpenAI gpt-5.2 = $5 / 1M input + $15 / 1M output tokens",
            "Our flat unit ≈ 250 tokens average per Council reply",
        ],
    },
    {
        "id": "cerebro-council-scan",
        "category": "Cerebro Council",
        "name": "Council Scan · Vision",
        "summary": "Vision scan + commentary by Council entity. Per image.",
        "unit": "1k scans",
        "usd_per_unit": 30.00,
        "sznx_per_unit": 240,
        "free_tier": "3 scans / IP / day",
        "rate_limit": "20 / min · 200 / day per key",
        "anchors": [
            "Comparable: Anthropic Claude vision ≈ $0.024 / image",
            "Comparable: OpenAI Vision = $0.0085-0.025 / image",
        ],
    },
    {
        "id": "cerebro-council-dispatch",
        "category": "Cerebro Council",
        "name": "Council Dispatch · TTS Broadcast",
        "summary": "ElevenLabs-synthesized broadcast audio dispatch from any Council voice.",
        "unit": "1k chars synthesized",
        "usd_per_unit": 0.30,
        "sznx_per_unit": 2.4,
        "free_tier": "500 chars / IP / day",
        "rate_limit": "12 / hr per key",
        "anchors": [
            "ElevenLabs retail = $0.30 / 1k chars (Pro tier)",
            "Sovereign passes the upstream rate at break-even",
        ],
    },
    {
        "id": "kindle-narrate",
        "category": "Kindle",
        "name": "Banned Book Narration",
        "summary": "Public Kindle narrator excerpt synthesis. Same engine, kept cheap.",
        "unit": "1k chars synthesized",
        "usd_per_unit": 0.30,
        "sznx_per_unit": 2.4,
        "free_tier": "600 chars / IP / hr",
        "rate_limit": "12 / hr per IP",
        "anchors": ["Mirrors Cerebro Dispatch · same ElevenLabs upstream"],
    },
    {
        "id": "vault-stream",
        "category": "Jellyfin Vault",
        "name": "Sovereign Vault Streaming",
        "summary": "Pass-through HLS / progressive streaming of the founder's Jellyfin library through `/api/jellyfin/proxy/*`.",
        "unit": "1 GB egress",
        "usd_per_unit": 0.04,
        "sznx_per_unit": 0.32,
        "free_tier": "5 GB / IP / day",
        "rate_limit": "20 concurrent connections per key",
        "anchors": [
            "AWS CloudFront retail egress = $0.085-0.12 / GB",
            "Cloudflare Stream retail = $1 / 1k min delivered",
            "Sovereign tunnel passes egress at < CloudFront cost",
        ],
    },
    {
        "id": "sznx-router",
        "category": "DEX",
        "name": "SZNRouter Quote / Swap",
        "summary": "Read-only `getAmountsOut` quotes through the SZN AMM router on Cronos.",
        "unit": "1k quote calls",
        "usd_per_unit": 0.00,
        "sznx_per_unit": 0,
        "free_tier": "Unlimited public reads",
        "rate_limit": "120 / min per IP",
        "anchors": [
            "On-chain reads are free; gas only on writes",
            "Settlement = standard Cronos chain gas (paid by caller, not Sovereign)",
        ],
    },
]


def _by_id(pid: str) -> Optional[dict]:
    for p in PLANS:
        if p["id"] == pid:
            return p
    return None


@pricing_bureau.get("")
async def list_pricing():
    """Full Sovereign rate card."""
    return {
        "currency": "USD",
        "alt_currency": "SZNX",
        "sznx_reference_price_usd": 0.10,
        "sznx_discount_pct": 20,
        "plans": PLANS,
        "count": len(PLANS),
        "notes": [
            "Founder + Sovereign-tier admin keys are ALWAYS unmetered. This card applies to external partners + public API consumers only.",
            "Rates are industry-aligned (OpenAI / Anthropic / ElevenLabs / CloudFront).",
            "Free tier is per anonymous IP. Higher tiers require an API key.",
            "Settle in USD via Stripe (when wired) or SZNX on Cronos for the 20% discount.",
        ],
    }


@pricing_bureau.get("/quote")
async def quote(
    plan: str = Query(..., description="plan id"),
    units: float = Query(1.0, ge=0.0001, le=1_000_000),
):
    p = _by_id(plan)
    if not p:
        raise HTTPException(404, f"Unknown plan '{plan}'")
    usd = round(p["usd_per_unit"] * units, 4)
    sznx = round(p["sznx_per_unit"] * units, 4)
    return {
        "plan": plan,
        "units": units,
        "unit": p["unit"],
        "usd_total": usd,
        "sznx_total": sznx,
        "sznx_savings_usd": round(usd * 0.20, 4) if usd > 0 else 0,
    }


@pricing_bureau.get("/{plan_id}")
async def get_plan(plan_id: str):
    plan = _by_id(plan_id)
    if not plan:
        raise HTTPException(404, f"Unknown plan '{plan_id}'")
    return plan


__all__ = ["pricing_bureau"]
