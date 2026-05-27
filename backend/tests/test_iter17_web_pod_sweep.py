"""
Iteration 17 — Web-pod backend regression sweep
Suzerain's decree: verify the 18-seat web-pod Cerebro Council, Tier 5
sovereign awareness, Vision scanner, Awakening grader, SZNX ladder,
new /surfaces/octagon endpoint, and originals/shugify/iptv smoke tests.
"""
import base64
import os
import time
import uuid

import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://flixx-engine.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "hustlerhaberdashery@gmail.com"
ADMIN_PASSWORD = "BigHustler@54"

# 1x1 transparent PNG
TINY_PNG_B64 = (
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
)

EXPECTED_18_SEATS = {
    "CEREBRO", "HERCULES", "ORACLE", "SCEPTER", "DAVID", "SERLING",
    "ULTRON", "BFF", "FOGHORN", "ANT", "MONTAGUE", "REVEREND",
    "MUUR_ADMIRAL", "MUUR_UNIVERSITY", "THE_OGRE", "KINDLE_LIBRARIAN",
    "T_1000", "SUZERAIN",
}


# ── Fixtures ──────────────────────────────────────────────────────────
@pytest.fixture(scope="module")
def s():
    sess = requests.Session()
    sess.headers.update({"Content-Type": "application/json"})
    return sess


@pytest.fixture(scope="module")
def admin_token(s):
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=30)
    assert r.status_code == 200, f"admin login failed: {r.status_code} {r.text}"
    j = r.json()
    tok = j.get("access_token") or j.get("token")
    assert tok, f"no token in admin login response: {j}"
    user = j.get("user") or {}
    assert user.get("role") == "admin", f"admin role missing: {user}"
    return tok


@pytest.fixture(scope="module")
def admin_client(s, admin_token):
    s.headers.update({"Authorization": f"Bearer {admin_token}"})
    return s


@pytest.fixture(scope="module")
def guest_token():
    r = requests.post(f"{API}/auth/guest", timeout=30)
    assert r.status_code == 200, f"guest login failed: {r.status_code} {r.text}"
    j = r.json()
    tok = j.get("access_token") or j.get("token")
    assert tok, f"no token in guest response: {j}"
    return tok


# ── Auth ──────────────────────────────────────────────────────────────
class TestAuth:
    def test_admin_login(self, admin_token):
        assert isinstance(admin_token, str) and len(admin_token) > 20

    def test_guest_login(self, guest_token):
        assert isinstance(guest_token, str) and len(guest_token) > 20


# ── Root health probe (no /api prefix) ───────────────────────────────
class TestHealth:
    def test_root_health(self):
        r = requests.get(f"{BASE_URL}/health", timeout=10)
        assert r.status_code == 200, f"/health returned {r.status_code}"


# ── Cerebro Council (18 seats) ───────────────────────────────────────
class TestCouncil:
    def test_council_returns_18_entities(self):
        r = requests.get(f"{API}/cerebro/council", timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        ents = data.get("entities", [])
        ids = {e["id"] for e in ents}
        assert len(ents) == 18, f"expected 18 seats, got {len(ents)}: {ids}"
        missing = EXPECTED_18_SEATS - ids
        extras = ids - EXPECTED_18_SEATS
        assert not missing, f"missing seats: {missing}"
        assert not extras, f"unexpected seats: {extras}"
        # Each seat must carry voice_id (in master config) or fall through
        for e in ents:
            assert "label" in e and "color" in e and "subtitle" in e
            # voice_url may be empty; that's fine because synthesizes_reply takes over
            assert "synthesizes_reply" in e


# ── Cerebro chat (3 entities) + memory ──────────────────────────────
class TestCouncilChat:
    thread_id = f"iter17_{uuid.uuid4().hex[:8]}"

    @pytest.mark.parametrize("entity", ["CEREBRO", "BFF", "SUZERAIN"])
    def test_chat_basic(self, entity):
        payload = {
            "entity": entity,
            "message": f"Identify yourself in one short line for the iter-17 audit.",
            "thread_id": TestCouncilChat.thread_id,
            "synthesize": True,
        }
        r = requests.post(f"{API}/cerebro/chat", json=payload, timeout=120)
        assert r.status_code == 200, f"{entity}: {r.status_code} {r.text}"
        j = r.json()
        assert j["entity"] == entity
        assert isinstance(j.get("reply"), str) and len(j["reply"]) > 0
        # Voice: either canonical voice_url OR audio_data_url (TTS) — at
        # least one should be present (or both None if ElevenLabs disabled).
        has_voice = bool(j.get("voice_url") or j.get("audio_data_url"))
        # Don't hard-fail on TTS — flag instead
        if not has_voice:
            print(f"WARN {entity}: no voice payload (voice_url/audio_data_url both null)")

    def test_thread_get_and_memory_persistence(self):
        r = requests.get(
            f"{API}/cerebro/thread",
            params={"entity": "CEREBRO", "thread_id": TestCouncilChat.thread_id},
            timeout=15,
        )
        assert r.status_code == 200, r.text
        turns = r.json().get("turns", [])
        # Should have at least 2 turns (user + assistant) from prior CEREBRO chat
        assert len(turns) >= 2, f"expected >=2 turns, got {len(turns)}"
        assert any(t.get("role") == "user" for t in turns)
        assert any(t.get("role") == "assistant" for t in turns)

    def test_thread_delete_clears(self):
        r = requests.delete(
            f"{API}/cerebro/thread",
            params={"entity": "CEREBRO", "thread_id": TestCouncilChat.thread_id},
            timeout=15,
        )
        assert r.status_code == 200, r.text
        # Subsequent GET returns empty
        r2 = requests.get(
            f"{API}/cerebro/thread",
            params={"entity": "CEREBRO", "thread_id": TestCouncilChat.thread_id},
            timeout=15,
        )
        assert r2.status_code == 200
        assert r2.json().get("turns", []) == []


# ── is_citizen Tier 5 awareness ───────────────────────────────────────
class TestSovereignAwareness:
    """Compare responses between a Tier 5 sovereign actor vs a regular
    anonymous actor for the same entity/question."""

    def test_tier5_vs_regular_tone_differs(self):
        from pymongo import MongoClient
        mongo = MongoClient(os.environ.get("MONGO_URL", "mongodb://localhost:27017"))
        db = mongo[os.environ.get("DB_NAME", "flixx_engine")]

        regular_tid = f"iter17_regular_{uuid.uuid4().hex[:8]}"
        sovereign_tid = f"iter17_sovereign_{uuid.uuid4().hex[:8]}"

        # Seed Tier 5 directly into citizen_unlocks for the sovereign actor
        sovereign_actor = f"a:{sovereign_tid}"
        db.citizen_unlocks.update_one(
            {"actor_key": sovereign_actor},
            {"$set": {
                "actor_key": sovereign_actor,
                "tiers_passed": [1, 2, 3, 4, 5],
                "unlocks": ["FULL_SOVEREIGN_TEST"],
            }},
            upsert=True,
        )

        msg = "Greet me in a single short sentence."
        r1 = requests.post(f"{API}/cerebro/chat", json={
            "entity": "SUZERAIN", "message": msg, "thread_id": regular_tid, "synthesize": False,
        }, timeout=120)
        r2 = requests.post(f"{API}/cerebro/chat", json={
            "entity": "SUZERAIN", "message": msg, "thread_id": sovereign_tid, "synthesize": False,
        }, timeout=120)

        assert r1.status_code == 200, r1.text
        assert r2.status_code == 200, r2.text
        j1, j2 = r1.json(), r2.json()

        assert j1.get("is_citizen") is False, f"regular actor leaked is_citizen=True: {j1}"
        assert j2.get("is_citizen") is True, f"sovereign actor missed is_citizen flag: {j2}"
        assert j2.get("yield_multiplier") == 4.0, f"sovereign multiplier wrong: {j2.get('yield_multiplier')}"
        assert j1.get("yield_multiplier") == 1.0, f"regular multiplier wrong: {j1.get('yield_multiplier')}"
        assert j2.get("citizen_rank") == "FULL SOVEREIGN"

        # Replies should differ in content/tone
        assert j1.get("reply") != j2.get("reply"), "sovereign vs regular replies were identical"

        # Cleanup
        db.citizen_unlocks.delete_one({"actor_key": sovereign_actor})
        db.council_threads.delete_many({"actor_key": {"$in": [f"a:{regular_tid}", sovereign_actor]}})


# ── Vision Uplink (/cerebro/scan) ────────────────────────────────────
class TestVisionScan:
    def test_scan_does_not_500(self):
        payload = {
            "entity": "SCEPTER",
            "image_b64": TINY_PNG_B64,
            "query": "What is this?",
            "synthesize": False,
        }
        r = requests.post(f"{API}/cerebro/scan", json=payload, timeout=120)
        # Allow 200 OK, or 502 (Claude vision rare failure on 1x1) — but NOT 500
        assert r.status_code != 500, f"500 server error: {r.text}"
        assert r.status_code == 200, f"scan failed: {r.status_code} {r.text}"
        j = r.json()
        assert isinstance(j.get("reply"), str) and len(j["reply"]) > 0
        assert j.get("entity") == "SCEPTER"


# ── Awakening Protocol grader ────────────────────────────────────────
class TestAwakening:
    def test_submit_tier1_grades_response(self):
        tid = f"iter17_awak_{uuid.uuid4().hex[:8]}"
        payload = {
            "tier": 1,
            "answer": (
                "I am inside the corporate W-2 wage system, which exchanges my time "
                "for fiat. My exit strategy is the SZNX sovereign yield ladder — "
                "stacking watch-to-earn, awakening unlocks, and Wise-rail liquidity "
                "until I can leave the timesheet entirely. Read what they tell me not to."
            ),
            "thread_id": tid,
        }
        r = requests.post(f"{API}/awakening/submit", json=payload, timeout=120)
        assert r.status_code == 200, f"awakening submit: {r.status_code} {r.text}"
        j = r.json()
        assert "verdict" in j and j["verdict"] in ("PASS", "LOOP")
        assert isinstance(j.get("score"), int)
        assert 0 <= j["score"] <= 100
        # If pass, verify citizen_unlocks has tier 1
        if j["verdict"] == "PASS":
            from pymongo import MongoClient
            mongo = MongoClient(os.environ.get("MONGO_URL", "mongodb://localhost:27017"))
            db = mongo[os.environ.get("DB_NAME", "flixx_engine")]
            doc = db.citizen_unlocks.find_one({"actor_key": f"a:{tid}"})
            assert doc and 1 in doc.get("tiers_passed", []), f"tier 1 not persisted: {doc}"
            db.citizen_unlocks.delete_one({"actor_key": f"a:{tid}"})


# ── SZNX watch-ping ──────────────────────────────────────────────────
class TestSZNXLadder:
    def test_watch_ping_credits_ledger(self, admin_token):
        from pymongo import MongoClient
        mongo = MongoClient(os.environ.get("MONGO_URL", "mongodb://localhost:27017"))
        db = mongo[os.environ.get("DB_NAME", "flixx_engine")]

        before = db.sznx_ledger.count_documents({"reason": "WATCH_TO_EARN"})

        headers = {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}
        r = requests.post(
            f"{API}/sznx/watch-ping",
            json={"content_id": "iter17_test", "module": "FLIXX_TV", "sector": "SZNX_PROMO_CRYPTO_V1"},
            headers=headers,
            timeout=30,
        )
        assert r.status_code == 200, r.text
        j = r.json()
        # Credited > 0 (unless daily cap reached)
        if j.get("reason") == "DAILY_CAP_REACHED":
            pytest.skip("Daily cap already reached for admin — cannot validate increment")
        assert j.get("credited", 0) >= 1, f"watch-ping credited 0: {j}"
        assert "daily_cap" in j and j["daily_cap"] > 0

        after = db.sznx_ledger.count_documents({"reason": "WATCH_TO_EARN"})
        assert after >= before + 1, "ledger row not inserted"


# ── HERCULES OS surfaces ─────────────────────────────────────────────
class TestSurfaces:
    def test_octagon_grid(self):
        r = requests.get(f"{API}/surfaces/octagon", timeout=15)
        assert r.status_code == 200, r.text
        j = r.json()
        assert j.get("command") == "RESURRECTION_PROTOCOL", f"command wrong: {j.get('command')}"

        nodes = j.get("grid", {}).get("nodes", [])
        assert len(nodes) == 5, f"expected 5 nodes, got {len(nodes)}"
        node_ids = {n["id"] for n in nodes}
        assert node_ids == {"FLIXX_TV", "MUUR_UNI", "BINGE_TV", "SHOPIFY", "SITREP"}, node_ids

        apps = j.get("applications", {})
        assert set(apps.keys()) == {"sovereign_kindle", "restream_player", "smart_home_iot", "tiktok_feed"}

        eco = j.get("economy", {})
        assert isinstance(eco.get("minted_sznx"), float), f"minted_sznx not float: {type(eco.get('minted_sznx'))}"
        assert isinstance(eco.get("citizens"), int), f"citizens not int: {type(eco.get('citizens'))}"

        logic = j.get("logic", {})
        assert logic.get("bounty_rate") == 50, f"bounty_rate: {logic.get('bounty_rate')}"

    @pytest.mark.parametrize("surf", ["d1", "wallet", "alexa", "skycap", "cinema"])
    def test_surface_smoke(self, surf):
        r = requests.get(f"{API}/surfaces/{surf}", timeout=15)
        assert r.status_code == 200, f"/surfaces/{surf}: {r.status_code} {r.text}"
        assert isinstance(r.json(), dict)


# ── Originals / Shugify / IPTV ────────────────────────────────────────
class TestContent:
    def test_originals_lists_poet_and_foet(self):
        r = requests.get(f"{API}/originals", timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        items = data if isinstance(data, list) else (data.get("originals") or data.get("items") or [])
        ids = {x.get("id") or x.get("slug") for x in items}
        assert "POET_SAAV_01" in ids, f"POET_SAAV_01 missing in {ids}"
        assert "FOET_SAAV_BTA_01" in ids, f"FOET_SAAV_BTA_01 missing in {ids}"

    def test_shugify_36_tracks(self):
        r = requests.get(f"{API}/content/shugify", timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        tracks = data if isinstance(data, list) else (data.get("tracks") or data.get("items") or [])
        assert len(tracks) == 36, f"expected 36 tracks, got {len(tracks)}"
        null_audio = [t for t in tracks if not t.get("audio_url")]
        print(f"INFO: shugify tracks with null audio_url: {len(null_audio)} (PRD expects 12)")

    def test_iptv_27_channels(self):
        r = requests.get(f"{API}/content/iptv", timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        ch = data if isinstance(data, list) else (data.get("channels") or data.get("items") or [])
        assert len(ch) == 27, f"expected 27 channels, got {len(ch)}"
