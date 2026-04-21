"""Iter 12 · Sovereign Vigil · Dead Man's Switch
Tests POST /api/vigil/sos (anon + auth) and GET /api/vigil/incidents."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://flixx-engine.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "sovereign@flixx.engine"
ADMIN_PASSWORD = "FLIXX2674"


@pytest.fixture(scope="module")
def admin_token():
    r = requests.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}, timeout=15)
    if r.status_code != 200:
        pytest.skip(f"Admin login failed: {r.status_code} {r.text}")
    return r.json().get("access_token") or r.json().get("token")


@pytest.fixture(scope="module")
def second_user_token():
    # Register/login a non-admin test user
    email = f"TEST_vigil_{uuid.uuid4().hex[:8]}@example.com"
    password = "VigilTest!2026"
    reg = requests.post(f"{API}/auth/register", json={"email": email, "password": password, "name": "Vigil Tester"}, timeout=15)
    if reg.status_code not in (200, 201):
        # maybe already exists — try login
        login = requests.post(f"{API}/auth/login", json={"email": email, "password": password}, timeout=15)
        if login.status_code != 200:
            pytest.skip(f"Register+login failed: {reg.status_code}/{login.status_code}")
        return login.json().get("access_token") or login.json().get("token")
    return reg.json().get("access_token") or reg.json().get("token")


# ── POST /api/vigil/sos — anonymous ──
class TestVigilSOSAnon:
    def test_anon_sos_returns_200_with_dispatch_id(self):
        payload = {"lat": 1.23, "lng": 4.56, "threat_level": "RED", "note": "test-anon"}
        r = requests.post(f"{API}/vigil/sos", json=payload, timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["status"] == "RECEIVED"
        assert "dispatch_id" in data and isinstance(data["dispatch_id"], str) and len(data["dispatch_id"]) > 10
        # uuid shape
        uuid.UUID(data["dispatch_id"])
        assert data["channels_attempted"] == []
        assert data["authenticated"] is False

    def test_anon_sos_empty_body_still_200(self):
        r = requests.post(f"{API}/vigil/sos", json={}, timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["status"] == "RECEIVED"
        assert data["authenticated"] is False
        uuid.UUID(data["dispatch_id"])

    def test_anon_sos_never_returns_401(self):
        # Malformed / missing fields must still succeed (dead man's switch reliability)
        r = requests.post(f"{API}/vigil/sos", json={"lat": None, "lng": None}, timeout=15)
        assert r.status_code != 401
        assert r.status_code == 200

    def test_anon_sos_invalid_bearer_still_200_anonymous(self):
        headers = {"Authorization": "Bearer not.a.real.token"}
        r = requests.post(f"{API}/vigil/sos", json={"lat": 1.0, "lng": 2.0}, headers=headers, timeout=15)
        assert r.status_code == 200
        assert r.json()["authenticated"] is False


# ── POST /api/vigil/sos — authenticated ──
class TestVigilSOSAuthenticated:
    def test_authed_sos_sets_authenticated_true_and_persists_user(self, admin_token):
        headers = {"Authorization": f"Bearer {admin_token}"}
        note = f"TEST_auth_{uuid.uuid4().hex[:6]}"
        payload = {"lat": 10.11, "lng": 20.22, "accuracy": 5.0, "threat_level": "RED", "note": note}
        r = requests.post(f"{API}/vigil/sos", json=payload, headers=headers, timeout=15)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["authenticated"] is True
        dispatch_id = data["dispatch_id"]
        uuid.UUID(dispatch_id)
        # Verify persisted via GET /api/vigil/incidents
        list_r = requests.get(f"{API}/vigil/incidents", headers=headers, timeout=15)
        assert list_r.status_code == 200
        incidents = list_r.json()["incidents"]
        match = next((i for i in incidents if i.get("dispatch_id") == dispatch_id), None)
        assert match is not None, "Incident not found in DB via GET"
        # Required fields per spec
        for k in ["id", "dispatch_id", "user_id", "user_email", "lat", "lng", "accuracy",
                  "threat_level", "note", "iso_time", "client_ip", "user_agent"]:
            assert k in match, f"Missing field {k} in incident row"
        assert match["id"] == match["dispatch_id"]
        assert match["user_email"] == ADMIN_EMAIL
        assert match["user_id"] is not None
        assert match["note"] == note
        assert match["threat_level"] == "RED"
        assert abs((match["lat"] or 0) - 10.11) < 1e-6
        assert abs((match["lng"] or 0) - 20.22) < 1e-6

    def test_channels_empty_when_env_unset(self, admin_token):
        headers = {"Authorization": f"Bearer {admin_token}"}
        r = requests.post(f"{API}/vigil/sos", json={"lat": 0, "lng": 0}, headers=headers, timeout=15)
        assert r.status_code == 200
        assert r.json()["channels_attempted"] == []


# ── GET /api/vigil/incidents — auth + scoping ──
class TestVigilIncidentsAuth:
    def test_incidents_requires_auth(self):
        r = requests.get(f"{API}/vigil/incidents", timeout=15)
        assert r.status_code in (401, 403), f"Expected 401/403, got {r.status_code}"

    def test_non_admin_sees_only_own(self, second_user_token, admin_token):
        headers_user = {"Authorization": f"Bearer {second_user_token}"}
        headers_admin = {"Authorization": f"Bearer {admin_token}"}
        # user fires one
        user_note = f"TEST_user_{uuid.uuid4().hex[:6]}"
        ur = requests.post(f"{API}/vigil/sos", json={"lat": 1, "lng": 1, "note": user_note}, headers=headers_user, timeout=15)
        assert ur.status_code == 200
        user_dispatch = ur.json()["dispatch_id"]
        # admin fires one
        ar = requests.post(f"{API}/vigil/sos", json={"lat": 2, "lng": 2, "note": f"TEST_admin_{uuid.uuid4().hex[:6]}"}, headers=headers_admin, timeout=15)
        assert ar.status_code == 200
        admin_dispatch = ar.json()["dispatch_id"]
        # user should see own but not admin's
        user_list = requests.get(f"{API}/vigil/incidents", headers=headers_user, timeout=15).json()["incidents"]
        ids = [i["dispatch_id"] for i in user_list]
        assert user_dispatch in ids
        assert admin_dispatch not in ids
        # admin should see admin's own (and may see user's if role==admin scope={})
        admin_list = requests.get(f"{API}/vigil/incidents", headers=headers_admin, timeout=15).json()["incidents"]
        admin_ids = [i["dispatch_id"] for i in admin_list]
        assert admin_dispatch in admin_ids
        # Per spec admin sees all → user's should be visible too
        assert user_dispatch in admin_ids, "Admin should see all incidents"
