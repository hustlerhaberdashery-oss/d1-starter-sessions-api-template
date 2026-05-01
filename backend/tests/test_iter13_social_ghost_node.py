"""Iter 13 · Social Media Assault & Ghost Node Bridge
Covers:
  1. GET  /api/wise/status            (public)
  2. GET  /api/census/level           (Bearer auth'd proxy to Ghost Node)
  3. GET  /api/r/{handle}             (302 + golden_ref cookie)
  4. GET  /api/r/{handle}/stats       (click + signup counters)
  5. POST /api/auth/register          (golden_ref cookie → attribution)
  6. GET  /                           (Open Graph / Twitter Card + title)
"""
import os
import re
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


# ── 1. /api/wise/status ────────────────────────────────────────────────
class TestWiseStatus:
    def test_public_no_auth_required(self):
        r = requests.get(f"{API}/wise/status", timeout=10)
        assert r.status_code == 200, r.text
        body = r.json()
        # Required fields per Glass House spec
        for key in ("rail", "status", "first_drop_usd", "correspondent_tail4", "signature"):
            assert key in body, f"missing field: {key}"
        assert body["status"] in ("OPERATIONAL", "STANDBY")
        assert body["rail"].startswith("Wise")
        assert body["correspondent_tail4"] == "4885"
        assert int(body["first_drop_usd"]) == 10
        assert "SZNX" in body["signature"]


# ── 2. /api/census/level ────────────────────────────────────────────────
class TestCensusLevel:
    def test_requires_auth(self):
        r = requests.get(f"{API}/census/level", timeout=10)
        assert r.status_code in (401, 403), f"expected 401/403, got {r.status_code}: {r.text}"

    def test_authed_returns_contract(self, admin_token):
        assert admin_token, "admin_token must be present"
        r = requests.get(
            f"{API}/census/level",
            headers={"Authorization": f"Bearer {admin_token}"},
            timeout=15,
        )
        assert r.status_code == 200, r.text
        body = r.json()
        assert body.get("email") == ADMIN_EMAIL
        assert "level" in body  # may be int or None if oracle unreachable + never cached
        assert "oracle_reachable" in body
        assert isinstance(body["oracle_reachable"], bool)


# ── 3 + 4. /api/r/{handle}  and  /api/r/{handle}/stats ──────────────────
class TestReferralRedirect:
    HANDLE = f"test-{uuid.uuid4().hex[:8]}"

    def test_redirect_302_and_sets_golden_ref_cookie(self):
        r = requests.get(f"{API}/r/{self.HANDLE}", allow_redirects=False, timeout=10)
        assert r.status_code in (302, 307), f"expected 302/307, got {r.status_code}"
        loc = r.headers.get("location", "")
        assert f"ref={self.HANDLE}" in loc, f"redirect missing ?ref: {loc}"
        # Cookie may be split across multiple Set-Cookie headers by Cloudflare;
        # use the parsed cookie jar which handles both raw values and multi-headers.
        jar_val = r.cookies.get("golden_ref")
        raw = " ; ".join(r.raw.headers.get_all("Set-Cookie")) if hasattr(r.raw, "headers") else r.headers.get("set-cookie", "")
        assert jar_val == self.HANDLE or f"golden_ref={self.HANDLE}" in raw, (
            f"golden_ref not set correctly · jar={jar_val!r} raw={raw!r}"
        )

    def test_empty_stats_before_clicks(self):
        fresh = f"noclick-{uuid.uuid4().hex[:8]}"
        r = requests.get(f"{API}/r/{fresh}/stats", timeout=10)
        assert r.status_code == 200
        body = r.json()
        assert body["handle"] == fresh
        assert body["clicks"] == 0
        assert body["signups"] == 0

    def test_click_counter_increments(self):
        handle = f"clicker-{uuid.uuid4().hex[:8]}"
        r0 = requests.get(f"{API}/r/{handle}/stats", timeout=10).json()
        for _ in range(3):
            requests.get(f"{API}/r/{handle}", allow_redirects=False, timeout=10)
        r1 = requests.get(f"{API}/r/{handle}/stats", timeout=10).json()
        assert r1["clicks"] >= r0["clicks"] + 3, f"expected +3, got {r0['clicks']} → {r1['clicks']}"


# ── 5. /api/auth/register with golden_ref cookie → signup attribution ──
class TestGoldenRefAttribution:
    def test_signup_with_golden_ref_cookie_attributes(self):
        handle = f"buoy-{uuid.uuid4().hex[:8]}"
        email = f"vassal-{uuid.uuid4().hex[:8]}@example.com"
        password = "Vassal!2026"

        # Baseline signup count
        before = requests.get(f"{API}/r/{handle}/stats", timeout=10).json()["signups"]

        # Register using a session that carries the golden_ref cookie
        s = requests.Session()
        # Stamp the cookie on the API host so the /auth/register request includes it
        host = re.sub(r"^https?://", "", BASE_URL)
        s.cookies.set("golden_ref", handle, domain=host, path="/")

        reg = s.post(
            f"{API}/auth/register",
            json={"email": email, "password": password, "name": "Buoy Tester"},
            timeout=15,
        )
        assert reg.status_code in (200, 201), f"register failed: {reg.status_code} {reg.text}"

        after = requests.get(f"{API}/r/{handle}/stats", timeout=10).json()["signups"]
        assert after >= before + 1, f"golden_ref attribution missed: {before} → {after}"


# ── 6. Open Graph / Twitter Card / Title on the served HTML ─────────────
class TestOpenGraphMeta:
    def test_html_has_og_and_twitter_meta(self):
        r = requests.get(f"{BASE_URL}/", timeout=15)
        assert r.status_code == 200, r.text
        html = r.text
        required = [
            "<title>FLIXX ENGINE",
            'property="og:title"',
            'property="og:image"',
            'property="og:url"',
            'property="og:type"',
            'name="twitter:card"',
            'name="twitter:image"',
        ]
        missing = [needle for needle in required if needle not in html]
        assert not missing, f"missing og/twitter meta tags: {missing}"
