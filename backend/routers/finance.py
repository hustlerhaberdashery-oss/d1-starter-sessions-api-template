"""
Finance Bureau · Base L2 Treasury Rails
=======================================
Jurisdictional: Base Mainnet (Chain ID 8453)
Function: Verify USDC Transfer logs → persist to `chain_verifications` → credit
vassal via the Anorak LEDGER_OF_KALDUN counter. FAHRENHEIT_451 is credited
client-side via a separate `/anorak/event` call (kept intentional — this
bureau only deals with chain truth, not gamification bookkeeping).

Routes (mounted at /api/base/* via api.include_router):
  GET  /base/chain/info   · public · rpc/contract/treasury metadata
  POST /base/verify-tx    · auth   · BaseScan receipt → Transfer log → record
  GET  /base/stats        · public · treasury totals + verification count

This is the most critical organ. If the monolith crashes, the ability to
verify payments must stay intact — hence the isolation.
"""
from __future__ import annotations

import os
import uuid
from datetime import datetime, timezone

import httpx
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from routers.common import get_current_user, get_db

router = APIRouter(prefix="/base", tags=["finance"])

# ---------- Chain configuration (env-driven, read at import) ----------
BASE_RPC_URL = os.environ.get("BASE_RPC_URL", "https://mainnet.base.org")
BASE_USDC = (
    os.environ.get("BASE_USDC_CONTRACT")
    or "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913"
).lower()
# Treasury address is owned by the monolith — single source of truth.
# We re-read at request time (via `_get_treasury()`) so env hot-swaps work.
TRANSFER_TOPIC = (
    "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef"
)


class VerifyTx(BaseModel):
    tx_hash: str


def _get_treasury() -> str:
    """Re-read at request time so an env var rotation does NOT require a
    backend restart — the Sovereign should be able to rotate keys on the fly."""
    return (os.environ.get("SZN_TREASURY_EVM") or "").lower()


async def _rpc_base(method: str, params: list):
    """Single-call JSON-RPC to the Base Mainnet endpoint.

    Gracefully no-ops with HTTP 503 if BASE_RPC_URL is not configured — keeps
    the rest of the app deployable even when on-chain features are disabled
    in a given environment. This is plain outbound HTTPS, not a chain library.
    """
    rpc_url = os.environ.get("BASE_RPC_URL") or BASE_RPC_URL
    if not rpc_url:
        raise HTTPException(503, "On-chain features disabled in this environment (no BASE_RPC_URL).")
    async with httpx.AsyncClient(timeout=15) as c:
        r = await c.post(
            rpc_url,
            json={"jsonrpc": "2.0", "id": 1, "method": method, "params": params},
        )
        r.raise_for_status()
        data = r.json()
        if "error" in data:
            raise HTTPException(502, f"Base RPC error: {data['error']}")
        return data.get("result")


@router.get("/chain/info")
async def base_info():
    """Public metadata — frontends use this to surface the treasury address and
    build the copy-to-clipboard UI in `UsdcBaseCheckoutModal`."""
    treasury = _get_treasury()
    return {
        "chain": "Base Mainnet",
        "chain_id": 8453,
        "rpc_url": BASE_RPC_URL,
        "token_name": "USD Coin",
        "token_symbol": "USDC",
        "decimals": 6,
        "contract": BASE_USDC,
        "treasury_evm": treasury or None,
        "explorer_token": f"https://basescan.org/token/{BASE_USDC}",
        "explorer_tx": "https://basescan.org/tx/",
        "verification_ready": bool(treasury),
        "reason": "Lower-fee L2 payment rail — gas typically under $0.01 vs ~$2-10 on Ethereum mainnet.",
    }


@router.post("/verify-tx")
async def base_verify(
    p: VerifyTx,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    """On-chain USDC → treasury proof. Dedupes on tx_hash. Behavior MUST be
    byte-identical to the monolith version (iter_6 test suite pins every shape).
    """
    # RPC safety net — see /sznx/verify-tx for rationale.
    if os.environ.get("RPC_VERIFY_ENABLED", "true").lower() == "false":
        return {
            "ok": False,
            "verified": False,
            "mock": True,
            "reason": "RPC_VERIFY_ENABLED=false · on-chain verification is currently disabled by environment flag. Manual verification only.",
            "tx_hash": p.tx_hash.strip(),
            "chain": "Base",
        }
    treasury = _get_treasury()
    if not treasury:
        raise HTTPException(503, "Treasury address not configured")

    tx = p.tx_hash.strip()
    if not (tx.startswith("0x") and len(tx) == 66):
        raise HTTPException(400, "Invalid tx hash format")

    existing = await db.chain_verifications.find_one({"tx_hash": tx}, {"_id": 0})
    if existing:
        raise HTTPException(409, "Transaction already verified")

    receipt = await _rpc_base("eth_getTransactionReceipt", [tx])
    if not receipt:
        raise HTTPException(404, "Tx not found on Base yet — wait for confirmation")
    if receipt.get("status") != "0x1":
        raise HTTPException(400, "Transaction failed on-chain")

    logs = receipt.get("logs", [])
    transfer = None
    for lg in logs:
        if (
            lg.get("address", "").lower() == BASE_USDC
            and len(lg.get("topics", [])) == 3
            and lg["topics"][0].lower() == TRANSFER_TOPIC
        ):
            to_addr = "0x" + lg["topics"][2][-40:].lower()
            if to_addr == treasury:
                from_addr = "0x" + lg["topics"][1][-40:].lower()
                amount_raw = int(lg.get("data", "0x0"), 16)
                transfer = {
                    "from": from_addr,
                    "to": to_addr,
                    "amount_raw": amount_raw,
                }
                break
    if not transfer:
        raise HTTPException(400, "No USDC→treasury transfer found on this Base tx")

    amount_usdc = transfer["amount_raw"] / (10 ** 6)
    record = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "tx_hash": tx,
        "from": transfer["from"],
        "to": transfer["to"],
        "amount_raw": str(transfer["amount_raw"]),
        "amount_usdc": amount_usdc,
        "chain": "Base Mainnet",
        "token": "USDC",
        "block_number": int(receipt.get("blockNumber", "0x0"), 16),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    await db.chain_verifications.insert_one(record)
    return {
        "verified": True,
        "chain": "Base Mainnet",
        "token": "USDC",
        "tx_hash": tx,
        "from": transfer["from"],
        "to": transfer["to"],
        "amount": amount_usdc,
        "block_number": record["block_number"],
    }


@router.get("/stats")
async def treasury_stats(db=Depends(get_db)):
    """Public Ledger · aggregated treasury inflows straight from the
    `chain_verifications` collection. Powers the Glass House protocol without
    leaking the full verification list (use /api/constitution/stats for the
    anonymized 5-row feed)."""
    agg = await db.chain_verifications.aggregate(
        [
            {
                "$group": {
                    "_id": None,
                    "total_usd": {"$sum": "$amount_usdc"},
                    "tx_count": {"$sum": 1},
                }
            }
        ]
    ).to_list(length=1)
    row = agg[0] if agg else {"total_usd": 0.0, "tx_count": 0}
    total = float(row.get("total_usd") or 0.0)

    # Law status mirrors the monolith threshold logic
    if total >= 10001:
        law_status = "LAW_II_ACTIVE"
    elif total >= 500:
        law_status = "LAW_I_ACTIVE"
    else:
        law_status = "DORMANT"

    solvent = total > 0

    return {
        "treasury_usd": round(total, 2),
        "tx_count": int(row.get("tx_count") or 0),
        "status": "SOLVENT" if solvent else "AWAITING_INFLOW",
        "lawStatus": law_status,
        "chain": "Base Mainnet",
        "token": "USDC",
    }
