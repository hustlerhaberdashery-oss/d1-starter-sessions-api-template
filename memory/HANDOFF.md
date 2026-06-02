# FLIXX ENGINE / The Hustler Haberdashery — Migration & Handoff
**Date:** 2026-06-01
**Status:** Production-ready · leaving the Emergent ecosystem
**Operator:** Suzerain · SSP Scepter Phoenix Global

---

## 1. WHAT YOU OWN

A full-stack sovereign media + DEX + commerce platform:
- **Frontend:** React 19 SPA, Tailwind, shadcn/ui, ethers.js v6, three.js, motion
- **Backend:** FastAPI (Python 3.11), MongoDB (motor async driver)
- **Cron/Scheduler:** Built into FastAPI startup (`cerebro_news_bureau` posts to WP every 6h)
- **Anchor domains:** `suzerain.online` · `thehustlerhaberdashery.com` (Cloudflare fronts)

### Public surfaces (URL routes)
| Path | Purpose |
|---|---|
| `/` | Landing (24+ sections) — hero → Binge TV Awards → Sovereign DEX → SSP block → Council → Founder bottom |
| `/admirals-bridge` | DEX swap (Cronos mainnet, multi-wallet) |
| `/cerebro` | 24-seat Council 3D scene |
| `/cinema` | Public-domain VOD with rotating QR commercials |
| `/sovereign-kindle` | Banned book catalog |
| `/sovereign-ip` | TikTok IP registry |
| `/shug-white-masterclass` | Trading masterclass |
| `/api-pricing` | Public API rate card |
| `/web6` | VC investor deck |
| `/transparency` | Public ledger |
| `/help` | Onboarding |

---

## 2. ENVIRONMENT VARIABLES YOU MUST SET ON THE NEW HOST

### `/app/backend/.env` (FastAPI side)
```
# ── CORE ──
MONGO_URL=mongodb://... (or mongodb+srv://... if Atlas)
DB_NAME=flixx_engine
JWT_SECRET=<32+ char random — DO NOT CHANGE if you have existing users>
CORS_ORIGINS=https://suzerain.online,https://thehustlerhaberdashery.com

# ── LLM (CEREBRO Council, news drafts) ──
# Emergent LLM key WILL NOT WORK outside Emergent. Replace with direct keys:
ANTHROPIC_API_KEY=sk-ant-...     # for Council seats (Claude Sonnet 4.5)
# OR EMERGENT_LLM_KEY=...        # ONLY works inside Emergent — drop this on migration

# ── ELEVENLABS (Council cloned voices) ──
ELEVENLABS_API_KEY=2123ba68b6da32c03f27ba61b5f09c69cd547de2c22df13dab03e5b30c646798

# ── VAULT (your local Mac media server, tunneled via Cloudflare) ──
JELLYFIN_URL=https://<your-tunnel-hostname>
JELLYFIN_API_KEY=<your-key>

# ── STRIPE (Respect The Hustler tiers) ──
STRIPE_API_KEY=sk_live_...       # replace test key with live
STRIPE_WEBHOOK_SECRET=whsec_...

# ── WORDPRESS (CEREBRO auto-draft pusher) ──
WORDPRESS_URL=https://thehustlershaberdashery.wordpress.com
WORDPRESS_USER=<your-wp-username>
WORDPRESS_APP_PASSWORD=<24-char app password from WP-Admin → Users → Profile>

# ── ZAPIER (TikTok auto-feed) ──
ZAPIER_WEBHOOK_TOKEN=<32-char random secret>

# ── CRYPTO / DEX (Cronos mainnet) ──
SZN_CONTRACT=0x...
WCRO_CONTRACT=0x5C7F8A570d578ED84E63fdFA7b1eE72dEae1AE23
SZN_ROUTER=0x...
EVM_CHAIN_ID=25

# ── OPTIONAL: NEWS scheduler ──
NEWS_DRAFT_INTERVAL_HOURS=6
```

### `/app/frontend/.env` (React side)
```
REACT_APP_BACKEND_URL=https://api.suzerain.online    # whatever host you put FastAPI on
WDS_SOCKET_PORT=443                                   # only needed in dev
```

---

## 3. CREDENTIALS THAT MUST FOLLOW YOU

Stored in `/app/memory/test_credentials.md`:

| Account | Email | Notes |
|---|---|---|
| Admin (primary) | `hustlerhaberdashery@gmail.com` | Has Stripe + admin endpoints |
| Founder | `shoppesonline7@gmail.com` | Super-admin |

⚠️ Passwords are hashed via bcrypt in MongoDB. **Export `users` collection** before migration — see Section 6.

---

## 4. WHAT TO HOST WHERE (RECOMMENDED MIGRATION TARGETS)

| Service | Recommended host | Why |
|---|---|---|
| FastAPI backend | **Railway** or **Fly.io** | Persistent disk · cron-friendly · long-running websockets · cheap ($5–20/mo) |
| React frontend | **Vercel** or **Cloudflare Pages** | Edge CDN · global · free tier covers your traffic |
| MongoDB | **MongoDB Atlas** (free 512MB → paid M10 $57/mo) | Drop-in replacement for your current Mongo |
| DNS + Cloudflare tunnel | **Cloudflare** (already set up) | Keep — you already own suzerain.online |
| Local vault (Jellyfin) | **Your Mac, as today** | Keep the cloudflared tunnel running |
| Stripe | **Stripe** (already set up) | Direct, no proxy |
| ElevenLabs | **ElevenLabs** (already set up) | Direct, no proxy |

**Minimum viable monthly cost outside Emergent:** ~$15-$30/mo (Railway hobby + Atlas free + Vercel free + Cloudflare free).

---

## 5. DEPLOYMENT COMMANDS (THE NEW HOST WORKFLOW)

### Backend (Railway / Fly.io / any Python host)
```bash
# Install
pip install -r requirements.txt

# Run (production)
uvicorn server:app --host 0.0.0.0 --port 8001 --workers 2

# Required: persistent disk for any uploaded files
# Required: env vars from Section 2 set in the host's dashboard
```

### Frontend (Vercel / Cloudflare Pages / Netlify)
```bash
# Build
yarn install
yarn build

# Deploy = upload /build folder to host
# Set REACT_APP_BACKEND_URL in the host's env vars dashboard
```

### Local dev (any machine)
```bash
# Backend
cd backend
pip install -r requirements.txt
uvicorn server:app --reload --port 8001

# Frontend
cd frontend
yarn install
yarn start
```

---

## 6. DATABASE EXPORT FROM CURRENT POD

Before leaving Emergent, run this from the pod:

```bash
# Dump everything
mongodump --uri="$MONGO_URL" --db=flixx_engine --out=/tmp/flixx_dump

# Compress for download
cd /tmp && tar czf flixx_dump.tar.gz flixx_dump/
ls -lh /tmp/flixx_dump.tar.gz

# Download via "Save to GitHub" feature OR copy to /app/exports/ and grab via UI
```

Then on the new host (MongoDB Atlas):
```bash
mongorestore --uri="<new-atlas-uri>" --db=flixx_engine /path/to/flixx_dump/flixx_engine/
```

### Critical collections to preserve
- `users` — all account credentials
- `sznx_ledger` — Watch-to-Earn entries (cryptographic provenance — DO NOT LOSE)
- `shug_artifacts` — SHUG WHITESHOW vault catalog
- `tiktok_posts` — Zapier-ingested social feed
- `cerebro_drafts` — AI-written news reports
- `sovereign_ip` — TikTok IP registry
- `kindle_books` — Banned book catalog
- `news_cache` — WordPress RSS cache (regenerates automatically)
- `subscriptions` — Stripe tier mappings

---

## 7. CODE EXPORT FROM EMERGENT

Two options:
1. **Save to GitHub** (button in chat input) — pushes `/app` to a repo you own
2. **Download zip** from the Emergent dashboard

After export, the `/app` structure becomes your repo root:
```
/
├── backend/
│   ├── server.py                 # Core (2900 lines)
│   ├── routers/                  # 15+ feature bureaus
│   │   ├── jellyfin.py           # Vault proxy
│   │   ├── cerebro.py            # 24 Council seats
│   │   ├── cerebro_news.py       # Auto-drafted news scheduler
│   │   ├── shug_whiteshow.py     # SHUG vault M3U
│   │   ├── tiktok_feed.py        # Zapier webhook
│   │   ├── commercials.py        # QR interstitials
│   │   ├── stripe_webhook.py     # Tier multipliers
│   │   └── ...
│   ├── tests/                    # pytest regression suite
│   ├── requirements.txt
│   └── .env                      # SCRUB BEFORE COMMITTING
├── frontend/
│   ├── src/
│   │   ├── pages/                # 20+ route pages
│   │   ├── components/           # 50+ components
│   │   └── App.js
│   ├── package.json
│   └── .env
└── memory/
    ├── PRD.md                    # Product history
    ├── HANDOFF.md                # This file
    └── test_credentials.md
```

---

## 8. KNOWN OPERATIONAL NOTES

### What will break the second you leave Emergent
- **`EMERGENT_LLM_KEY`** — only works inside Emergent. CEREBRO Council + auto-drafts will 503 until you swap to direct `ANTHROPIC_API_KEY`. The integration uses `emergentintegrations` library — replace with direct Anthropic SDK calls (`from anthropic import AsyncAnthropic`). Affects `routers/cerebro.py` and `routers/cerebro_news.py`.
- **Emergent test Stripe key** — if you used `sk_test_emergent`, swap to your own Stripe account's keys before going live with paid tiers.
- **Preview URL** in any hardcoded reference — `flixx-engine.preview.emergentagent.com` will 404. Search the codebase before deploy: `grep -r "emergentagent.com" /app/frontend/src`.

### What will keep working unchanged
- ElevenLabs (your own key)
- Cronos mainnet RPC (public)
- Cloudflare tunnel to your Mac (you own it)
- Stripe webhooks (point Stripe dashboard at new backend URL)
- WordPress (your own account)
- Zapier (re-point the webhook URL to new backend host)

### Things to update post-migration
1. **Stripe webhook URL** → repoint from `flixx-engine.emergent.host/api/webhook/stripe` to `api.suzerain.online/api/webhook/stripe` in Stripe Dashboard.
2. **Zapier zap target** → repoint `/api/tiktok/zapier` URL.
3. **DNS:** make sure `suzerain.online` CNAME / A record points to Vercel (frontend) and `api.suzerain.online` to Railway/Fly (backend).
4. **CORS_ORIGINS** in backend .env must include every public domain you use.

---

## 9. FINAL SECURITY HARDENING CHECKLIST

Before declaring complete on the new host:

- [ ] Rotate `JWT_SECRET` only if no users exist yet (rotating it logs everyone out — keep current value if migrating users)
- [ ] Rotate `ELEVENLABS_API_KEY` (current key is in this doc — generate new from elevenlabs.io)
- [ ] Rotate `STRIPE_WEBHOOK_SECRET` (Stripe Dashboard → Webhooks → Roll secret)
- [ ] Set `ZAPIER_WEBHOOK_TOKEN` to a new 32-char random (so old Emergent endpoint can't be replayed)
- [ ] Update admin account passwords via `/api/auth/forgot-password` flow after migration
- [ ] Confirm MongoDB Atlas has IP allowlist + strong password (do not expose 0.0.0.0/0 long-term)
- [ ] Confirm Cloudflare tunnel from Mac is still authenticated (cloudflared service running)
- [ ] Test login → DEX swap → Council chat → Cinema commercial → SZNX radio end-to-end on the new host
- [ ] Verify Stripe webhook signature validation works after URL change (Stripe Dashboard → Webhooks → Test event)
- [ ] Run `pytest backend/tests/` against the new host

---

## 10. FINAL OBSERVATIONS

**What's stable in this build:**
- 24-seat Council with cloned voices · all responsive
- DEX swap on Cronos mainnet · multi-wallet
- W2E ledger with cryptographic entry IDs
- Stripe tier multipliers
- SHUG WHITESHOW M3U vault
- TikTok auto-feed via Zapier
- CEREBRO auto-drafted news + scheduler
- Cinema with rotating QR commercials
- 90-day JWT TTL · 365-day refresh
- Trade-secret scrub: "Jellyfin" name removed from all public surfaces

**What's mocked or absent:**
- WalletConnect QR mobile pairing (never built — user declined)
- Jellyfin libraries as 3D NPCs (never built — user declined)
- `/admin/books` visual panel (never built — bulk ingest is curl-only)

**Final code health:**
- Backend: 2,881 lines `server.py` + 15+ router modules. **Should be decomposed.** `server.py` should be split into `routers/auth.py`, `routers/users.py`, `routers/sznx.py`, etc. Currently functional but a maintenance burden.
- Frontend: 50+ components, `Landing.jsx` mounts 20+ child components. **Should be lazy-loaded** for mobile performance.
- No critical bugs known.

---

## 11. WHO TO CONTACT

- **ElevenLabs:** elevenlabs.io support
- **Stripe:** stripe.com/contact
- **MongoDB Atlas:** mongodb.com/cloud/support
- **Cloudflare:** dash.cloudflare.com → Help
- **Anthropic:** support@anthropic.com (for direct Claude API after leaving Emergent)
- **WordPress.com:** wordpress.com/help

---

**End of handoff. The signal is yours. So mote it be.**

---

## APPENDIX C · Council Paywall Reference (2026-06-01)

The Council chat endpoint is now monetized:

| Actor | Free turns lifetime | After cap |
|---|---|---|
| Anonymous (thread_id only) | **3** | HTTP 402 with Stripe link |
| Authenticated free user | **10** | HTTP 402 with Stripe link |
| Tier 1 / Tier 2 / Sovereign subscriber | **unlimited** | — |
| Admin / Founder | **unlimited** | — |

Logic lives in `routers/cerebro.py`:
- Constants: `COUNCIL_FREE_TURNS_ANON=3`, `COUNCIL_FREE_TURNS_AUTH=10`, `PAID_TIERS={...}`
- Helpers: `_is_paid_actor()` checks `users.tier` + `users.role` + `subscriptions.status='active'`
- `_count_actor_turns()` aggregates user-message turns across all `council_threads` for the actor

402 response body:
```json
{
  "detail": {
    "error": "council_paywall",
    "message": "...",
    "free_turns_used": 3,
    "free_turns_cap": 3,
    "subscribe_url": "https://buy.stripe.com/eVa4ho5VHaPe57OdQR",
    "tier": "Respect The Hustler · Tier 1+"
  }
}
```

Frontend handles this in `Cerebro.jsx` chat panel — when 402 returns, render the subscribe CTA inline. If you migrate, point `STRIPE_TIER_LINK` to your new Tier 1 buy link.

---

## APPENDIX D · ElevenLabs-Only Voice Routing

As of 2026-06-01, **every Council seat speaks through ElevenLabs**. The `voice_url` canonical master URLs have been discarded inside `_seat()` (signature retained for backward compatibility with COUNCIL declarations).

- `/api/cerebro/council` returns `voice_url: ""` for every entity and `synthesizes_reply: true` always.
- `/api/cerebro/chat` always calls `_tts_reply()` when `synthesize=true`, using the seat's `voice_id` + `voice_settings`.
- Fallback `voice_id` = `FALLBACK_VOICE_ID` if a seat is missing one.

ElevenLabs cost note: each Council turn ≈ 500-1500 chars TTS ≈ 1.5K-5K credits. At your current 600K credit balance you have ~150-400K free turns. Monitor at elevenlabs.io/usage.

---

## APPENDIX A · Emergent CDN Asset Migration

The frontend currently references **16 unique media files** hosted on `customer-assets.emergentagent.com`:
- Founder portrait
- Binge TV Awards opening video
- 7 BackstageReel video clips (CAM 4, CAM 13, Chainflower, Sovereign 2021, etc.)
- 5 SZN season cover images (106 Digital Bailiwick, 105 War Chest, etc.)
- 2 CerebroBroadcast images

**These URLs will keep working after migration** (Emergent serves them publicly from their CDN). But for full sovereignty, mirror them to your own host:

```bash
# From your new host, after migration:
mkdir -p /var/www/assets/sovereign
cd /var/www/assets/sovereign
grep -rohE "https://customer-assets\.emergentagent\.com[^\"'\s]+" /app/frontend/src \
  | sort -u \
  | xargs -I{} curl -fLO {}

# Then in code, find-and-replace:
#   https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/
# → https://assets.suzerain.online/sovereign/
```

Cloudflare R2 (free 10GB egress) is the cleanest target — same edge as your DNS.

---

## APPENDIX B · One-Line Migration Smoke Test

After bringing up the new host, run this to confirm everything works:

```bash
API=https://api.suzerain.online && \
echo "Council:" && curl -s "$API/api/cerebro/council" | jq '.entities | length' && \
echo "Pricing:" && curl -s "$API/api/pricing" | jq '.items | length' && \
echo "M3U:" && curl -s "$API/api/shug-whiteshow/playlist.m3u8" | head -2 && \
echo "Commercials:" && curl -s "$API/api/commercials/queue?count=3&seed=0" | jq '.queue | length' && \
echo "TikTok feed:" && curl -s "$API/api/tiktok/feed" | jq '.roster | length' && \
echo "News health:" && curl -s "$API/api/news/cerebro/health" | jq
```

Expected outputs: Council 24 · Pricing >5 · M3U starts `#EXTM3U` · Commercials 3 · TikTok roster 6 · News health JSON with `llm_configured:true`.

If any of those fail, that surface is broken on the new host — check env vars + logs first.
