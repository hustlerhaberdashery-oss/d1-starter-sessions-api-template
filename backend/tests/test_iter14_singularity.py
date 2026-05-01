"""Iter 14 · Operation THE SINGULARITY
Covers:
  Pillar 2 · Broadcast Hijack
    - GET  /api/broadcast/state            (public)
    - POST /api/broadcast/toggle           (admin only)
    - POST /api/broadcast/restream-hook    (webhook; secret-gated when configured)
    - GET  /api/qr/singularity.png         (PNG bytes)
  Pillar 3 · Originals Trinity
    - GET  /api/originals                  (3 Genesis titles seeded)
  Pillar 3 · Haberdashery Magic Link
    - POST /api/shopify/webhook/order-paid (mints magic link + SZN grant)
    - GET  /api/magic-links/recent         (admin console fallback)
    - POST /api/magic-links/consume        (redeems a minted token)
  Pillar 4 · CEREBRO Sovereign Dispatch
    - GET  /api/cerebro/status             (admin; gracefully reports missing key)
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


# ─────────── Pillar 2 · Broadcast ───────────
class TestBroadcast:
    def test_state_public(self):
        r = requests.get(f"{API}/broadcast/state", timeout=10)
        assert r.status_code == 200, r.text
        body = r.json()
        for key in ("status", "title", "platforms"):
            assert key in body
        assert body["status"] in ("LIVE", "OFFLINE")

    def test_toggle_requires_admin(self):
        r = requests.post(f"{API}/broadcast/toggle", json={"status": "LIVE"}, timeout=10)
        assert r.status_code in (401, 403)

    def test_admin_can_toggle_live_then_offline(self, admin_token):
        h = {"Authorization": f"Bearer {admin_token}"}
        live = requests.post(
            f"{API}/broadcast/toggle",
            json={"status": "LIVE", "title": "TEST · Singularity Uplink"},
            headers=h,
            timeout=15,
        )
        assert live.status_code == 200, live.text
        assert live.json()["state"]["status"] == "LIVE"
        assert "TEST" in live.json()["state"]["title"]
        # verify public endpoint reflects it
        state = requests.get(f"{API}/broadcast/state", timeout=10).json()
        assert state["status"] == "LIVE"
        # revert
        off = requests.post(f"{API}/broadcast/toggle", json={"status": "OFFLINE"}, headers=h, timeout=15)
        assert off.status_code == 200
        assert off.json()["state"]["status"] == "OFFLINE"

    def test_restream_webhook_online_event(self):
        # webhook has no secret configured by default → accepts payload
        r = requests.post(
            f"{API}/broadcast/restream-hook",
            json={"event": "stream.online", "title": "Restream · LIVE"},
            timeout=10,
        )
        assert r.status_code == 200, r.text
        assert r.json().get("applied", {}).get("status") == "LIVE"
        # clean up so we don't leave stray LIVE state for other tests
        requests.post(f"{API}/broadcast/restream-hook", json={"event": "stream.offline"}, timeout=10)


# ─────────── Pillar 2 · Singularity QR ───────────
class TestSingularityQR:
    def test_qr_png(self):
        r = requests.get(f"{API}/qr/singularity.png", timeout=10)
        assert r.status_code == 200, r.text
        assert r.headers.get("content-type", "").startswith("image/png")
        assert r.content.startswith(b"\x89PNG\r\n\x1a\n")
        assert len(r.content) > 500

    def test_qr_custom_url(self):
        r = requests.get(f"{API}/qr/singularity.png?url=https://suzerain.online/r/test", timeout=10)
        assert r.status_code == 200
        assert r.headers.get("content-type", "").startswith("image/png")


# ─────────── Pillar 3 · Originals ───────────
class TestOriginals:
    def test_trinity_seeded(self):
        r = requests.get(f"{API}/originals", timeout=10)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["count"] >= 3
        ids = {o["id"] for o in body["originals"]}
        assert {"BINGE_AWARDS_001", "CHAINFLOWER_LIVE", "POET_SAAV_01"} <= ids
        # each Genesis doc must carry the source_path (provenance)
        for o in body["originals"]:
            if o["id"] in {"BINGE_AWARDS_001", "CHAINFLOWER_LIVE", "POET_SAAV_01"}:
                assert "Sovereign_Core/01_Originals" in (o.get("source_path") or "")
                assert o.get("gated") is True


# ─────────── Pillar 3 · Haberdashery Magic Link ───────────
class TestHaberdasheryMagicLink:
    def test_shopify_webhook_mints_link_and_grants_szn(self, admin_token):
        email = f"vassal-{uuid.uuid4().hex[:8]}@example.com"
        order_payload = {
            "id": 999001,
            "name": f"#TEST-{uuid.uuid4().hex[:4].upper()}",
            "email": email,
            "line_items": [{"title": "Chainflower Hoodie · Genesis"}],
        }
        # no SHOPIFY_WEBHOOK_SECRET configured → trust mode
        r = requests.post(f"{API}/shopify/webhook/order-paid", json=order_payload, timeout=15)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["ok"] is True
        bundle_id = body["bundle_id"]

        # admin console should see it
        h = {"Authorization": f"Bearer {admin_token}"}
        console = requests.get(f"{API}/magic-links/recent", headers=h, timeout=10).json()
        match = [l for l in console["links"] if l["id"] == bundle_id]
        assert match, "Minted link not surfaced on admin console"
        assert match[0]["email"] == email
        assert match[0]["szn_bundle"] >= 1

    def test_magic_link_consume_rejects_bad_token(self):
        r = requests.post(f"{API}/magic-links/consume", json={"token": "not-a-jwt"}, timeout=10)
        assert r.status_code == 401

    def test_magic_links_console_requires_admin(self):
        r = requests.get(f"{API}/magic-links/recent", timeout=10)
        assert r.status_code in (401, 403)


# ─────────── Pillar 4 · CEREBRO ───────────
class TestCerebro:
    def test_status_requires_admin(self):
        r = requests.get(f"{API}/cerebro/status", timeout=10)
        assert r.status_code in (401, 403)

    def test_status_admin_reports_key_config(self, admin_token):
        h = {"Authorization": f"Bearer {admin_token}"}
        r = requests.get(f"{API}/cerebro/status", headers=h, timeout=10)
        assert r.status_code == 200, r.text
        body = r.json()
        assert "api_key_configured" in body
        assert isinstance(body["api_key_configured"], bool)
        assert "total_dispatches" in body

    def test_dispatch_without_key_returns_503(self, admin_token):
        """When ELEVENLABS_API_KEY isn't wired, the dispatch endpoint must
        fail cleanly with 503 — NEVER 500. This is the contract the admin
        console relies on."""
        h = {"Authorization": f"Bearer {admin_token}"}
        status = requests.get(f"{API}/cerebro/status", headers=h, timeout=10).json()
        if status.get("api_key_configured"):
            pytest.skip("ELEVENLABS_API_KEY is wired — skip unconfigured-path test")
        r = requests.post(
            f"{API}/cerebro/dispatch",
            json={"text": "Test dispatch."},
            headers=h,
            timeout=10,
        )
        assert r.status_code == 503, f"expected 503, got {r.status_code}: {r.text}"
        assert "ELEVENLABS_API_KEY" in r.text
