"""Iter 15 · Per-Handle Singularity · Distributed Weapon
Validates the vassal-specific QR overlay + ?next=trial referral funnel.
"""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://flixx-engine.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


class TestPerHandleSingularity:
    def test_referral_next_trial_routes_to_trial_gateway(self):
        handle = f"vassal-{uuid.uuid4().hex[:8]}"
        r = requests.get(f"{API}/r/{handle}?next=trial", allow_redirects=False, timeout=10)
        assert r.status_code in (302, 307), f"expected redirect, got {r.status_code}"
        loc = r.headers.get("location", "")
        assert loc == f"/trial?ref={handle}", f"expected /trial gateway, got {loc!r}"
        # golden_ref cookie still stamped
        assert r.cookies.get("golden_ref") == handle

    def test_referral_default_still_routes_to_landing(self):
        """Backwards-compat: plain /api/r/<h> without ?next must still hit Landing."""
        handle = f"legacy-{uuid.uuid4().hex[:8]}"
        r = requests.get(f"{API}/r/{handle}", allow_redirects=False, timeout=10)
        loc = r.headers.get("location", "")
        assert loc == f"/?ref={handle}", f"expected Landing, got {loc!r}"

    def test_per_handle_qr_encodes_referral_url(self):
        handle = f"poetsaav-{uuid.uuid4().hex[:6]}"
        r = requests.get(f"{API}/qr/singularity.png?handle={handle}", timeout=10)
        assert r.status_code == 200, r.text
        assert r.headers.get("content-type", "").startswith("image/png")
        assert r.content.startswith(b"\x89PNG\r\n\x1a\n")
        # Debug header must expose the embedded URL so admins can verify at a glance
        target = r.headers.get("x-singularity-target", "")
        assert "/api/r/" in target and handle in target
        assert "next=trial" in target

    def test_per_handle_qr_clicks_increment_when_followed(self):
        handle = f"count-{uuid.uuid4().hex[:6]}"
        before = requests.get(f"{API}/r/{handle}/stats", timeout=10).json()["clicks"]
        # Simulate a QR scan (client hitting the redirect)
        for _ in range(4):
            requests.get(f"{API}/r/{handle}?next=trial", allow_redirects=False, timeout=10)
        after = requests.get(f"{API}/r/{handle}/stats", timeout=10).json()["clicks"]
        assert after >= before + 4, f"expected +4 clicks, got {before} → {after}"
