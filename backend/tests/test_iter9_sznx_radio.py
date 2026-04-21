"""Iteration 9 · SZNX Radio (Listen-to-Earn) backend tests.

Covers:
- POST /api/sznx/radio-ping without auth → 401.
- POST /api/sznx/radio-ping with auth → credits 1 SZN + ledger entry w/ track metadata.
- Shared W2E daily cap between /sznx/watch-ping and /sznx/radio-ping.
- Daily cap (20) enforcement — skipped when sovereign counter is already ≥19.
"""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/") or pytest.fail(
    "REACT_APP_BACKEND_URL not set"
)
ADMIN_EMAIL = "sovereign@flixx.engine"
ADMIN_PASS = "FLIXX2674"


@pytest.fixture(scope="session")
def api_client():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def admin_token(api_client):
    r = api_client.post(
        f"{BASE_URL}/api/auth/login",
        json={"email": ADMIN_EMAIL, "password": ADMIN_PASS},
    )
    if r.status_code != 200:
        pytest.skip(f"Admin login failed: {r.status_code} {r.text}")
    return r.json().get("access_token") or r.json().get("token")


@pytest.fixture(scope="session")
def admin_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}


@pytest.fixture(scope="session")
def fresh_user(api_client):
    """Register a fresh account for bucket-cap isolation."""
    email = f"TEST_radio_{uuid.uuid4().hex[:8]}@flixx.engine"
    pw = "FlixxTest!2674"
    reg = api_client.post(
        f"{BASE_URL}/api/auth/register",
        json={"email": email, "password": pw, "name": "Radio Test"},
    )
    if reg.status_code not in (200, 201):
        pytest.skip(f"Register failed: {reg.status_code} {reg.text}")
    login = api_client.post(
        f"{BASE_URL}/api/auth/login", json={"email": email, "password": pw}
    )
    token = login.json().get("access_token") or login.json().get("token")
    return {"email": email, "token": token, "headers": {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}}


# ───────────────── 1. Unauth should 401 ─────────────────
def test_radio_ping_unauth_returns_401():
    r = requests.post(
        f"{BASE_URL}/api/sznx/radio-ping",
        json={"track_id": "x", "track_title": "x", "track_artist": "x"},
    )
    assert r.status_code == 401, f"expected 401, got {r.status_code} · {r.text}"


# ───────────────── 2. Authed ping credits + ledger entry ─────────────────
def test_radio_ping_authed_credits_and_ledger(fresh_user):
    track = {
        "track_id": f"TEST_track_{uuid.uuid4().hex[:6]}",
        "track_title": "TEST_Trenches to Throne",
        "track_artist": "TEST_Shug White",
    }
    r = requests.post(
        f"{BASE_URL}/api/sznx/radio-ping", json=track, headers=fresh_user["headers"]
    )
    assert r.status_code == 200, f"{r.status_code} · {r.text}"
    body = r.json()
    assert body["credited"] == 1
    assert body["daily_cap"] == 20
    assert body["reason"] == "LISTEN_TO_EARN"
    assert "entry_id" in body and "daily_earned" in body

    # Verify ledger persistence
    led = requests.get(f"{BASE_URL}/api/sznx/ledger", headers=fresh_user["headers"])
    assert led.status_code == 200
    entries = led.json().get("entries", [])
    l2e = [e for e in entries if e.get("reason") == "LISTEN_TO_EARN"]
    assert l2e, "no LISTEN_TO_EARN entry in ledger"
    top = l2e[0]
    assert top["track_id"] == track["track_id"]
    assert top["track_title"] == track["track_title"]
    assert top["track_artist"] == track["track_artist"]
    assert top["amount"] == 1


# ───────────────── 3. Shared bucket between W2E + L2E ─────────────────
def test_shared_bucket_between_watch_and_radio(fresh_user):
    """After one radio-ping, one watch-ping should draw from the SAME W2E bucket
    so the daily_earned counter advances together (radio + watch) ≤ 20."""
    # One radio
    r1 = requests.post(
        f"{BASE_URL}/api/sznx/radio-ping",
        json={"track_id": "T1", "track_title": "T1", "track_artist": "A1"},
        headers=fresh_user["headers"],
    )
    assert r1.status_code == 200
    after_radio = r1.json()["daily_earned"]

    # One watch
    r2 = requests.post(
        f"{BASE_URL}/api/sznx/watch-ping",
        json={"content_id": "TEST_CONTENT", "module": "TEST"},
        headers=fresh_user["headers"],
    )
    assert r2.status_code == 200
    after_watch = r2.json()["daily_earned"]

    # Shared bucket → watch must be strictly > after_radio
    assert after_watch > after_radio, (
        f"shared bucket broken · radio→{after_radio} watch→{after_watch}"
    )
    assert after_watch == after_radio + 1


# ───────────────── 4. Daily cap 20 enforced (context-aware) ─────────────────
def test_daily_cap_enforcement(fresh_user):
    """Fire radio-pings until we observe DAILY_CAP_REACHED on a fresh user.
    Fresh user already used 2 pings in previous tests (1 radio + 1 watch). So 18 more
    should credit and the 19th additional call should return credited:0."""
    # Check current balance
    bal = requests.get(f"{BASE_URL}/api/sznx/balance", headers=fresh_user["headers"])
    assert bal.status_code == 200
    daily_now = bal.json().get("daily_earned", 0)
    remaining = 20 - daily_now
    if remaining <= 0:
        pytest.skip(f"user already at cap: {daily_now}")

    credited_count = 0
    last = None
    for _ in range(remaining):
        r = requests.post(
            f"{BASE_URL}/api/sznx/radio-ping",
            json={"track_id": "CAP", "track_title": "CAP", "track_artist": "CAP"},
            headers=fresh_user["headers"],
        )
        assert r.status_code == 200
        b = r.json()
        last = b
        if b.get("credited", 0) > 0:
            credited_count += b["credited"]
    # Now we should be at or near cap; next call must report cap reached
    r_over = requests.post(
        f"{BASE_URL}/api/sznx/radio-ping",
        json={"track_id": "OVER", "track_title": "OVER", "track_artist": "OVER"},
        headers=fresh_user["headers"],
    )
    assert r_over.status_code == 200
    over = r_over.json()
    assert over["credited"] == 0
    assert over["reason"] == "DAILY_CAP_REACHED"
    assert over["daily_earned"] == 20
    assert last is not None
