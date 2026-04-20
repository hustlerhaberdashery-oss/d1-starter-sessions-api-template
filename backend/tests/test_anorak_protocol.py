"""FLIXX ENGINE · Anorak Protocol — gamified bounty tests (Iteration 5 / P0)."""
import os
import uuid
from datetime import datetime, timezone

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"

# Hourly oracle rotation (mirror of backend ORACLE_RIDDLES list)
ORACLE_ANSWERS = [
    ("Fahrenheit 451", "beatty"),
    ("1984", "5"),
    ("They Live", "OBEY"),
    ("Divergent", "divergent"),
    ("Ready Player One", "egg"),
    ("SSP Ghost", "2674"),
]


def _current_answer():
    epoch_hour = int(datetime.now(timezone.utc).timestamp() // 3600)
    return ORACLE_ANSWERS[epoch_hour % 6][1]


def _register(prefix="anorak"):
    email = f"{prefix}_{uuid.uuid4().hex[:8]}@flixx.engine"
    r = requests.post(f"{API}/auth/register", json={"email": email, "password": "passw0rd123"})
    assert r.status_code == 200, r.text
    tok = r.json()["access_token"]
    return email, tok, {"Authorization": f"Bearer {tok}", "Content-Type": "application/json"}


# ── Bounties listing ──────────────────────────
class TestBountiesListing:
    def test_requires_auth(self):
        r = requests.get(f"{API}/anorak/bounties")
        assert r.status_code == 401

    def test_returns_six_bounties_with_required_fields(self):
        _, _, h = _register("list")
        r = requests.get(f"{API}/anorak/bounties", headers=h)
        assert r.status_code == 200
        d = r.json()
        # top-level fields
        for k in ("bounties", "keys", "key_counts", "claims", "bounty_szn_earned"):
            assert k in d, f"missing top-level {k}"
        assert isinstance(d["keys"], list)
        assert set(d["key_counts"].keys()) == {"COPPER", "JADE", "CRYSTAL"}
        assert d["claims"] == 0
        assert d["bounty_szn_earned"] == 0

        bounties = d["bounties"]
        assert len(bounties) == 6, f"expected 6 bounties, got {len(bounties)}"
        expected_ids = {
            "NINETEEN_EIGHTY_FOUR", "LEDGER_OF_KALDUN", "FAHRENHEIT_451",
            "THEY_LIVE", "MERCURY_DECREE", "DIVERGENT",
        }
        assert {b["id"] for b in bounties} == expected_ids
        # each bounty has the required fields
        required_fields = ("id", "title", "tagline", "key", "reward_szn",
                           "reward_unlock", "type", "trigger", "target",
                           "progress", "claimed", "claimable", "locked",
                           "hint", "media", "color")
        for b in bounties:
            for f in required_fields:
                assert f in b, f"bounty {b.get('id')} missing {f}"
            assert b["claimed"] is False
            # DIVERGENT is locked initially (requires COPPER+JADE)
            if b["id"] == "DIVERGENT":
                assert b["locked"] is True
                assert set(b.get("missing_keys", [])) == {"COPPER", "JADE"}
            else:
                assert b["locked"] is False


# ── Oracle ──────────────────────────
class TestOracle:
    def test_public_and_no_answer_leak(self):
        r = requests.get(f"{API}/anorak/oracle")
        assert r.status_code == 200
        d = r.json()
        for k in ("riddle", "channel", "rotates_at", "epoch_hour"):
            assert k in d
        assert "answer" not in d, "Oracle response must NOT leak answer"
        # channel must be one of the 6 known
        assert d["channel"] in [c for c, _ in ORACLE_ANSWERS]


# ── Leaderboard ──────────────────────────
class TestLeaderboard:
    def test_public_structure(self):
        r = requests.get(f"{API}/anorak/leaderboard")
        assert r.status_code == 200
        d = r.json()
        assert "leaderboard" in d
        lb = d["leaderboard"]
        assert len(lb) <= 10
        if lb:
            for row in lb:
                for k in ("handle", "total_szn", "anorak_keys", "keys"):
                    assert k in row
            totals = [row["total_szn"] for row in lb]
            assert totals == sorted(totals, reverse=True), "leaderboard not sorted desc"


# ── NINETEEN_EIGHTY_FOUR flow ──────────────────────────
class TestNineteenEightyFour:
    def test_400_before_progress(self):
        _, _, h = _register("1984a")
        r = requests.post(f"{API}/anorak/claim", headers=h,
                          json={"bounty_id": "NINETEEN_EIGHTY_FOUR"})
        assert r.status_code == 400
        assert "not yet complete" in r.text.lower() or "progress" in r.text.lower()

    def test_happy_path_and_dupe(self):
        _, _, h = _register("1984b")
        # 3 watch pings
        for i in range(3):
            p = requests.post(f"{API}/sznx/watch-ping", headers=h,
                              json={"content_id": f"c{i}", "module": "SZNXPromoPlayer"})
            assert p.status_code == 200
        # claim
        r = requests.post(f"{API}/anorak/claim", headers=h,
                          json={"bounty_id": "NINETEEN_EIGHTY_FOUR"})
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["awarded"] is True
        assert d["key"] == "COPPER"
        assert d["reward_szn"] == 50
        # duplicate → 409
        r2 = requests.post(f"{API}/anorak/claim", headers=h,
                           json={"bounty_id": "NINETEEN_EIGHTY_FOUR"})
        assert r2.status_code == 409
        # bounties endpoint reflects claimed
        bl = requests.get(f"{API}/anorak/bounties", headers=h).json()
        b1984 = next(b for b in bl["bounties"] if b["id"] == "NINETEEN_EIGHTY_FOUR")
        assert b1984["claimed"] is True
        assert b1984["progress"] == 3
        assert "COPPER" in bl["keys"]
        assert bl["key_counts"]["COPPER"] == 1


# ── LEDGER_OF_KALDUN ──────────────────────────
class TestLedgerOfKaldun:
    def test_400_before_verify(self):
        _, _, h = _register("ledger")
        r = requests.post(f"{API}/anorak/claim", headers=h,
                          json={"bounty_id": "LEDGER_OF_KALDUN"})
        assert r.status_code == 400
        # progress reported as 0/1 via bounties list
        bl = requests.get(f"{API}/anorak/bounties", headers=h).json()
        bk = next(b for b in bl["bounties"] if b["id"] == "LEDGER_OF_KALDUN")
        assert bk["progress"] == 0
        assert bk["target"] == 1


# ── FAHRENHEIT_451 + events ──────────────────────────
class TestFahrenheit451:
    def test_400_before_event_then_event_then_claim(self):
        _, _, h = _register("fah")
        # before event
        r = requests.post(f"{API}/anorak/claim", headers=h,
                          json={"bounty_id": "FAHRENHEIT_451"})
        assert r.status_code == 400
        # record event
        ev = requests.post(f"{API}/anorak/event", headers=h,
                           json={"type": "shopify_purchase", "reference": "hh-signature-hoodie"})
        assert ev.status_code == 200, ev.text
        ed = ev.json()
        assert ed["recorded"] is True
        assert ed["count"] == 1
        # claim
        r2 = requests.post(f"{API}/anorak/claim", headers=h,
                           json={"bounty_id": "FAHRENHEIT_451"})
        assert r2.status_code == 200, r2.text
        d = r2.json()
        assert d["key"] == "JADE"
        assert d["reward_szn"] == 100

    def test_invalid_event_type_400(self):
        _, _, h = _register("fah_inv")
        r = requests.post(f"{API}/anorak/event", headers=h,
                          json={"type": "bogus_thing"})
        assert r.status_code == 400
        assert "unknown event type" in r.text.lower()


# ── MERCURY_DECREE ──────────────────────────
class TestMercuryDecree:
    def test_400_before_referral(self):
        _, _, h = _register("merc")
        r = requests.post(f"{API}/anorak/claim", headers=h,
                          json={"bounty_id": "MERCURY_DECREE"})
        assert r.status_code == 400


# ── DIVERGENT + key prerequisite ──────────────────────────
class TestDivergent:
    def test_403_without_keys(self):
        _, _, h = _register("div_nokey")
        r = requests.post(f"{API}/anorak/claim", headers=h,
                          json={"bounty_id": "DIVERGENT", "solution": _current_answer()})
        assert r.status_code == 403
        assert "missing keys" in r.text.lower()

    def test_all_three_keys_and_crystal_claim(self):
        _, _, h = _register("div_full")
        # COPPER via NINETEEN_EIGHTY_FOUR
        for i in range(3):
            requests.post(f"{API}/sznx/watch-ping", headers=h,
                          json={"content_id": f"c{i}", "module": "SZNXPromoPlayer"})
        assert requests.post(f"{API}/anorak/claim", headers=h,
                             json={"bounty_id": "NINETEEN_EIGHTY_FOUR"}).status_code == 200
        # JADE via FAHRENHEIT_451
        requests.post(f"{API}/anorak/event", headers=h,
                      json={"type": "shopify_purchase"})
        assert requests.post(f"{API}/anorak/claim", headers=h,
                             json={"bounty_id": "FAHRENHEIT_451"}).status_code == 200

        # DIVERGENT with no solution → 400
        r_nosol = requests.post(f"{API}/anorak/claim", headers=h,
                                json={"bounty_id": "DIVERGENT"})
        assert r_nosol.status_code == 400

        # DIVERGENT with wrong solution → 400
        r_wrong = requests.post(f"{API}/anorak/claim", headers=h,
                                json={"bounty_id": "DIVERGENT", "solution": "obviously_wrong"})
        assert r_wrong.status_code == 400

        # DIVERGENT with correct → 200 CRYSTAL +500
        r_ok = requests.post(f"{API}/anorak/claim", headers=h,
                             json={"bounty_id": "DIVERGENT", "solution": _current_answer()})
        assert r_ok.status_code == 200, r_ok.text
        d = r_ok.json()
        assert d["key"] == "CRYSTAL"
        assert d["reward_szn"] == 500

        # Final bounties check — all 3 key types present
        bl = requests.get(f"{API}/anorak/bounties", headers=h).json()
        assert set(bl["keys"]) == {"COPPER", "JADE", "CRYSTAL"}
        assert bl["key_counts"] == {"COPPER": 1, "JADE": 1, "CRYSTAL": 1}
        # sum: 50 + 100 + 500
        assert bl["bounty_szn_earned"] == 650
        assert bl["claims"] == 3


# ── Unknown bounty id ──────────────────────────
class TestUnknownBounty:
    def test_unknown_bounty_404(self):
        _, _, h = _register("unk")
        r = requests.post(f"{API}/anorak/claim", headers=h,
                          json={"bounty_id": "NOT_A_REAL_BOUNTY"})
        assert r.status_code == 404


# ── Login tracking / THEY_LIVE ──────────────────────────
class TestLoginTracking:
    def test_login_creates_login_record_and_progress(self):
        email, _, _ = _register("login")
        # fresh register already logged in; login again to force user_logins insert
        r = requests.post(f"{API}/auth/login", json={"email": email, "password": "passw0rd123"})
        assert r.status_code == 200
        tok = r.json()["access_token"]
        h = {"Authorization": f"Bearer {tok}", "Content-Type": "application/json"}
        bl = requests.get(f"{API}/anorak/bounties", headers=h).json()
        they_live = next(b for b in bl["bounties"] if b["id"] == "THEY_LIVE")
        assert they_live["progress"] >= 1, f"THEY_LIVE progress should be >=1 after login, got {they_live['progress']}"
        assert they_live["target"] == 7


# ── Regression sanity ──────────────────────────
class TestRegressionCore:
    def test_auth_me_balance_ledger(self):
        _, _, h = _register("reg")
        assert requests.get(f"{API}/auth/me", headers=h).status_code == 200
        assert requests.get(f"{API}/sznx/balance", headers=h).status_code == 200
        assert requests.get(f"{API}/sznx/ledger", headers=h).status_code == 200

    def test_public_endpoints(self):
        for path in ["/modules", "/sovereign/seal", "/content/shoppe", "/content/iptv",
                     "/council", "/sovereign/bond", "/sznx/chain/info", "/base/chain/info"]:
            r = requests.get(f"{API}{path}")
            assert r.status_code == 200, f"{path} returned {r.status_code}"

    def test_referral_info_still_works(self):
        _, _, h = _register("regref")
        r = requests.get(f"{API}/referral", headers=h)
        assert r.status_code == 200
        assert "referral_code" in r.json()

    def test_i2e_credit_still_works(self):
        _, _, h = _register("regi2e")
        r = requests.post(f"{API}/i2e/credit", headers=h, json={"action": "like", "target": "X"})
        assert r.status_code == 200
        assert r.json()["credited"] == 1

    def test_overclock_still_works(self):
        _, _, h = _register("regoc")
        r = requests.post(f"{API}/sznx/overclock", headers=h, json={})
        assert r.status_code == 200
        assert r.json()["activated"] is True

    def test_sovereign_seal_still_dual_wield(self):
        r = requests.get(f"{API}/sovereign/seal")
        assert r.json()["seal"] == "DUAL_WIELD"

    def test_portfolio_summary(self):
        _, _, h = _register("regport")
        r = requests.get(f"{API}/portfolio/summary", headers=h)
        assert r.status_code == 200

    def test_dfx_reconciliation(self):
        r = requests.get(f"{API}/dfx/reconciliation")
        assert r.status_code == 200
