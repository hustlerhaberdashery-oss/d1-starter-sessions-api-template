"""
Commercials Bureau · Sovereign Interstitials Between Segments
==============================================================
Short SZNX-branded commercial clips that play between video segments
on `/cinema` and other long-form surfaces. Each interstitial carries a
rotating QR target so any phone in the room can scan and land on a
sovereign destination (storefront, TikTok, Stripe sub, Admiral's
Bridge, Restream live, suzerain.online).

The QR PNG itself is served by the existing `/api/qr/singularity.png`
endpoint — this router just hands the frontend a deterministic queue
of (clip, qr-target-url, label) tuples and lets the player composite
them on top of the video.

Routes
------
GET /api/commercials/queue?count=N&seed=S  · public · returns N
                                              commercials rotated by S
GET /api/commercials/targets                · public · QR targets list
"""
from __future__ import annotations

from fastapi import APIRouter, Query

commercials_bureau = APIRouter(prefix="/commercials", tags=["commercials"])

# Sovereign interstitial clips. URLs use public sample MP4s today and
# the founder's master uploads where they exist; swap with masters as
# they ingest.
COMMERCIAL_CLIPS = [
    {
        "id": "comm-szn-rwa-dex",
        "title": "SZN · RWA · DEX · Swap the Empire",
        "subtitle": "Cronos · SZNX/WCRO · Block 67.5M",
        "duration_seconds": 12,
        "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
        "poster": "https://images.unsplash.com/photo-1640340434855-6084b1f4901c?w=1200&q=70",
        "tint": "#F5C518",
    },
    {
        "id": "comm-haberdashery",
        "title": "THE HUSTLER HABERDASHERY",
        "subtitle": "Storefront · TikTok Live · Worldwide Shipping",
        "duration_seconds": 12,
        "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4",
        "poster": "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1200&q=70",
        "tint": "#9333EA",
    },
    {
        "id": "comm-respect-tier",
        "title": "RESPECT THE HUSTLER",
        "subtitle": "Tier 1 · Tier 2 · 2x SZNX multiplier on every ping",
        "duration_seconds": 10,
        "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        "poster": "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=1200&q=70",
        "tint": "#22C55E",
    },
    {
        "id": "comm-bridge",
        "title": "ADMIRAL'S BRIDGE · BUY SZNX",
        "subtitle": "VVS Finance · LP locked til 2126",
        "duration_seconds": 11,
        "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
        "poster": "https://images.unsplash.com/photo-1639762681485-074b7f938ba0?w=1200&q=70",
        "tint": "#22D3EE",
    },
    {
        "id": "comm-cinema",
        "title": "FLIXX CINEMA · 137 BANNED & PUBLIC-DOMAIN FILMS",
        "subtitle": "Sovereign archive · no algorithm · no permission",
        "duration_seconds": 10,
        "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4",
        "poster": "https://images.unsplash.com/photo-1489599735188-30c5b3a3ae64?w=1200&q=70",
        "tint": "#EF4444",
    },
    {
        "id": "comm-council",
        "title": "THE COUNCIL · 24 SOVEREIGN SEATS",
        "subtitle": "MOTHER · VADER · CARLIN · CEREBRO · BFF · 19 more",
        "duration_seconds": 10,
        "video_url": "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
        "poster": "https://images.unsplash.com/photo-1635805737707-575885ab0820?w=1200&q=70",
        "tint": "#FACC15",
    },
]

# Rotating QR destinations. Each commercial gets one assigned in
# round-robin so the same QR doesn't fire twice in a single break.
QR_TARGETS = [
    {"label": "Suzerain.online", "url": "https://suzerain.online/"},
    {"label": "Hustler Haberdashery Storefront", "url": "https://thehustlerhaberdashery.com/"},
    {"label": "TikTok · @suzerain.online", "url": "https://www.tiktok.com/@suzerain.online"},
    {"label": "TikTok · @hustlerhaberdashery", "url": "https://www.tiktok.com/@hustlerhaberdashery"},
    {"label": "TikTok · @shugwhite45", "url": "https://www.tiktok.com/@shugwhite45"},
    {"label": "Instagram · @the_hustler_haberdashery", "url": "https://www.instagram.com/the_hustler_haberdashery/"},
    {"label": "Instagram · @respectthehustler2026", "url": "https://www.instagram.com/respectthehustler2026/"},
    {"label": "Instagram · @hidden_films_and_lost_books", "url": "https://www.instagram.com/hidden_films_and_lost_books/"},
    {"label": "Facebook · shugwhite.io", "url": "https://www.facebook.com/shugwhite.io"},
    {"label": "X · @shugwhite45", "url": "https://twitter.com/shugwhite45"},
    {"label": "X · @THELEXLOCI", "url": "https://twitter.com/THELEXLOCI"},
    {"label": "X · @hustlershab", "url": "https://twitter.com/hustlershab"},
    {"label": "WordPress · The Hustler's Haberdashery Blog", "url": "https://thehustlershaberdashery.wordpress.com/"},
    {"label": "Admiral's Bridge · Buy SZNX", "url": "https://suzerain.online/admirals-bridge"},
    {"label": "Sovereign Kindle · Banned Books", "url": "https://suzerain.online/sovereign-kindle"},
    {"label": "FLIXX Cinema", "url": "https://suzerain.online/cinema"},
    {"label": "Council · 24 Seats", "url": "https://suzerain.online/cerebro"},
]


@commercials_bureau.get("/queue")
async def commercials_queue(
    count: int = Query(3, ge=1, le=8),
    seed: int = Query(0, ge=0),
):
    """Return `count` commercials with rotating QR targets.

    `seed` lets the frontend stagger the rotation between mid-roll
    breaks so back-to-back breaks don't repeat the same QR.
    """
    clips = COMMERCIAL_CLIPS
    targets = QR_TARGETS
    out = []
    for i in range(count):
        clip = clips[(seed + i) % len(clips)]
        target = targets[(seed + i) % len(targets)]
        # The qr_bureau lives at /api/qr/singularity.png — that's the
        # PNG the frontend overlays on the commercial.
        out.append({
            **clip,
            "qr": {
                "label": target["label"],
                "url": target["url"],
                "png": f"/api/qr/singularity.png?url={target['url']}",
            },
            "slot_index": i,
        })
    return {"queue": out, "count": len(out), "seed": seed}


@commercials_bureau.get("/targets")
async def commercials_targets():
    return {"targets": QR_TARGETS, "count": len(QR_TARGETS)}


__all__ = ["commercials_bureau"]
