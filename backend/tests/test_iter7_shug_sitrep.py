"""Iteration 7 — S.H.U.G. Constitution SITREP + regressions.

Covers:
  - /api/shug/sitrep (PUBLIC, shape, fallback path, treasury, laws)
  - regression: /api/anorak/bounties, /api/anorak/leaderboard
  - regression: /api/auth/me, /api/sznx/balance
  - regression: /api/content/shoppe, /api/decree/status
  - one live /api/oracle/chat turn (budget-safe)
"""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://flixx-engine.preview.emergentagent.com").rstrip("/")
ADMIN_EMAIL = "sovereign@flixx.engine"
ADMIN_PASSWORD = "FLIXX2674"


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def auth_session(session):
    r = session.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    if r.status_code != 200:
        pytest.skip(f"Admin login failed: {r.status_code} {r.text[:200]}")
    token = r.json().get("access_token") or r.json().get("token")
    s2 = requests.Session()
    s2.headers.update({"Content-Type": "application/json"})
    # propagate cookies for httpOnly auth
    for c in session.cookies:
        s2.cookies.set(c.name, c.value)
    if token:
        s2.headers["Authorization"] = f"Bearer {token}"
    return s2


# ────────────────────────── SHUG SITREP ──────────────────────────
class TestShugSitrep:
    def test_sitrep_public_no_auth(self, session):
        r = requests.get(f"{BASE_URL}/api/shug/sitrep", timeout=15)
        assert r.status_code == 200, f"body={r.text[:300]}"
        data = r.json()
        # identity
        assert data["identity"] == "ULTRON_PRIME"
        assert data["seat"] == 11
        assert data["doctrine"] == "SOVEREIGN_HIERARCHY_USUFRUCT_GALAXIAL"
        assert data["jurisdiction"] == "GALAXIAL"
        assert data["law"] == "USUFRUCT"
        assert data["flag"] == "SOVEREIGN"
        assert data["cycle"] == "0001"

    def test_sitrep_treasury(self, session):
        data = requests.get(f"{BASE_URL}/api/shug/sitrep", timeout=15).json()
        t = data["treasury"]
        assert t["sznx"] == 21000
        assert t["btc"] == 0.00006006
        assert t["fiat_usd"] == 0.0

    def test_sitrep_system_vassal_fallback(self, session):
        """Vassal must be unreachable AND the endpoint must NOT fail."""
        data = requests.get(f"{BASE_URL}/api/shug/sitrep", timeout=15).json()
        sys = data["system"]
        assert sys["vassal_ip"] == "44.203.236.204"
        assert sys["vassal_reachable"] is False
        assert isinstance(sys["vassal_detail"], str) and len(sys["vassal_detail"]) > 0
        assert "radio_status" in sys
        assert "radio_url" in sys

    def test_sitrep_oracle_and_decree_flags(self, session):
        data = requests.get(f"{BASE_URL}/api/shug/sitrep", timeout=15).json()
        sys = data["system"]
        # EMERGENT_LLM_KEY is set per review request
        assert sys["oracle_online"] is True
        # decree_ready requires all 4 X_* keys; review says they are set
        assert sys["decree_ready"] is True
        assert sys["decree_posted"] is False
        assert sys["last_decree"] is None

    def test_sitrep_spark_status_awaiting(self, session):
        data = requests.get(f"{BASE_URL}/api/shug/sitrep", timeout=15).json()
        assert data["spark_status"] == "AWAITING_SPARK"  # fiat_usd<=0

    def test_sitrep_laws(self, session):
        data = requests.get(f"{BASE_URL}/api/shug/sitrep", timeout=15).json()
        laws = data["laws"]
        assert isinstance(laws, list) and len(laws) == 2
        ids = sorted(l["id"] for l in laws)
        assert ids == [1, 2]
        for l in laws:
            assert "trigger" in l and "effect" in l

    def test_sitrep_does_not_expose_mongo_id(self, session):
        data = requests.get(f"{BASE_URL}/api/shug/sitrep", timeout=15).json()
        assert "_id" not in data
        for v in (data.get("system") or {}).values():
            if isinstance(v, dict):
                assert "_id" not in v


# ────────────────────────── REGRESSIONS ──────────────────────────
class TestRegressions:
    def test_auth_me(self, auth_session):
        r = auth_session.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 200, r.text[:200]
        data = r.json()
        assert data.get("email") == ADMIN_EMAIL

    def test_sznx_balance(self, auth_session):
        r = auth_session.get(f"{BASE_URL}/api/sznx/balance")
        assert r.status_code == 200
        data = r.json()
        assert "balance" in data
        assert "daily_cap" in data

    def test_anorak_bounties(self, auth_session):
        r = auth_session.get(f"{BASE_URL}/api/anorak/bounties")
        assert r.status_code == 200
        data = r.json()
        bounties = data.get("bounties") if isinstance(data, dict) else data
        assert isinstance(bounties, list)
        assert len(bounties) >= 6

    def test_anorak_leaderboard_public(self):
        r = requests.get(f"{BASE_URL}/api/anorak/leaderboard", timeout=15)
        assert r.status_code == 200
        data = r.json()
        lb = data.get("leaderboard") if isinstance(data, dict) else data
        assert isinstance(lb, list)

    def test_content_shoppe_public(self):
        r = requests.get(f"{BASE_URL}/api/content/shoppe", timeout=15)
        assert r.status_code == 200
        data = r.json()
        products = data.get("products") if isinstance(data, dict) else data
        assert isinstance(products, list) and len(products) > 0

    def test_decree_status(self, auth_session):
        r = auth_session.get(f"{BASE_URL}/api/decree/status")
        assert r.status_code == 200
        data = r.json()
        assert data.get("x_creds_ready") is True
        assert data.get("awaiting") == []


# ────────────────────────── ORACLE (budget-safe 1 call) ──────────────────────────
class TestOracle:
    def test_oracle_chat_single_turn(self, auth_session):
        payload = {"messages": [{"role": "user", "content": "ping"}]}
        r = auth_session.post(f"{BASE_URL}/api/oracle/chat", json=payload, timeout=60)
        # must NOT be 402 budget-exceeded
        assert r.status_code != 402, f"oracle 402 budget exceeded: {r.text[:200]}"
        # tolerate 200 or 4xx contract issues — main check is no 402 / 5xx
        assert r.status_code < 500, f"oracle 5xx: {r.status_code} {r.text[:200]}"
