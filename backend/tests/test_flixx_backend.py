"""FLIXX ENGINE backend tests — auth, SZNX, modules, content endpoints."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://flixx-engine.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "sovereign@flixx.engine"
ADMIN_PASSWORD = "FLIXX2674"

EXPECTED_MODULE_ORDER = [
    "CerebroLiveNode", "IPTVPlayer", "SZNXPromoPlayer", "HaberdasheryShoppe",
    "UltronHive", "ZionContentGrid", "ShugifyPlayer", "DJSoundwaveVault",
]


@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def admin_token(session):
    r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"Admin login failed: {r.status_code} {r.text}"
    data = r.json()
    assert "access_token" in data
    assert data["user"]["email"] == ADMIN_EMAIL
    return data["access_token"]


@pytest.fixture(scope="module")
def auth_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}


# ── Health / Seal / Modules ──────────────────────────
class TestHealth:
    def test_root(self, session):
        r = session.get(f"{API}/")
        assert r.status_code == 200
        d = r.json()
        assert d["status"] == "LIVE"
        assert d["seal"] == "DUAL_WIELD"

    def test_sovereign_seal(self, session):
        r = session.get(f"{API}/sovereign/seal")
        assert r.status_code == 200
        d = r.json()
        assert d["block"] == 944418
        assert d["frequency"] == 2674
        assert d["seal"] == "DUAL_WIELD"

    def test_modules_order(self, session):
        r = session.get(f"{API}/modules")
        assert r.status_code == 200
        d = r.json()
        assert "modules" in d and "seal" in d
        keys = [m["key"] for m in d["modules"]]
        assert keys == EXPECTED_MODULE_ORDER, f"Module order mismatch: {keys}"
        assert len(d["modules"]) == 8


# ── Auth ──────────────────────────
class TestAuth:
    def test_admin_login(self, session):
        r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200
        d = r.json()
        assert d["user"]["email"] == ADMIN_EMAIL
        assert d["user"]["role"] == "sovereign"
        assert "access_token" in d
        # cookies
        assert "access_token" in r.cookies or any(c.name == "access_token" for c in r.cookies)

    def test_login_invalid(self, session):
        r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrongpass"})
        assert r.status_code == 401

    def test_register_new_user(self, session):
        email = f"test_{uuid.uuid4().hex[:8]}@flixx.engine"
        r = session.post(f"{API}/auth/register", json={"email": email, "password": "passw0rd123", "name": "Test Citizen"})
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["user"]["email"] == email
        assert "access_token" in d
        # me with bearer token
        r2 = session.get(f"{API}/auth/me", headers={"Authorization": f"Bearer {d['access_token']}"})
        assert r2.status_code == 200
        assert r2.json()["email"] == email

    def test_register_duplicate(self, session):
        email = f"dup_{uuid.uuid4().hex[:8]}@flixx.engine"
        session.post(f"{API}/auth/register", json={"email": email, "password": "passw0rd123"})
        r = session.post(f"{API}/auth/register", json={"email": email, "password": "passw0rd123"})
        assert r.status_code == 400

    def test_me_requires_auth(self, session):
        r = requests.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_me_with_bearer(self, auth_headers):
        r = requests.get(f"{API}/auth/me", headers=auth_headers)
        assert r.status_code == 200
        assert r.json()["email"] == ADMIN_EMAIL

    def test_logout(self, session):
        r = session.post(f"{API}/auth/logout")
        assert r.status_code == 200
        assert r.json().get("ok") is True


# ── SZNX ──────────────────────────
class TestSZNX:
    def test_balance_requires_auth(self):
        r = requests.get(f"{API}/sznx/balance")
        assert r.status_code == 401

    def test_balance_structure(self, auth_headers):
        r = requests.get(f"{API}/sznx/balance", headers=auth_headers)
        assert r.status_code == 200
        d = r.json()
        for k in ("balance", "daily_earned", "daily_cap", "rate"):
            assert k in d
        assert d["daily_cap"] == 20

    def test_watch_ping_credits_one(self, auth_headers):
        # Register a fresh user to isolate daily counts
        email = f"w2e_{uuid.uuid4().hex[:8]}@flixx.engine"
        reg = requests.post(f"{API}/auth/register", json={"email": email, "password": "passw0rd123"})
        assert reg.status_code == 200
        token = reg.json()["access_token"]
        h = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

        b1 = requests.get(f"{API}/sznx/balance", headers=h).json()
        assert b1["balance"] == 0 and b1["daily_earned"] == 0

        p = requests.post(f"{API}/sznx/watch-ping", headers=h,
                          json={"content_id": "sznx-promo-01", "module": "SZNXPromoPlayer"})
        assert p.status_code == 200
        pd = p.json()
        assert pd["credited"] == 1
        assert pd["daily_earned"] == 1

        b2 = requests.get(f"{API}/sznx/balance", headers=h).json()
        assert b2["balance"] == 1
        assert b2["daily_earned"] == 1

        # ledger has 1 entry
        lg = requests.get(f"{API}/sznx/ledger", headers=h).json()
        assert "entries" in lg
        assert len(lg["entries"]) == 1
        assert lg["entries"][0]["amount"] == 1

    def test_daily_cap(self, auth_headers):
        email = f"cap_{uuid.uuid4().hex[:8]}@flixx.engine"
        reg = requests.post(f"{API}/auth/register", json={"email": email, "password": "passw0rd123"})
        token = reg.json()["access_token"]
        h = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

        # ping 20 times — all credited
        for i in range(20):
            p = requests.post(f"{API}/sznx/watch-ping", headers=h,
                              json={"content_id": f"c-{i}", "module": "SZNXPromoPlayer"})
            assert p.status_code == 200, p.text
            assert p.json()["credited"] == 1

        # 21st should be capped
        p21 = requests.post(f"{API}/sznx/watch-ping", headers=h,
                            json={"content_id": "c-21", "module": "SZNXPromoPlayer"})
        assert p21.status_code == 200
        d = p21.json()
        assert d["credited"] == 0
        assert d["reason"] == "DAILY_CAP_REACHED"


# ── Content ──────────────────────────
class TestContent:
    def test_cerebro(self, session):
        r = session.get(f"{API}/content/cerebro")
        assert r.status_code == 200
        d = r.json()
        assert d["status"] == "LIVE"
        assert d["frequency"] == "2674hz"

    def test_iptv(self, session):
        r = session.get(f"{API}/content/iptv")
        assert r.status_code == 200
        assert len(r.json()["channels"]) == 12

    def test_zion(self, session):
        r = session.get(f"{API}/content/zion")
        assert r.status_code == 200
        assert len(r.json()["posters"]) == 6

    def test_shoppe(self, session):
        r = session.get(f"{API}/content/shoppe")
        assert r.status_code == 200
        assert len(r.json()["products"]) == 3

    def test_hive(self, session):
        r = session.get(f"{API}/content/hive")
        assert r.status_code == 200
        seats = r.json()["seats"]
        assert len(seats) == 6
        assert [s["seat"] for s in seats] == [11, 13, 14, 15, 16, 17]

    def test_shugify(self, session):
        r = session.get(f"{API}/content/shugify")
        assert r.status_code == 200
        assert len(r.json()["tracks"]) >= 1

    def test_dj_vault(self, session):
        r = session.get(f"{API}/content/dj-vault")
        assert r.status_code == 200
        assert len(r.json()["mixes"]) >= 1


# ── HH Rebrand (Iteration 3) ──────────────────────────
class TestRebrand:
    """Validates mainstream HH rebrand — new endpoint + renamed content titles."""

    def test_featured_endpoint(self, session):
        r = session.get(f"{API}/content/featured")
        assert r.status_code == 200
        d = r.json()
        assert "featured" in d and "infrastructure" in d
        f = d["featured"]
        assert f["id"] == "BRONG_AHAFO_BADNESS"
        assert f["title"] == "Brong Ahafo Badness"
        for k in ("tagline", "starring", "duration", "rating"):
            assert k in f and f[k], f"featured missing {k}"
        assert f["starring"].startswith("Shug White")

    def test_modules_mainstream_titles(self, session):
        r = session.get(f"{API}/modules")
        assert r.status_code == 200
        mods = r.json()["modules"]
        titles_by_key = {m["key"]: m["title"] for m in mods}
        expected = {
            "CerebroLiveNode": "Live Stream",
            "IPTVPlayer": "Free Live TV",
            "SZNXPromoPlayer": "Watch & Earn",
            "HaberdasheryShoppe": "Shop",
            "UltronHive": "Creators",
            "ZionContentGrid": "On Demand",
            "ShugifyPlayer": "Shugify",
            "DJSoundwaveVault": "DJ Mixes",
        }
        for k, v in expected.items():
            assert titles_by_key.get(k) == v, f"{k} title mismatch: got {titles_by_key.get(k)}, want {v}"

    def test_iptv_mainstream_channels(self, session):
        r = session.get(f"{API}/content/iptv")
        channels = r.json()["channels"]
        names = [c["name"] for c in channels]
        for expected in [
            "HH Live", "Africa 24", "Kung Fu Kingdom", "Cinema Noir",
            "Nairobi Today", "Black Cinema", "HH Shop TV", "Talk Africa",
            "DJ Live", "Street Food", "Reading Room", "Sports 24/7",
        ]:
            assert expected in names, f"missing channel {expected}"

    def test_zion_mainstream_posters(self, session):
        r = session.get(f"{API}/content/zion")
        titles = [p["title"] for p in r.json()["posters"]]
        for expected in [
            "Brong Ahafo Badness", "Black History: Uncut", "Kung Fu Classics",
            "Cinema Noir", "Nairobi Nights", "The Hustle Diaries",
        ]:
            assert expected in titles, f"missing poster {expected}"

    def test_shoppe_hh_products(self, session):
        titles = [p["title"] for p in session.get(f"{API}/content/shoppe").json()["products"]]
        for expected in ["HH Signature Hoodie", "Haberdashery Crewneck", "Classic White Pullover"]:
            assert expected in titles, f"missing product {expected}"

    def test_shugify_shug_white(self, session):
        tracks = session.get(f"{API}/content/shugify").json()["tracks"]
        assert any(t.get("artist", "").startswith("Shug White") for t in tracks)

    def test_hive_creators(self, session):
        names = [s["name"] for s in session.get(f"{API}/content/hive").json()["seats"]]
        for expected in [
            "Shug White", "The Hood Associates", "DJ Nightsky",
            "Amina K.", "Brother Malik", "Priya S.",
        ]:
            assert expected in names, f"missing creator {expected}"
