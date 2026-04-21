"""Iteration 11 — Cast Detail backend tests for /api/content/cast/{id}"""
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")

CAST_IDS = ["pj-sparta", "kooko-gh", "arch-angel", "chakadan", "starboy-catom"]

REQUIRED_MEMBER_KEYS = {"id", "name", "role", "seat", "origin", "bio", "image", "accent", "signature_track"}
REQUIRED_FILM_KEYS = {"id", "title", "year", "genre", "image", "role"}


@pytest.fixture(scope="module", params=CAST_IDS)
def detail_payload(request):
    cid = request.param
    r = requests.get(f"{BASE_URL}/api/content/cast/{cid}", timeout=20)
    assert r.status_code == 200, f"cast/{cid} -> {r.status_code}: {r.text}"
    return cid, r.json()


def test_detail_shape(detail_payload):
    cid, data = detail_payload
    assert "member" in data and "signature_track" in data
    assert "discography" in data and "filmography" in data
    m = data["member"]
    missing = REQUIRED_MEMBER_KEYS - set(m.keys())
    assert not missing, f"{cid} member missing keys: {missing}"
    assert m["id"] == cid
    st = data["signature_track"]
    assert st and {"id", "title", "artist", "duration"}.issubset(st.keys())


def test_detail_filmography_4_items_and_ids(detail_payload):
    cid, data = detail_payload
    film = data["filmography"]
    assert len(film) == 4, f"{cid} filmography length={len(film)}"
    for f in film:
        missing = REQUIRED_FILM_KEYS - set(f.keys())
        assert not missing, f"{cid} film {f.get('id')} missing: {missing}"
        assert isinstance(f["year"], str)
    ids = [f["id"] for f in film]
    # first is FEATURED_STREAM Brong Ahafo Badness
    assert ids[0] == "BRONG_AHAFO_BADNESS", f"{cid} first film id={ids[0]}"
    assert set(ids[1:]) == {"z1", "z5", "z6"}, f"{cid} extra ids={ids[1:]}"
    # dedupe guard: FEATURED_STREAM appears exactly once
    assert ids.count("BRONG_AHAFO_BADNESS") == 1


def test_detail_404_nonexistent():
    r = requests.get(f"{BASE_URL}/api/content/cast/nonexistent", timeout=20)
    assert r.status_code == 404
    body = r.json()
    msg = body.get("detail") or body.get("message") or ""
    assert "not found" in msg.lower(), f"404 body: {body}"


def test_discography_pj_sparta_has_sg1():
    r = requests.get(f"{BASE_URL}/api/content/cast/pj-sparta", timeout=20)
    assert r.status_code == 200
    disc = r.json()["discography"]
    assert any("man pj sparta" in (t.get("artist") or "").lower() for t in disc), \
        f"pj-sparta disc artists: {[t.get('artist') for t in disc]}"
    # Street Gospel Vol 1 should be in discography (sg1)
    titles = [t["title"] for t in disc]
    assert any("Street Gospel" in t for t in titles), f"titles={titles}"


def test_discography_kooko_has_sg2():
    r = requests.get(f"{BASE_URL}/api/content/cast/kooko-gh", timeout=20)
    disc = r.json()["discography"]
    ids = [t["id"] for t in disc]
    assert "sg2" in ids, f"kooko disc ids={ids}"
    # sg2 should be Brong Ahafo Badness Intro
    sg2 = next(t for t in disc if t["id"] == "sg2")
    assert "brong ahafo badness" in sg2["title"].lower()


def test_discography_starboy_philly_to_accra():
    r = requests.get(f"{BASE_URL}/api/content/cast/starboy-catom", timeout=20)
    disc = r.json()["discography"]
    titles = [t["title"] for t in disc]
    assert any("Philly to Accra" in t for t in titles), f"starboy titles={titles}"


def test_discography_chakadan_trenches_to_throne():
    r = requests.get(f"{BASE_URL}/api/content/cast/chakadan", timeout=20)
    disc = r.json()["discography"]
    titles = [t["title"] for t in disc]
    assert any("Trenches to Throne" in t for t in titles), f"chakadan titles={titles}"


# Regression: iter10 /api/content/cast list still works
def test_regression_cast_list():
    r = requests.get(f"{BASE_URL}/api/content/cast", timeout=20)
    assert r.status_code == 200
    body = r.json()
    assert body.get("production") == "Hustler Haberdashery LLC"
    assert len(body.get("cast", [])) == 5
