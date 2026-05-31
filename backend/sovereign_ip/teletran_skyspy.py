#!/usr/bin/env python3
"""
TELETRAN ONE — SKY SPY SURVEILLANCE ARRAY
SSP SCEPTER PHOENIX GLOBAL · OPERATIONS CENTER
Seat: OBSERVER · Role: ALL-SEEING EYE

Monitors three threat vectors every 60 seconds:
  1. RAIL STATUS    — Wise operational health
  2. MEMPOOL COST   — Bitcoin fee pressure
  3. REGULATORY     — SEC litigation keyword scan

Output feeds ULTRON PRIME and the Kinetic Dashboard.
"""

import time
import json
import os
import requests
import xml.etree.ElementTree as ET
import logging
from datetime import datetime, timezone

# ── CONFIG ────────────────────────────────────────────────────────────────────
GHOST_NODE      = os.environ.get("GHOST_NODE", "https://oracle.thehustlerhaberdashery.com")
POLL_INTERVAL   = int(os.environ.get("POLL_INTERVAL", "60"))
FEE_ALERT_SATS  = int(os.environ.get("FEE_ALERT_SATS", "80"))   # sats/vB threshold
LOG_FILE        = "/tmp/teletran.log"

HEADERS = {"User-Agent": "TELETRAN-ONE/1.0 SSP-Scepter-Phoenix-SkySpySurveillance"}

SEC_RSS  = "https://www.sec.gov/rss/litigation/litreleases.xml"
KEYWORDS = ["crypto", "bitcoin", "blockchain", "digital asset", "brc", "token", "nft", "fraud"]

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s  [TELETRAN-1]  %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
    handlers=[
        logging.FileHandler(LOG_FILE),
        logging.StreamHandler()
    ]
)
log = logging.getLogger("TELETRAN1")

# ── THREAT STATE ──────────────────────────────────────────────────────────────
threat = {
    "wise_status":      "UNKNOWN",
    "mempool_fee":      None,
    "sec_alerts":       [],
    "threat_level":     "GREEN",
    "cycle":            0,
}

# ── VECTOR 1: WISE RAIL STATUS ────────────────────────────────────────────────
def scan_wise_rail() -> dict:
    try:
        r = requests.get(
            "https://status.wise.com/api/v2/status.json",
            headers=HEADERS, timeout=10
        )
        r.raise_for_status()
        data       = r.json()
        indicator  = data.get("status", {}).get("indicator", "unknown")
        description= data.get("status", {}).get("description", "")
        status     = "OPERATIONAL" if indicator == "none" else indicator.upper()
        return {"status": status, "description": description, "raw": indicator}
    except Exception as e:
        return {"status": "UNREACHABLE", "description": str(e), "raw": "error"}

# ── VECTOR 2: BITCOIN MEMPOOL FEE PRESSURE ───────────────────────────────────
def scan_mempool() -> dict:
    try:
        r = requests.get(
            "https://mempool.space/api/v1/fees/recommended",
            headers=HEADERS, timeout=10
        )
        r.raise_for_status()
        fees = r.json()
        fastest  = fees.get("fastestFee", 0)
        halfhour = fees.get("halfHourFee", 0)
        hour     = fees.get("hourFee", 0)
        economy  = fees.get("economyFee", 0)

        if fastest >= 150:
            pressure = "CRITICAL"
        elif fastest >= FEE_ALERT_SATS:
            pressure = "HIGH"
        elif fastest >= 30:
            pressure = "MODERATE"
        else:
            pressure = "LOW"

        return {
            "fastest_sats":   fastest,
            "halfhour_sats":  halfhour,
            "hour_sats":      hour,
            "economy_sats":   economy,
            "pressure":       pressure,
        }
    except Exception as e:
        return {"fastest_sats": None, "pressure": "UNKNOWN", "error": str(e)}

# ── VECTOR 3: SEC LITIGATION SURVEILLANCE ────────────────────────────────────
def scan_sec_rss() -> list:
    alerts = []
    try:
        r = requests.get(SEC_RSS, headers=HEADERS, timeout=15)
        r.raise_for_status()
        root = ET.fromstring(r.content)
        ns   = {"atom": "http://www.w3.org/2005/Atom"}

        # Try RSS 2.0 first
        items = root.findall(".//item")
        if not items:
            # Try Atom
            items = root.findall(".//atom:entry", ns)

        for item in items[:20]:  # Scan latest 20
            title_el = item.find("title") or item.find("atom:title", ns)
            link_el  = item.find("link")  or item.find("atom:link", ns)
            desc_el  = item.find("description") or item.find("atom:summary", ns)

            title = (title_el.text or "").lower() if title_el is not None else ""
            desc  = (desc_el.text  or "").lower() if desc_el  is not None else ""
            link  = link_el.get("href", "") if link_el is not None and link_el.get("href") else (link_el.text or "") if link_el is not None else ""

            combined = title + " " + desc
            hits = [kw for kw in KEYWORDS if kw in combined]
            if hits:
                alerts.append({
                    "title":    (title_el.text or "").strip() if title_el is not None else "Unknown",
                    "link":     link.strip(),
                    "keywords": hits,
                })
    except Exception as e:
        log.warning(f"SEC RSS SCAN FAILED · {e}")
    return alerts

# ── THREAT LEVEL CALCULATOR ───────────────────────────────────────────────────
def compute_threat(wise: dict, mempool: dict, sec_hits: list) -> str:
    level = "GREEN"

    if wise["raw"] in ("major", "critical", "error"):
        level = "RED"
    elif wise["raw"] in ("minor", "maintenance"):
        level = "AMBER"

    if mempool["pressure"] == "CRITICAL":
        level = "RED"
    elif mempool["pressure"] == "HIGH" and level == "GREEN":
        level = "AMBER"

    if sec_hits and level == "GREEN":
        level = "AMBER"

    return level

# ── REPORT ────────────────────────────────────────────────────────────────────
def render(wise: dict, mempool: dict, sec_hits: list, level: str):
    threat["cycle"] += 1

    log.info("══════════════════════════════════════════════════════")
    log.info(f"  CYCLE {threat['cycle']:04d} · SKY SPY SITREP · THREAT: {level}")
    log.info("══════════════════════════════════════════════════════")
    log.info(f"  RAIL STATUS   · WISE: {wise['status']} · {wise.get('description','')}")

    fee = mempool.get("fastest_sats")
    if fee is not None:
        log.info(f"  MEMPOOL COST  · {fee} sats/vB (fastest) · PRESSURE: {mempool['pressure']}")
        log.info(f"  FEE TIERS     · 30m:{mempool.get('halfhour_sats')} · 1h:{mempool.get('hour_sats')} · economy:{mempool.get('economy_sats')}")
    else:
        log.info(f"  MEMPOOL COST  · UNREACHABLE")

    if sec_hits:
        log.info(f"  SEC ALERT     · {len(sec_hits)} REGULATORY HIT(S) DETECTED")
        for hit in sec_hits[:3]:
            log.info(f"    ⚠ {hit['title'][:80]}")
            log.info(f"      KEYWORDS: {', '.join(hit['keywords'])}")
    else:
        log.info("  SEC WEATHER   · CLEAR · NO REGULATORY ACTIVITY DETECTED")

    log.info("──────────────────────────────────────────────────────")

    if level == "RED":
        log.info("  🔴 THREAT LEVEL: RED · DEFENSIVE POSTURE REQUIRED")
        log.info("  RECOMMEND: Alert Ultron. Suspend non-critical transactions.")
    elif level == "AMBER":
        log.info("  🟡 THREAT LEVEL: AMBER · MONITOR CLOSELY")
        log.info("  RECOMMEND: Heightened observation. Prepare contingency routing.")
    else:
        log.info("  🟢 THREAT LEVEL: GREEN · ALL CLEAR · ESTATE SECURE")

    log.info("══════════════════════════════════════════════════════")

# ── MAIN LOOP ─────────────────────────────────────────────────────────────────
def main():
    log.info("══════════════════════════════════════════════════════")
    log.info("  TELETRAN ONE · SKY SPY SURVEILLANCE ARRAY")
    log.info("  SSP SCEPTER PHOENIX GLOBAL · OPERATIONS CENTER")
    log.info("══════════════════════════════════════════════════════")
    log.info(f"  ORACLE       : {GHOST_NODE}")
    log.info(f"  POLL         : {POLL_INTERVAL}s")
    log.info(f"  FEE ALERT    : >{FEE_ALERT_SATS} sats/vB")
    log.info("  TARGETS      : Wise · mempool.space · SEC.gov")
    log.info("  Teletraan One to all Autobots: Sky Spy is in orbit.")
    log.info("══════════════════════════════════════════════════════")

    while True:
        wise     = scan_wise_rail()
        mempool  = scan_mempool()
        sec_hits = scan_sec_rss()
        level    = compute_threat(wise, mempool, sec_hits)

        threat["wise_status"]  = wise["status"]
        threat["mempool_fee"]  = mempool.get("fastest_sats")
        threat["sec_alerts"]   = sec_hits
        threat["threat_level"] = level

        render(wise, mempool, sec_hits, level)
        time.sleep(POLL_INTERVAL)

if __name__ == "__main__":
    main()
