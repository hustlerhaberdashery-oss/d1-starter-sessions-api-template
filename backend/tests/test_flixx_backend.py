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
        assert d["user"]["role"] in ("sovereign", "admin")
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
        assert f["starring"].startswith("Man PJ Sparta") or "Hustler Haberdashery" in (f.get("production") or "")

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
        assert any(t.get("artist", "") in {"Man PJ Sparta", "Kooko GH · Arch Angel", "Starboy Catom", "Chakadan"} for t in tracks)

    def test_hive_creators(self, session):
        names = [s["name"] for s in session.get(f"{API}/content/hive").json()["seats"]]
        for expected in [
            "Hustler Haberdashery LLC", "Man PJ Sparta", "Kooko GH", "Arch Angel", "Chakadan", "Starboy Catom",
            "DJ Nightsky",
        ]:
            assert expected in names, f"missing creator {expected}"
        # Burn Notice: Hood Associates + Shug White purged per Sovereign decree
        assert "The Hood Associates" not in names, "Hood Associates must remain purged (Burn Notice 2026-04-21)"
        assert "Shug White" not in names, "Shug White replaced by Hustler Haberdashery LLC (Rebrand 2026-04-21)"


# ── Iteration 4 · Council / Bond / I2E / Overclock / Referral / TREK ──────────
import re


def _register(session, prefix="it4"):
    email = f"{prefix}_{uuid.uuid4().hex[:8]}@flixx.engine"
    r = session.post(f"{API}/auth/register", json={"email": email, "password": "passw0rd123"})
    assert r.status_code == 200, r.text
    token = r.json()["access_token"]
    return email, token, {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


class TestCouncilBond:
    def test_council_endpoint(self, session):
        r = session.get(f"{API}/council")
        assert r.status_code == 200
        d = r.json()
        assert "council" in d and "bond" in d
        ids = [c["id"] for c in d["council"]]
        assert set(ids) == {"SOLOMON", "ZEUS", "MERCURY"}
        # bond inline
        assert d["bond"]["guarantee_usd"] == 15_570_000_000
        assert d["bond"]["btc_anchor_units"] == 217_303

    def test_sovereign_bond(self, session):
        r = session.get(f"{API}/sovereign/bond")
        assert r.status_code == 200
        d = r.json()
        assert d["guarantee_usd"] == 15_570_000_000
        assert d["btc_anchor_units"] == 217_303
        assert "15.57B" in d["label"]


class TestSectorsTrek:
    def test_sectors_has_trek(self, session):
        r = session.get(f"{API}/content/sectors")
        assert r.status_code == 200
        d = r.json()
        ids = [s["id"] for s in d["sectors"]]
        assert "TREK" in ids
        assert "CARLIN" in ids
        assert "STAR_WARS" in ids
        trek = next(s for s in d["sectors"] if s["id"] == "TREK")
        assert trek["earn_bonus"] == 1.2


class TestI2ECredit:
    def test_like_credits_one(self, session):
        _, _, h = _register(session, "i2e")
        r = requests.post(f"{API}/i2e/credit", headers=h, json={"action": "like", "target": "DFX_PARTNERSHIP"})
        assert r.status_code == 200
        d = r.json()
        assert d["credited"] == 1
        assert d["i2e_today"] == 1
        assert d["i2e_cap"] == 5

    def test_share_credits_two(self, session):
        _, _, h = _register(session, "i2e")
        r = requests.post(f"{API}/i2e/credit", headers=h, json={"action": "share", "target": "X"})
        assert r.status_code == 200
        assert r.json()["credited"] == 2

    def test_survey_credits_three(self, session):
        _, _, h = _register(session, "i2e")
        r = requests.post(f"{API}/i2e/credit", headers=h, json={"action": "survey", "target": "X"})
        assert r.status_code == 200
        assert r.json()["credited"] == 3

    def test_invalid_action_400(self, session):
        _, _, h = _register(session, "i2e")
        r = requests.post(f"{API}/i2e/credit", headers=h, json={"action": "bogus", "target": "X"})
        assert r.status_code == 400

    def test_i2e_daily_cap(self, session):
        _, _, h = _register(session, "i2e")
        # survey(3) + share(2) = 5 -> cap reached; next returns credited=0
        assert requests.post(f"{API}/i2e/credit", headers=h, json={"action": "survey", "target": "X"}).json()["credited"] == 3
        assert requests.post(f"{API}/i2e/credit", headers=h, json={"action": "share", "target": "X"}).json()["credited"] == 2
        r = requests.post(f"{API}/i2e/credit", headers=h, json={"action": "like", "target": "X"})
        assert r.status_code == 200
        d = r.json()
        assert d["credited"] == 0
        assert d["reason"] == "I2E_DAILY_CAP_REACHED"


class TestOverclock:
    def test_first_call_activates(self, session):
        _, _, h = _register(session, "oc")
        r = requests.post(f"{API}/sznx/overclock", headers=h, json={})
        assert r.status_code == 200
        d = r.json()
        assert d["activated"] is True
        assert d["multiplier"] == 2
        assert d["duration_sec"] == 60

    def test_cooldown_blocks_second_call(self, session):
        _, _, h = _register(session, "oc")
        r1 = requests.post(f"{API}/sznx/overclock", headers=h, json={})
        assert r1.json()["activated"] is True
        r2 = requests.post(f"{API}/sznx/overclock", headers=h, json={})
        assert r2.status_code == 200
        d = r2.json()
        assert d["activated"] is False
        assert d["reason"] == "COOLDOWN"
        assert d["next_available_in_sec"] > 0

    def test_status_returns_flags(self, session):
        _, _, h = _register(session, "oc")
        requests.post(f"{API}/sznx/overclock", headers=h, json={})
        r = requests.get(f"{API}/sznx/overclock/status", headers=h)
        assert r.status_code == 200
        d = r.json()
        assert d["active"] is True
        assert d["remaining_sec"] > 0
        assert d["cooldown_remaining_sec"] > 0
        assert d["multiplier"] == 2

    def test_watch_ping_multiplier_during_overclock(self, session):
        _, _, h = _register(session, "ocping")
        r = requests.post(f"{API}/sznx/overclock", headers=h, json={})
        assert r.json()["activated"] is True
        p = requests.post(f"{API}/sznx/watch-ping", headers=h,
                          json={"content_id": "oc-1", "module": "SZNXPromoPlayer"})
        assert p.status_code == 200
        d = p.json()
        assert d["multiplier"] == 2
        assert d["credited"] == 2


class TestReferral:
    CODE_RE = re.compile(r"^SZN-2674-[A-F0-9]{8}$")

    def test_referral_info_format(self, session):
        _, _, h = _register(session, "ref")
        r = requests.get(f"{API}/referral", headers=h)
        assert r.status_code == 200
        d = r.json()
        assert self.CODE_RE.match(d["referral_code"]), d["referral_code"]
        assert d["share_url"].endswith(d["referral_code"])
        assert d["lifetime_pct"] == 1
        assert d["total_referrals"] == 0
        assert d["lifetime_commission_sznx"] == 0

    def test_referral_credit_1pct(self, session):
        # referrer
        _, _, hA = _register(session, "refA")
        infoA = requests.get(f"{API}/referral", headers=hA).json()
        codeA = infoA["referral_code"]
        # referee
        _, _, hB = _register(session, "refB")
        # referee earns 200 SZN via activity -> referrer gets max(1, floor(200*0.01))=2
        r = requests.post(f"{API}/referral/credit", headers=hB,
                          json={"referrer_code": codeA, "activity_amount": 200})
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["credited_to_referrer"] == 2

        # verify referrer's info updated
        info2 = requests.get(f"{API}/referral", headers=hA).json()
        assert info2["total_referrals"] == 1
        assert info2["lifetime_commission_sznx"] == 2

    def test_referral_credit_min_one(self, session):
        _, _, hA = _register(session, "refA")
        codeA = requests.get(f"{API}/referral", headers=hA).json()["referral_code"]
        _, _, hB = _register(session, "refB")
        # activity amount 10 -> floor(10*0.01)=0 -> max(1,0)=1
        r = requests.post(f"{API}/referral/credit", headers=hB,
                          json={"referrer_code": codeA, "activity_amount": 10})
        assert r.status_code == 200
        assert r.json()["credited_to_referrer"] == 1
