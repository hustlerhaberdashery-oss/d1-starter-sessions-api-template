"""Iteration 10 — Cast Grid backend tests for /api/content/cast"""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://flixx-engine.preview.emergentagent.com").rstrip("/")

EXPECTED_CAST = [
    {"id": "pj-sparta", "name": "Man PJ Sparta", "seat": 12},
    {"id": "kooko-gh", "name": "Kooko GH", "seat": 13},
    {"id": "arch-angel", "name": "Arch Angel", "seat": 18},
    {"id": "chakadan", "name": "Chakadan", "seat": 19},
    {"id": "starboy-catom", "name": "Starboy Catom", "seat": 20},
]


@pytest.fixture(scope="module")
def cast_payload():
    r = requests.get(f"{BASE_URL}/api/content/cast", timeout=20)
    assert r.status_code == 200, f"/api/content/cast returned {r.status_code}: {r.text}"
    return r.json()


def test_cast_top_level_shape(cast_payload):
    assert cast_payload.get("production") == "Hustler Haberdashery LLC"
    assert isinstance(cast_payload.get("cast"), list)
    assert len(cast_payload["cast"]) == 5


def test_cast_items_schema(cast_payload):
    required = {"id", "name", "role", "seat", "origin", "bio", "signature_track", "image", "accent"}
    for c in cast_payload["cast"]:
        missing = required - set(c.keys())
        assert not missing, f"Cast {c.get('id')} missing: {missing}"
        assert isinstance(c["seat"], int)
        assert isinstance(c["bio"], str) and len(c["bio"]) > 0
        assert c["image"].startswith("https://"), f"Image must be https URL: {c['image']}"
        assert c["accent"].startswith("#") and len(c["accent"]) == 7
        assert isinstance(c["name"], str) and len(c["name"]) > 0
        assert isinstance(c["role"], str) and len(c["role"]) > 0
        assert isinstance(c["origin"], str) and len(c["origin"]) > 0


def test_cast_expected_names_and_seats(cast_payload):
    by_id = {c["id"]: c for c in cast_payload["cast"]}
    for exp in EXPECTED_CAST:
        assert exp["id"] in by_id, f"Missing cast id {exp['id']}"
        assert by_id[exp["id"]]["name"] == exp["name"]
        assert by_id[exp["id"]]["seat"] == exp["seat"]


def test_cast_images_unsplash(cast_payload):
    for c in cast_payload["cast"]:
        assert "images.unsplash.com" in c["image"], f"{c['id']} image not unsplash: {c['image']}"
    # 5 distinct image URLs
    urls = {c["image"] for c in cast_payload["cast"]}
    assert len(urls) == 5


# Regression smoke — make sure other iter endpoints still alive
@pytest.mark.parametrize("path", [
    "/api/content/featured",
    "/api/content/iptv",
    "/api/content/zion",
    "/api/content/shoppe",
    "/api/content/shugify",
    "/api/content/dj-vault",
    "/api/membership/tiers",
])
def test_regression_endpoints(path):
    r = requests.get(f"{BASE_URL}{path}", timeout=20)
    assert r.status_code == 200, f"{path} -> {r.status_code}"
