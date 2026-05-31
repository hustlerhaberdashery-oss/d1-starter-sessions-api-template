#!/usr/bin/env python3
"""
SATOSHI SENTINEL — EC2 DEPLOYMENT
BRC-20 $SZN Bitcoin L1 Monitor
SSP SCEPTER PHOENIX GLOBAL · U.C.C. 1-308

Run: python3 brc20_sentinel.py
Deploy on EC2: i-08122bd4ba8e53373 (44.203.236.204)

Requires:
  pip3 install requests
  export UNISAT_API_KEY="your_key_from_developer.unisat.io"
  export ESTATE_WALLET="bc1p..."
"""

import os
import time
import json
import logging
import requests
from datetime import datetime

# ── Configuration ─────────────────────────────────────────────────────────────
UNISAT_API_BASE = "https://open-api.unisat.io"
TICKER          = "sznx"
TICKER_UPPER    = "SZNX"
GATE_MIN        = 100          # BRC-20 balance required to pass Ogre's Gate
POLL_INTERVAL   = 30           # seconds between scans
GHOST_NODE      = "https://oracle.thehustlerhaberdashery.com"

API_KEY      = os.environ.get("UNISAT_API_KEY", "")
ESTATE_WALLET = os.environ.get("ESTATE_WALLET", "")

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  %(levelname)s  %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S"
)
log = logging.getLogger("SATOSHI_SENTINEL")

HEADERS = {
    "Authorization": f"Bearer {API_KEY}",
    "Content-Type":  "application/json",
}

# ── UniSat API helpers ────────────────────────────────────────────────────────
def unisat_get(path, timeout=10):
    url = f"{UNISAT_API_BASE}{path}"
    resp = requests.get(url, headers=HEADERS, timeout=timeout)
    resp.raise_for_status()
    data = resp.json()
    if data.get("code") != 0:
        raise ValueError(f"UniSat error {data.get('code')}: {data.get('msg')}")
    return data["data"]


def get_balance(address):
    """Return (overall, transferable, available) BRC-20 balance for address."""
    data = unisat_get(f"/v1/indexer/address/{address}/brc20/{TICKER}/info")
    return (
        float(data.get("overallBalance",      "0")),
        float(data.get("transferableBalance", "0")),
        float(data.get("availableBalance",    "0")),
    )


def get_recent_inbound(wallet, limit=20):
    """Return list of recent inbound BRC-20 transfers to estate wallet."""
    data = unisat_get(
        f"/v1/indexer/address/{wallet}/brc20/{TICKER}/history"
        f"?type=receive&start=0&limit={limit}"
    )
    return data.get("detail", [])


def get_token_info():
    """Return global $SZN token stats."""
    return unisat_get(f"/v1/indexer/brc20/{TICKER}/info")


# ── Gate check ────────────────────────────────────────────────────────────────
def check_gate(address):
    """
    Returns True if address holds >= GATE_MIN $SZN.
    Used by the Oracle Node /brc20/gate endpoint.
    """
    try:
        overall, _, _ = get_balance(address)
        access = overall >= GATE_MIN
        log.info(f"GATE CHECK | {address[:12]}... | Balance: {overall} {TICKER_UPPER} | Access: {access}")
        return access, overall
    except Exception as e:
        log.error(f"GATE CHECK FAILED | {address} | {e}")
        return False, 0.0


# ── Invoice verification ──────────────────────────────────────────────────────
def verify_payment(sender_address, amount_szn, invoice_id=None):
    """
    👁 SENTINEL: Scan estate wallet for incoming transfer
    from sender_address for amount_szn $SZN.
    Returns the matching transfer record or None.
    """
    if not ESTATE_WALLET:
        log.error("ESTATE_WALLET not configured.")
        return None

    log.info(f"👁 SCANNING | Invoice {invoice_id} | Expect {amount_szn} {TICKER_UPPER} from {sender_address[:12]}...")

    try:
        transfers = get_recent_inbound(ESTATE_WALLET, limit=50)
        target = float(amount_szn)
        sender = sender_address.lower()

        for tx in transfers:
            amt  = float(tx.get("amount") or tx.get("data", {}).get("amt", "0"))
            frm  = (tx.get("from") or tx.get("address") or "").lower()

            if frm == sender and abs(amt - target) < 0.0001:
                log.info(f"✅ VERIFIED | {amt} {TICKER_UPPER} from {frm[:12]}... | txid: {tx.get('txid','?')[:12]}...")
                return {
                    "verified":   True,
                    "invoice_id": invoice_id,
                    "amount":     str(amt),
                    "sender":     sender_address,
                    "txid":       tx.get("txid") or tx.get("inscriptionId"),
                    "verified_at": datetime.utcnow().isoformat() + "Z",
                }

        log.warning(f"⏳ NOT FOUND | {amount_szn} {TICKER_UPPER} from {sender_address[:12]}... | Scanned: {len(transfers)}")
        return None

    except Exception as e:
        log.error(f"VERIFY FAILED | {e}")
        return None


# ── Estate summary ────────────────────────────────────────────────────────────
def estate_summary():
    if not ESTATE_WALLET:
        log.error("ESTATE_WALLET not set.")
        return

    overall, transferable, available = get_balance(ESTATE_WALLET)
    recent = get_recent_inbound(ESTATE_WALLET, limit=5)

    log.info("═" * 52)
    log.info(f"  ESTATE WALLET : {ESTATE_WALLET[:20]}...")
    log.info(f"  OVERALL       : {overall} {TICKER_UPPER}")
    log.info(f"  TRANSFERABLE  : {transferable} {TICKER_UPPER}")
    log.info(f"  AVAILABLE     : {available} {TICKER_UPPER}")
    log.info(f"  RECENT IN     : {len(recent)} transfers")
    for tx in recent[:3]:
        amt = tx.get("amount") or tx.get("data", {}).get("amt", "?")
        frm = (tx.get("from") or "?")[:20]
        log.info(f"    ▶ {amt} {TICKER_UPPER} from {frm}")
    log.info("═" * 52)


# ── Continuous watch loop ─────────────────────────────────────────────────────
def watch_loop():
    """
    Polls estate wallet every POLL_INTERVAL seconds.
    Logs new inbound transfers. In production, notifies Ghost Node.
    """
    log.info("⚡ SATOSHI SENTINEL ONLINE")
    log.info(f"   Ticker  : ${TICKER_UPPER}")
    log.info(f"   Wallet  : {ESTATE_WALLET[:20] if ESTATE_WALLET else 'NOT SET'}...")
    log.info(f"   Interval: {POLL_INTERVAL}s")
    log.info("   Watching Bitcoin L1 for inscriptions...")

    seen_txids = set()

    while True:
        try:
            if not ESTATE_WALLET:
                log.warning("ESTATE_WALLET not set — set env var and restart.")
                time.sleep(60)
                continue

            transfers = get_recent_inbound(ESTATE_WALLET, limit=10)
            for tx in transfers:
                txid = tx.get("txid") or tx.get("inscriptionId")
                if txid and txid not in seen_txids:
                    seen_txids.add(txid)
                    amt = tx.get("amount") or tx.get("data", {}).get("amt", "?")
                    frm = tx.get("from") or "unknown"
                    log.info(f"🔔 NEW TRANSFER | {amt} {TICKER_UPPER} from {frm[:20]} | {txid[:16]}...")

                    # Notify Ghost Node (optional webhook)
                    try:
                        requests.post(
                            f"{GHOST_NODE}/brc20/transfer-notify",
                            json={"txid": txid, "from": frm, "amount": str(amt)},
                            timeout=5,
                        )
                    except Exception:
                        pass

        except Exception as e:
            log.error(f"WATCH ERROR | {e}")

        time.sleep(POLL_INTERVAL)


# ── Token info check ──────────────────────────────────────────────────────────
def print_token_info():
    try:
        info = get_token_info()
        log.info(f"  ${TICKER_UPPER} MAX SUPPLY : {info.get('max')}")
        log.info(f"  ${TICKER_UPPER} MINTED     : {info.get('minted')}")
        log.info(f"  ${TICKER_UPPER} HOLDERS    : {info.get('holdersCount')}")
        log.info(f"  ${TICKER_UPPER} DEPLOY TX  : {str(info.get('txid',''))[:20]}...")
    except Exception as e:
        log.warning(f"Token info unavailable (ticker may not be deployed yet): {e}")


# ── Entry point ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    if not API_KEY:
        log.error("UNISAT_API_KEY not set. Export it and restart.")
        log.error("  export UNISAT_API_KEY='your_key_from_developer.unisat.io'")
        exit(1)

    log.info("══════════════════════════════════════════════════════")
    log.info("  SATOSHI SENTINEL · SSP SCEPTER PHOENIX GLOBAL")
    log.info("  BRC-20 $SZN BITCOIN L1 MONITOR")
    log.info("══════════════════════════════════════════════════════")

    print_token_info()

    if ESTATE_WALLET:
        estate_summary()

    watch_loop()
