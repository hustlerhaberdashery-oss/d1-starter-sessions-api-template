"""
Iteration 18 — Sovereign Stack Automation
Tests for SHUG WHITESHOW M3U, TikTok Zapier feed, CEREBRO news,
and Commercial interstitials.
"""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://flixx-engine.preview.emergentagent.com").rstrip("/")
ADMIN_EMAIL = "hustlerhaberdashery@gmail.com"
ADMIN_PASSWORD = "BigHustler@54"


@pytest.fixture(scope="module")
def api():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def admin_token(api):
    r = api.post(f"{BASE_URL}/api/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    if r.status_code != 200:
        pytest.skip(f"Admin login failed: {r.status_code} {r.text[:200]}")
    data = r.json()
    return data.get("token") or data.get("access_token") or data.get("jwt")


@pytest.fixture(scope="module")
def admin_headers(admin_token):
    if not admin_token:
        pytest.skip("No admin token")
    return {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}


# ── SHUG WHITESHOW M3U ─────────────────────────────────────────────
class TestShugWhiteshow:
    def test_items_endpoint(self, api):
        r = api.get(f"{BASE_URL}/api/shug-whiteshow/items")
        assert r.status_code == 200
        d = r.json()
        assert d["library"] == "SHUG WHITESHOW"
        assert "count" in d and "items" in d
        assert isinstance(d["items"], list)

    def test_playlist_m3u(self, api):
        r = api.get(f"{BASE_URL}/api/shug-whiteshow/playlist.m3u8")
        assert r.status_code == 200
        body = r.text
        assert body.startswith("#EXTM3U"), f"M3U does not start with #EXTM3U: {body[:80]}"
        assert "SHUG WHITESHOW" in body

    def test_ingest_admin_persists(self, api, admin_headers):
        title = f"TEST_artifact_{uuid.uuid4().hex[:8]}"
        url = f"smb://oracle/F/TEST/{uuid.uuid4().hex[:6]}.mkv"
        payload = {"artifacts": [{"title": title, "url": url, "group": "TEST_GROUP"}]}
        r = requests.post(f"{BASE_URL}/api/shug-whiteshow/ingest", headers=admin_headers, json=payload)
        assert r.status_code == 200, r.text
        assert r.json().get("ok") is True
        assert r.json().get("added") == 1

        # Verify persisted via items
        items_r = api.get(f"{BASE_URL}/api/shug-whiteshow/items")
        titles = [it.get("title") for it in items_r.json().get("items", [])]
        assert title in titles, "Ingested artifact not present in /items"

        # Verify shows in M3U
        m3u = api.get(f"{BASE_URL}/api/shug-whiteshow/playlist.m3u8").text
        assert title in m3u, "Artifact title missing from M3U body"

    def test_ingest_non_admin_403(self, api):
        # No auth token at all → expect 401/403
        r = requests.post(
            f"{BASE_URL}/api/shug-whiteshow/ingest",
            json={"artifacts": [{"title": "TEST_unauthed", "url": "x://y"}]},
            headers={"Content-Type": "application/json"},
        )
        assert r.status_code in (401, 403), f"Expected 401/403, got {r.status_code}"


# ── TikTok Zapier feed ─────────────────────────────────────────────
class TestTikTokFeed:
    def test_handles_roster(self, api):
        r = api.get(f"{BASE_URL}/api/tiktok/feed/handles")
        assert r.status_code == 200
        d = r.json()
        assert d["count"] == 6
        handles = {h["handle"] for h in d["roster"]}
        for expected in ["suzerain.online", "hustlerhaberdashery", "shugwhite45",
                         "nationofvoider", "hustlehab", "platinum_law_of_heaven"]:
            assert expected in handles, f"Missing handle: {expected}"
        banned = {h["handle"] for h in d["roster"] if h.get("banned")}
        assert "hustlehab" in banned and "platinum_law_of_heaven" in banned

    def test_zapier_ingest_and_feed(self, api):
        vid = f"TEST_VID_{uuid.uuid4().hex[:10]}"
        payload = {
            "handle": "suzerain.online",
            "video_id": vid,
            "video_url": f"https://www.tiktok.com/@suzerain.online/video/{vid}",
            "caption": "TEST · Sovereign signal",
            "poster": "https://example.com/poster.jpg",
            "likes": 1337,
            "views": 42000,
        }
        r = api.post(f"{BASE_URL}/api/tiktok/zapier", json=payload)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["ok"] is True
        assert body["duplicate"] is False

        # Duplicate — same video_id
        r2 = api.post(f"{BASE_URL}/api/tiktok/zapier", json=payload)
        assert r2.status_code == 200
        assert r2.json()["duplicate"] is True

        # Feed contains the new post
        feed = api.get(f"{BASE_URL}/api/tiktok/feed?limit=50")
        assert feed.status_code == 200
        fd = feed.json()
        assert "zapier_configured" in fd
        assert isinstance(fd["roster"], list) and len(fd["roster"]) == 6
        ids = [p.get("video_id") for p in fd["items"]]
        assert vid in ids


# ── CEREBRO News Bureau ────────────────────────────────────────────
class TestCerebroNews:
    def test_health(self, api):
        r = api.get(f"{BASE_URL}/api/news/cerebro/health")
        assert r.status_code == 200
        d = r.json()
        assert "scheduler_interval_hours" in d
        assert "wordpress_configured" in d
        assert "llm_configured" in d

    def test_list_drafts(self, api):
        r = api.get(f"{BASE_URL}/api/news/cerebro?limit=5")
        assert r.status_code == 200
        d = r.json()
        assert "items" in d and isinstance(d["items"], list)
        # If items exist, verify desc order by created_at
        items = d["items"]
        if len(items) >= 2:
            for a, b in zip(items, items[1:]):
                if a.get("created_at") and b.get("created_at"):
                    assert a["created_at"] >= b["created_at"], "Drafts not desc by created_at"

    def test_draft_news_admin(self, admin_headers):
        # Costs ~$0.01 in Claude tokens — single positive case
        payload = {"topic": "TEST · sovereign frequency check", "publish_to_wordpress": False}
        r = requests.post(
            f"{BASE_URL}/api/cerebro/draft-news",
            headers=admin_headers,
            json=payload,
            timeout=60,
        )
        assert r.status_code == 200, f"draft-news failed: {r.status_code} {r.text[:300]}"
        d = r.json()
        assert d.get("ok") is True
        draft = d.get("draft", {})
        assert "body" in draft
        assert len(draft["body"]) > 200, f"Draft body too short: {len(draft['body'])} chars"


# ── Commercials Bureau ─────────────────────────────────────────────
class TestCommercials:
    def test_queue_default(self, api):
        r = api.get(f"{BASE_URL}/api/commercials/queue?count=3&seed=0")
        assert r.status_code == 200
        d = r.json()
        assert d["count"] == 3
        assert len(d["queue"]) == 3
        labels = []
        for c in d["queue"]:
            assert "qr" in c
            assert "label" in c["qr"] and "url" in c["qr"] and "png" in c["qr"]
            assert c["qr"]["png"].startswith("/api/qr/singularity.png?url=")
            labels.append(c["qr"]["label"])
        # Rotating — 3 different labels
        assert len(set(labels)) == 3, f"QR labels not rotating: {labels}"

    def test_targets(self, api):
        r = api.get(f"{BASE_URL}/api/commercials/targets")
        assert r.status_code == 200
        d = r.json()
        assert d["count"] == 17
        assert len(d["targets"]) == 17
        for t in d["targets"]:
            assert "label" in t and "url" in t
