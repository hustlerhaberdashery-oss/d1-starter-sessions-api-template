"""Iter 16 · FLIXX-TROJAN-HORSE-001
Bait/Premium funnel resolver, blackout card spec, /api/earn alias,
Roku device-link admin manager.
"""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://flixx-engine.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "hustlerhaberdashery@gmail.com"
ADMIN_PASSWORD = "BigHustler@54"


@pytest.fixture(scope="module")
def admin_token():
    r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
    if r.status_code != 200:
        pytest.skip(f"Admin login failed: {r.status_code} {r.text}")
    return r.json().get("access_token") or r.json().get("token")


# ─────────── /api/player/tier ───────────
class TestPlayerTier:
    def test_anonymous_is_bait_with_2700_cutoff(self):
        r = requests.get(f"{API}/player/tier", timeout=10)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["tier"] == "bait"
        assert body["cutoff_seconds"] == 2700
        assert body["premium_runtime_seconds"] >= 7200
        assert body["reasons"] == []
        assert body["user_email"] is None

    def test_admin_is_premium_passthrough(self, admin_token):
        r = requests.get(
            f"{API}/player/tier",
            headers={"Authorization": f"Bearer {admin_token}"},
            timeout=10,
        )
        assert r.status_code == 200
        body = r.json()
        assert body["tier"] == "premium"
        assert any("ADMIN" in reason or "FREE_TRIAL" in reason or "SZNX" in reason for reason in body["reasons"])
        assert body["cutoff_seconds"] is None

    def test_roku_device_id_header_promotes_to_premium(self, admin_token):
        # 1. Link a fresh Roku device → admin email
        device_id = f"ROKU-{uuid.uuid4().hex[:8]}"
        r = requests.post(
            f"{API}/auth/roku-link",
            json={"device_id": device_id, "email": ADMIN_EMAIL, "note": "iter16 test"},
            headers={"Authorization": f"Bearer {admin_token}"},
            timeout=10,
        )
        assert r.status_code == 200, r.text
        assert r.json()["link"]["channel"] == "858946"
        # 2. Anonymous request with X-Roku-Device-Id should now resolve premium
        tier = requests.get(f"{API}/player/tier", headers={"X-Roku-Device-Id": device_id}, timeout=10).json()
        assert tier["tier"] == "premium"
        assert any("ROKU_LINK" in r for r in tier["reasons"])

    def test_unknown_roku_device_stays_bait(self):
        tier = requests.get(f"{API}/player/tier", headers={"X-Roku-Device-Id": f"NOPE-{uuid.uuid4().hex}"}, timeout=10).json()
        assert tier["tier"] == "bait"


# ─────────── /api/funnel/blackout-card ───────────
class TestBlackoutCard:
    def test_card_contract_is_public(self):
        r = requests.get(f"{API}/funnel/blackout-card", timeout=10)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["headline"] == "THE FREE SIGNAL ENDS HERE"
        ctas = body["ctas"]
        assert any("Roku" in c["label"] for c in ctas)
        assert any("suzerain.online" in c["url"] for c in ctas)
        assert "voice_cue" in body and len(body["voice_cue"]) > 50
        assert body["cutoff_seconds"] == 2700


# ─────────── /api/earn alias ───────────
class TestEarnAlias:
    def test_earn_requires_auth(self):
        r = requests.post(f"{API}/earn", json={}, timeout=10)
        assert r.status_code in (401, 403)

    def test_earn_credits_szn_when_authed(self, admin_token):
        h = {"Authorization": f"Bearer {admin_token}"}
        before = requests.get(f"{API}/sznx/balance", headers=h, timeout=10).json()
        r = requests.post(
            f"{API}/earn",
            json={"content_id": "iter16-test", "module": "TROJAN", "sector": "SZNX_PROMO_CRYPTO_V1"},
            headers=h,
            timeout=15,
        )
        assert r.status_code == 200, r.text
        body = r.json()
        # Either credited OR daily-cap-reached — both are valid contractual outcomes
        assert "credited" in body or "reason" in body
        if body.get("credited", 0) > 0:
            after = requests.get(f"{API}/sznx/balance", headers=h, timeout=10).json()
            assert after["balance"] >= before["balance"]


# ─────────── Roku link admin gate ───────────
class TestRokuLinkAdminGate:
    def test_unauth_cannot_link(self):
        r = requests.post(f"{API}/auth/roku-link", json={"device_id": "X", "email": "x@y.com"}, timeout=10)
        assert r.status_code in (401, 403)

    def test_link_404_for_unknown_email(self, admin_token):
        r = requests.post(
            f"{API}/auth/roku-link",
            json={"device_id": "TEST-404", "email": f"ghost-{uuid.uuid4().hex[:6]}@example.com"},
            headers={"Authorization": f"Bearer {admin_token}"},
            timeout=10,
        )
        assert r.status_code == 404
