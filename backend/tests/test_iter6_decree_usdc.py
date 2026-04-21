"""Iteration 6 backend tests: Decree status/post + Base USDC + Anorak regression."""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://flixx-engine.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "sovereign@flixx.engine"
ADMIN_PASSWORD = "FLIXX2674"


@pytest.fixture(scope="session")
def admin_session():
    s = requests.Session()
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
    assert r.status_code == 200, f"admin login failed: {r.status_code} {r.text}"
    tok = r.json().get("access_token")
    if tok:
        s.headers.update({"Authorization": f"Bearer {tok}"})
    return s


# ────────────────── Decree Status ──────────────────
class TestDecree:
    def test_decree_status_awaits_only_secret(self):
        r = requests.get(f"{API}/decree/status", timeout=15)
        assert r.status_code == 200
        d = r.json()
        assert d.get("x_creds_ready") is False
        assert d.get("mpesa_creds_ready") is False
        awaiting = d.get("awaiting") or []
        assert awaiting == ["X_ACCESS_TOKEN_SECRET"], f"expected only missing secret, got {awaiting}"

    def test_decree_post_returns_awaiting_with_intent_url(self, admin_session):
        r = admin_session.post(f"{API}/decree/post", json={}, timeout=15)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d.get("posted") is False
        assert d.get("status") == "AWAITING_CREDENTIALS"
        assert d.get("awaiting") == ["X_ACCESS_TOKEN_SECRET"]
        intent = d.get("intent_url", "")
        assert intent.startswith("https://twitter.com/intent/tweet?text="), f"bad intent_url: {intent}"
        assert isinstance(d.get("text"), str) and len(d["text"]) > 0

    def test_decree_post_requires_auth(self):
        r = requests.post(f"{API}/decree/post", json={}, timeout=15)
        assert r.status_code in (401, 403)


# ────────────────── Base USDC / Chain info ──────────────────
class TestBaseUsdc:
    def test_base_chain_info(self):
        r = requests.get(f"{API}/base/chain/info", timeout=15)
        assert r.status_code == 200
        d = r.json()
        assert d["chain_id"] == 8453
        assert d["token_symbol"] == "USDC"
        assert d["treasury_evm"] and d["treasury_evm"].startswith("0x") and len(d["treasury_evm"]) == 42
        assert d["contract"].lower() == "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913"
        assert d["verification_ready"] is True

    def test_verify_tx_requires_auth(self):
        r = requests.post(f"{API}/base/verify-tx", json={"tx_hash": "0x" + "ab" * 32}, timeout=15)
        assert r.status_code in (401, 403)

    def test_verify_tx_bad_format(self, admin_session):
        r = admin_session.post(f"{API}/base/verify-tx", json={"tx_hash": "0xdeadbeef"}, timeout=15)
        assert r.status_code == 400
        assert "Invalid" in (r.json().get("detail") or "")

    def test_verify_tx_not_found(self, admin_session):
        # random 66-char hex that almost certainly doesn't exist
        fake = "0x" + "bf" * 32
        r = admin_session.post(f"{API}/base/verify-tx", json={"tx_hash": fake}, timeout=30)
        # Expect 404 not found — or 409 if a previous test left it, or 400 if receipt status bad
        assert r.status_code in (404, 409, 400), f"unexpected {r.status_code}: {r.text}"


# ────────────────── DFX reconciliation (ribbon feed) ──────────────────
class TestDfx:
    def test_reconciliation_shape(self):
        r = requests.get(f"{API}/dfx/reconciliation", timeout=15)
        assert r.status_code == 200
        d = r.json()
        assert d.get("status") in ("RECONCILED", "DRIFTING")
        assert d.get("btc_anchor_units") == 217303
        assert "next_reconcile_at" in d


# ────────────────── Anorak regression ──────────────────
class TestAnorakRegression:
    def test_oracle_public(self):
        r = requests.get(f"{API}/anorak/oracle", timeout=15)
        assert r.status_code == 200
        d = r.json()
        assert "riddle" in d and "channel" in d

    def test_leaderboard_public(self):
        r = requests.get(f"{API}/anorak/leaderboard", timeout=15)
        assert r.status_code == 200
        assert isinstance(r.json().get("leaderboard"), list)

    def test_bounties_requires_auth(self):
        r = requests.get(f"{API}/anorak/bounties", timeout=15)
        assert r.status_code in (401, 403)

    def test_bounties_with_auth(self, admin_session):
        r = admin_session.get(f"{API}/anorak/bounties", timeout=15)
        assert r.status_code == 200
        b = r.json().get("bounties") or []
        assert len(b) == 6
        ids = {x["id"] for x in b}
        assert {"NINETEEN_EIGHTY_FOUR", "FAHRENHEIT_451", "DIVERGENT"}.issubset(ids)

    def test_event_requires_auth(self):
        r = requests.post(f"{API}/anorak/event", json={"type": "shopify_purchase"}, timeout=15)
        assert r.status_code in (401, 403)

    def test_claim_requires_auth(self):
        r = requests.post(f"{API}/anorak/claim", json={"bounty_id": "NINETEEN_EIGHTY_FOUR"}, timeout=15)
        assert r.status_code in (401, 403)
