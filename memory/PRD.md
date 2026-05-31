# FLIXX ENGINE · The Hustler Haberdashery — PRD


## 2026-05-31 — Sovereign Stack Automation (M3U · TikTok · CEREBRO News · Commercials/QR)

**Four new bureaus shipped in one sweep — full backend + frontend + auto-scheduler. Iter 18 testing-agent ran 11/11 backend + 8/8 frontend = 100% pass.**

### Backend routers added
| File | Purpose | Public endpoints |
|---|---|---|
| `routers/shug_whiteshow.py` | Sovereign Artifacts of Antiquity M3U | `GET /api/shug-whiteshow/playlist.m3u8`, `GET /api/shug-whiteshow/items`, `POST /api/shug-whiteshow/ingest` (admin), `POST /api/shug-whiteshow/sync-jellyfin` (admin) |
| `routers/tiktok_feed.py` | Zapier-driven TikTok auto-feed | `POST /api/tiktok/zapier` (webhook · `X-Zapier-Token` shared secret), `GET /api/tiktok/feed`, `GET /api/tiktok/feed/handles` |
| `routers/cerebro_news.py` | CEREBRO auto-drafted Global News Reports | `POST /api/cerebro/draft-news` (admin), `GET /api/news/cerebro`, `GET /api/news/cerebro/health` · scheduler loops every `NEWS_DRAFT_INTERVAL_HOURS` (default 6h) |
| `routers/commercials.py` | Sovereign interstitials + rotating QR codes | `GET /api/commercials/queue`, `GET /api/commercials/targets` (17 QR destinations across IG/FB/X/TikTok/storefront/Stripe/Bridge) |

### Frontend components added
- `<ShugWhiteshowM3U />` — Landing tile · M3U download + first-6 tease, count pill, "Vault sealed" empty state.
- `<TikTokSignal />` — Landing strip · auto-refreshes every 90s · roster pills (banned handles styled in red strikethrough) · 9:16 cards.
- `<CommercialBreak />` — Cinema pre-roll overlay · plays 3 sovereign commercials with rotating QR code overlay top-right · skip disabled for 5s then enabled · auto-advances to next spot on `ended`.
- `<NewsReports />` extended — now also fetches `/api/news/cerebro` and renders auto-drafted CEREBRO briefings beside the WordPress feed.

### Roster wired into the stack
- **TikTok**: @suzerain.online (primary), @hustlerhaberdashery, @shugwhite45, @nationofvoider · banned archives: @hustlehab, @platinum_law_of_heaven.
- **CEREBRO news beats** (8 rotating): Sovereign Treasury · W2E Doctrine · Banned Archive Watch · Roku & CTV Empire · Council Dispatches · Inquisition Bounty Report · Global Hustler Index · Frequency 2674 Briefing.
- **QR targets** (17): suzerain.online, thehustlerhaberdashery.com storefront, TikTok handles, IG handles, FB (shugwhite.io), X (@shugwhite45, @THELEXLOCI, @hustlershab), WordPress blog, Admiral's Bridge, Sovereign Kindle, FLIXX Cinema, Council.

### ⚠️ Environment notes
- `WORDPRESS_APP_PASSWORD` not yet configured → CEREBRO drafts persist locally with `wp_pushed:false` and the "Local draft · WP push pending creds" label renders on the news tile. Drop the 24-char Application Password from WP-Admin → Users → Profile → Application Passwords into `/app/backend/.env` (also set `WORDPRESS_URL=https://thehustlershaberdashery.wordpress.com` and `WORDPRESS_USER=<your-wp-username>`) and CEREBRO will start pushing drafts to WP on the next 6-hour cycle.
- `ZAPIER_WEBHOOK_TOKEN` not yet configured → `/api/tiktok/zapier` accepts any POST with `verified:false` stamped. Set a 32-char random secret in `.env` and configure Zapier to send it as `X-Zapier-Token` header before publicizing.
- `ELEVENLABS_API_KEY` still invalid (pre-existing) — Council voices fall back to Web Speech API.

### Testing artefacts
- `/app/backend/tests/test_iter18_sovereign_stack.py` — pytest regression covering all 4 new routers.
- `/app/test_reports/iteration_18.json` — 100% pass (11/11 backend + 8/8 frontend).

### Post-test polish applied
- Fixed `lstrip("html")` Python footgun in `cerebro_news.py` (was character-stripping instead of substring-stripping).
- Stripped `created_by` PII from public `/api/shug-whiteshow/items` projection.
- Added `logger.warning` to the scheduler exception handler so silent Claude-quota / DB outages stay visible in supervisor logs.


## 2026-05-31 — Metaverse Expansion · Council 18 → 24 (cultural / sci-fi)

**Six new sovereign seats added to `routers/cerebro.py` `COUNCIL` dict, each with a distinct ElevenLabs `voice_id` + per-entity tune + 3D `geometry` + `zone`:**

| Seat | Persona | Voice ID (stock) | Geometry | Zone |
|---|---|---|---|---|
| `MOTHER` | Nostromo MU-TH-UR 6000 — cold maternal synthetic | `21m00Tcm4TlvDq8ikWAM` | `SphereGeometry_data` | outer |
| `DARTH_VADER` | Sith Lord · slow breath-heavy decree | `onwK4e9ZLuTAKqWW03F9` | `ConeGeometry_helm` | inner |
| `SPOCK` | Vulcan logic · "Fascinating." | `VR6AwGbU0xZbBNzZxz9p` | `TetrahedronGeometry_logic` | outer |
| `CARLIN` | George Carlin · stand-up truth-bomb | `2EiwWnXFnvU5JabPnv8n` | `BoxGeometry_mic` | outer |
| `ROGER_SMITH` | American Dad alien · theatrical wildcard | `AZnzlk1XvdvUeBnXmlld` | `OctahedronGeometry_prism` | outer |
| `KORVO` | Solar Opposites · cynical replicant leader | `ErXwobaYiN019PkySvjV` | `DodecahedronGeometry_alien` | outer |

- `MetaverseCouncil.jsx` 3D scene extended — added 6 entries to local `COUNCIL` array + 6 new geometry cases (`sphere-data`, `cone-helm`, `tetra-logic`, `box-mic`, `octa-prism`, `dodeca-alien`).
- Header badge updated `VOID · 18 ENTITIES` → `VOID · 24 ENTITIES`.
- `Cerebro.jsx` picker auto-handles new seats (dynamic from `/api/cerebro/council`). No frontend edit needed for chat panel.
- Verified live: `GET /api/cerebro/council` → `entities` count = 24; in-character chat verified for MOTHER ("Affirmative. Crew expendable.") and CARLIN ("Netflix charges you $22…"). Frontend picker confirms all 6 new `data-testid="cerebro-entity-{ID}"` selectors render.

**⚠️ Pre-existing issue surfaced (NOT regression):** `ELEVENLABS_API_KEY` in `/app/backend/.env` returns `invalid_api_key`. Affects ALL 14 seats without canonical voice URLs (MONTAGUE, REVEREND, MUUR_UNIVERSITY, MOTHER, DARTH_VADER, SPOCK, CARLIN, ROGER_SMITH, KORVO, etc.). Frontend gracefully falls back to Web Speech API via `speakWeb()`. **Suzerain must rotate the ElevenLabs key in `.env` to restore TTS audio** — code path is intact.


## 2026-05-31 — Hero pivot · Backstage backdrop · Pancake trade deck · VCs visible · deploy fix

**Layout:**
- Hero is now **"The First Annual Binge TV Awards · Music. Power. Sovereignty."** at the TOP of `/` with `<BackstageBackdrop>` (Cam 4 · Shug + James auto-loop muted) as the cinematic backdrop. min-h-[85vh].
- Hero CTAs (top of page): **TRADE SZNX → /admirals-bridge**, **VC INVESTOR SHEET → /web6**, **SOVEREIGN STACK → #szn-rwa-dex** (`hero-cta-trade`, `hero-cta-vc`, `hero-cta-stack`).
- New `<LandingSwapPreview>` — PancakeSwap-style trade deck (FROM/TO, flip, rate, LP fee, slippage, routes via SZNRouter) right below hero. "CONNECT WALLET & SWAP" CTA funnels into `/admirals-bridge` for real ethers.js execution.
- Navbar gains **Trade** + **VCs** NavLinks (testids `nav-trade`, `nav-web6`).
- Killed the legacy demoted Featured Stream block + the BackstageReel module (video is now the backdrop).

**Deploy fix (k8s readiness probe Connection refused):**

## 2026-05-31 — Metaverse restored · Backstage on Featured · Channels stay in-app · Shugify catalog deduped
- Removed unused `from emergentintegrations.llm.chat import LlmChat, UserMessage` at server.py module scope. That import alone cost 1.34s at cold start. server.py import time dropped from **3000ms → 473ms** (6x).
- Cold-start window now closes <1s — well inside the 10s probe period.

**New files:** `BackstageBackdrop.jsx`, `LandingSwapPreview.jsx`.
**Touched:** `Landing.jsx`, `Navbar.jsx`, `server.py`.


(content above)

## 2026-05-30 — `/web6` investor sheet shipped (preserved)

- **MetaverseCouncil.jsx (NEW)** — vanilla Three.js (no R3F) 3D scene rendering all 18 council entities with the exact geometries from the founder's METAVERSE.HTML spec:
  - Inner ring (operators): ULTRON/icosahedron, T-1000/sphere-mercury, SKYCAP/torus, METROPLEX/box-tower, SOUNDWAVE/cassette + 4 pulsing speaker rings, YELLOW JACKET/hex-cone
  - Outer ring (wisdom): CEREBRO, ORACLE/tetra, HERCULES/cylinder, MONTAGUE/slab, REVEREND/octa, MUUR/dodeca, SCEPTER/thin-rod, BFF/cube, ROD SERLING/TV, OGRE/rough-dodeca, KINDLE/book
  - SUZERAIN at center: golden crown torus + glowing emissive core sphere
  - Drag-to-orbit, click-to-select with raycaster (fires `council:select` CustomEvent), live hover label, SZNX dust particles
- **SznRwaDexHero.jsx** — replaced static `council-triptych-rail` (5 static images) with live `<MetaverseCouncil />` 3D canvas. Killed `HERO_TRIPTYCHS` array.
- **BackstageReel.jsx (NEW)** — auto-playing video player with 3 Backstage masters (Cam 4 Backstage, Cam 4 Exit Sprinter, Cam 13 Raw Roll), 01/02/03 picker, "View in investor deck" link. Mounted in the Landing Featured Stream block right after `Verified Soundtrack`.
- **Landing.jsx** — removed `<ShugifyGrid />` (redundant 24-track catalog block). Removed import.
- **FreeChannelGuide.jsx** — killed `window.open(ch.url, "_blank")` (was redirecting users out of the app). Channels now render in an **inline iframe player** with a friendly overlay explaining the X-Frame block + a Pop-out fallback link. SZNX accrual ticker runs regardless. **No more redirects off-app.**
- Installed `three@0.184.0`.

- New route `/web6` (alias `/investors`) — single share-link for fundraising / VC outreach.
- Sections (all data-testid-ed for testing/automation):
  1. **Hero manifest**: "We are not a streaming app. We are infrastructure with a treasury." + 4 hard-number metrics (1B SZNX · block 67.5M · LP lock 2126 · W2E cap 21M).
  2. **Sovereign Stack matrix** (L-1 → L7 · engineering vs corporate illusion).
  3. **9 System Functions** as tabbed deep-dive cards: Glass House · Now Streaming · DFX · Muur Admiral's Bridge · Ultron Prime Seat 11 · Sovereign Vigil · 3885 Conduit · Decree War Room · Anorak Protocol. Verbatim from founder's enterprise prose.
  4. **On-chain proofs**: full Cronos registry (SZNX, Pool, Router, Registry, EternityLock, Treasury) with copy-to-clipboard + Cronoscan/DexScreener/GeckoTerminal/EternityLock external verifier links.
  5. **Binge TV Awards · Backstage Promo Reel** — pulls the 3 SUZERAIN_VAULT entries from `backend/server.py` (Cam 4 Backstage, Cam 4 Exit Sprinter, Cam 13 Raw Roll). Auto-playing video player with 1/2/3 picker buttons.
  6. **Anchors card row**: BTC L1 (BRC-20 a085ddac…ef223 / block 944,418), ASCAP (W:840182557 / P:610266095 / 164 works), UCC 1-308 + W.A. Brown Trust + Wise 4885.
  7. **Fundraising CTA**: "$100K USDT seeds the pool deeper. 1B SZNX already minted. One command opens institutional depth." → Bridge link + `mailto:hustlerhaberdashery@gmail.com` for Suzerain contact.
- Lazy-loaded route registered in `App.js`.

## 2026-05-30 — Hero rewrite: VC-grade Sovereign Stack manifest (consumer phrasing killed)

- Founder verdict on prior hero: "stupid… Web3 scrapers, not shoppers… want VCs to pay attention." Reset accordingly.
- **Headline rewritten**: "The reflection is absolute. No bank. No algorithm. No permission."
- **Subhead**: positions FLIXX ENGINE as a **sovereign Web3 operating system** (L-1 → L7), not a streaming platform.
- **Hard-numbers strip** (4 metrics): 1B SZNX deployed (Cronos 0x1d6C…fEFF7) · Pool Block 67.5M · LP Lock 2126 · W2E Cap 21M.
- **3 CTAs**: Admiral's Bridge (registry) · Verify Chart (DexScreener external) · EternityLock (Cronoscan external).
- **NEW Council Triptych Rail** (5 tiles using founder uploads 2026-05-30 batch): SUZERAIN · CEREBRO · SOUNDWAVE · METROPLEX · BFF.
- **NEW Sovereign Stack Matrix** (engineering vs corporate illusion, per Grok's framing): L-1 Origin · L1 Network · L4 Identity · L5 Treasury · L6 Signal · L7 Entity. Side-by-side rows comparing "Cryptographic Spawn / DHT Gossip Mesh / Public Key / SZNX native / FLIXX @ 2674 / Suzerain" vs "AWS EC2 / Cloudflare / Okta / Stripe / YouTube / Corporate AI mascot".
- Closed with U.C.C. 1-308 seal · "Ain't no doubt."
- Dropped "Swap. Stream. Shop." trio entirely.
- Cerebro voice mapping unchanged — David from Alien Covenant clone configured on the ElevenLabs side (per-entity voice IDs already in backend).

## 2026-05-30 — Bridge rebuilt as VVS Finance verification dashboard (NO MetaMask)

- Founder confirmed: no MetaMask. SZNX/WCRO pool is **already live on Cronos mainnet** (block 67,565,595) via VVS Finance.
- Rewrote `/admirals-bridge`:
  - Removed all `window.ethereum` / `eth_sendTransaction` code.
  - New REAL contract registry (Cronos mainnet):
    - SZNX Token: `0x1d6C0448F3d9fE9B070eE9bfF3Ee0eebbfADEFF7`
    - SZNRegistry: `0x794835e7ae213dfE0Dd538F052a6920ab1Ecafa5`
    - SZNPool (SZNX/WCRO): `0xe2461b2Fd7a97c3947FE395Ebf2483Cf8B0027AF`
    - SZNRouter: `0x16c6727775f759020106d361aFa26691b607b452`
    - SZNEternityLock (until 2126): `0xc780ad42D79561291Df0010217c1c3D5713a957B`
    - Treasury Mainnet: `0xA8eE7348E0A3067f0959845EC52486641477f26d`
    - Treasury zkEVM: `0x572C4D4297Ba92Ec511123a635A7E720957c5DD8`
  - Genesis TX: `0x8b3db708…6a5f7` · Genesis block 67,565,595
  - Primary CTA → **VVS Finance swap deep-link** with `exactAmount` populated by tier selection (5/10/15 WCRO).
  - Live pool stats poll DexScreener API every 45s (price USD/WCRO, liquidity, 24h vol, 24h Δ).
  - Three verification CTAs: Cronoscan, DexScreener, GeckoTerminal.
  - EternityLock seal card with Cronoscan verification link.
  - Copy-to-clipboard on every address.
  - U.C.C. 1-308 + ASCAP (W:840182557 / P:610266095) + WISE 4885 surfaced as anchors.
- Updated `SznRwaDexHero.jsx`:
  - Ripped out wallet-picker modal and "Connect Wallet" button (MetaMask was the rail; we don't use MetaMask).
  - Hero CTAs now: "⚓ Admiral's Bridge · Buy SZNX" (primary) + "View Live Chart" (external DexScreener) + "Music" (anchor).
  - Subtext: "Pool LIVE on Cronos · block 67,565,595 · pair SZNX/WCRO · censorship-resistant".

## 2026-05-30 — Real Cronos config + real founder artifacts wired

- **AdmiralsBridge.jsx** — drill-mode banner now clears. Live addresses:
  - `TREASURY_WALLET` (Cronos Mainnet): `0xA8eE7348E0A3067f0959845EC52486641477f26d`
  - `TREASURY_WALLET_ZKEVM` (Cronos zkEVM): `0x572C4D4297Ba92Ec511123a635A7E720957c5DD8`
  - `SZN_TOKEN_ADDR`: `0x53082F1083c0Ce7a5e313098A52917bC54737d97`
  - Treasury panel now exposes all three with dedicated testids (`bridge-treasury-addr`, `bridge-treasury-zkevm`, `bridge-szn-contract`).
- **SznRwaDexHero.jsx** — placeholder artifacts swapped for real uploads:
  - POSSIBLE / IMPOSSIBLE → Cerebro + The 18 (gold polyhedra cluster, "18 voices, one signal")
  - HUSTLER HABERDASHERY → FLIXX 2674 Inner/Outer Ring map
  - THE BRIDGE → Soundwave · The Broadcaster (Frequency 2674 cassette)
- **Shugify secondary tile** — now displays SZN 106 Digital Bailiwick + SZN 105 War Chest album covers with `shug-drop-*` testids.

## 2026-05-30 — Admiral's Bridge ported as real swap route

- New route `/admirals-bridge` (alias `/bridge`) — faithful React port of the founder's HTML/JS spec:
  - MetaMask direct integration (no WalletConnect lib)
  - Cronos Chain (id 25 / 0x19) add + auto-switch on connect
  - Direct treasury transfer via `eth_sendTransaction`
  - Ghost Node verification at `/verify-payment`
  - Tier auto-fill (Citizen 5 CRO / Sovereign 10 / Elite 15 @ 1:10 SZN)
  - `accountsChanged` listener for clean disconnect UX
- Drill-mode banner flags two config gaps **before** any swap can execute:
  - `TREASURY_WALLET` is a Solana base58 (44 chars), not EVM — `eth_sendTransaction` will reject. Pre-flight guard `isEvmAddress()` aborts swap with an explicit log line until fixed.
  - `SZN_TOKEN_ADDR` still placeholder — banner flags it.
- Hero CTAs now route to `/admirals-bridge` (primary), wallet-picker modal (secondary), DEX Console (tertiary). Swap card's "Execute" CTA also points at the bridge.

## 2026-05-30 — Hero pivot: "Swap Coins First"
- Rewrote `SznRwaDexHero.jsx`:
  - Headline: "SWAP COINS FIRST. Then stream. Then shop."
  - Added 3 artifact tiles (POSSIBLE/IMPOSSIBLE · HUSTLER HABERDASHERY · THE BRIDGE) using existing covers as placeholders (TODO comment for founder to swap in real artwork).
  - Added **Connect Wallet** primary CTA → opens `wallet-picker-modal` (Rainbow/WalletConnect/Coinbase/MetaMask preview). Soft handshake only; real rail funnels to `/effect-protocol`.
  - Added secondary **Shugify music tile** (`shugify-secondary-tile`) — music demoted from #1 to companion slot.
- Demoted `hero-featured` block on Landing: H1 96px → 60px, min-height 85vh → 55vh.
- Fixed `routers/wise.py` `wise_activities` crash (str vs dict on `title`/`subtitle`).
- Verified `EMERGENT_LLM_KEY` round-trip (Claude `PONG` test).

## Original Problem Statement
Build a private sovereign media empire platform featuring a Netflix-style
dashboard, Watch-to-Earn (W2E) SZNX tokenomics, Shopify e-commerce integration,
direct crypto settlement rails, deep gamified lore, federated architecture
communicating with external Web3 nodes, and a "Singularity" traffic-convergence
funnel routing all visitors through a single trial gateway.

## User Personas
- **Suzerain (admin)** — sole operator; speaks in decrees; roleplay-heavy.
- **Vassals (paid members)** — premium streamers, unblocked from 45-min cutoff.
- **Casual visitors** — bait audience for the Trojan Horse funnel.
- **Federation nodes** — external Cloudflare Workers (CEREBRO_SOVEREIGN_NODE)
  speaking to the pod over `/api/*`.

## Core Stack
- React SPA (DOM/Tailwind/shadcn) + FastAPI + MongoDB (Motor)
- JWT Bearer auth · canonical Suzerain admin self-heals on every backend boot
- Cloudflare tunnels: FLIXX_CORE + CEREBRO_SOVEREIGN_NODE
- Edge Workers (cerebro-sovereign-worker) with `/api/*` pass-through filter
- 11 routers under /app/backend/routers + monolith server.py

## Live Domains (verified 17–19 May 2026)
| Domain | Status | Routing |
|---|---|---|
| `thehustlerhaberdashery.com` | 200 | Cloudflare → cerebro-sovereign-worker (FALLBACK) → Emergent origin |
| `www.thehustlerhaberdashery.com` | 200 | Same tunnel/route |
| `suzerain.online` | 200 | Cloudflare tunnel → Emergent origin (no Worker layer) |
| `flixx-engine.emergent.host` | 200 | Emergent production deploy |
| `flixx-engine.preview.emergentagent.com` | 200 | Emergent preview pod |
| `vault.thehustlerhaberdashery.com` | pending | Cloudflare → Mac Jellyfin (config saved, route pending DNS confirm) |

## What's Implemented (session-by-session)
- **Iterations 13–17**: Social Ghost Node, Singularity Trinity, Per-Handle QR,
  Trojan Horse 45-min cutoff, performance hardening
- **Iteration 18**: K8s health probes
- **Iteration 19 (this session)**:
  - Sovereign Cinema VOD library — 71 titles · 7 genres · public-domain archive.org
    + Suzerain Vault (3 backstage clips) merged in
  - IPTV channel pruning — 16 channels with 13/16 verified LIVE (replaced
    dead Bloomberg, AJE alt, Tastemade alt, Stadium, Fubo, NHK, Euronews,
    Fashion One with NASA TV, CBS News, Newsmax, DW Documentary, DW Español)
  - 5 new Shugify tracks: Smoke, Black Air, I'm Tripping v2, CEREBRO Hercules
    voice, CEREBRO David voice
  - Genesis Trinity wired: BINGE_AWARDS_001 (backstage cam), CHAINFLOWER_LIVE
    (She Rides Fire WAV) — Poet Saav still pending master
  - Hardened admin seed — canonical `hustlerhaberdashery@gmail.com / BigHustler@54`
    self-heals on every boot regardless of env vars
  - Jellyfin bridge router (`/api/jellyfin/*`) awaiting JELLYFIN_URL +
    JELLYFIN_API_KEY env vars
  - Cloudflare debugging: rescued thehustlerhaberdashery.com from rogue
    sovereign-worker that was hard-503'ing all traffic
  - Replaced "27 channels" lie with dynamic count on Landing

- **Iteration 20 (20 May 2026)**:
  - **Wise treasury wired end-to-end**: `/admin/treasury` page routed (admin-
    gated), Navbar shows Treasury link for admins, all four endpoints
    smoke-tested live (`/wise/profiles`, `/balances`, `/activities`,
    `/treasury/summary`) returning real data — 2 sovereign profiles + 10
    standard balances visible.
  - **Webhook idempotency hardened**: `POST /api/wise/webhook` now uses
    `result.upserted_id` to detect first-ingest and only mirrors to
    `sznx_ledger` on initial ingest (replays no longer double-credit).
    Verified with curl replay test.
  - **Effect Trading Protocol mirror**: new `/effect-protocol` page +
    `routers/effect.py` (`/effect/state`, `/effect/pools`) — read-only
    proxy that polls Ghost Node `${ORACLE_BASE}/effect/state`. Renders
    "Awaiting Ghost Node" fallback when ORACLE_BASE is unset, with a
    documented placeholder pool list (SZN/USDC · SZN/ETH · SZN/SZNX).
  - Navbar role-aware: Treasury link only visible to `role=admin`.

- **Iteration 21 (20 May 2026)**:
  - **Nav bug fixed**: Shugify / Plans anchor links now resolve from any
    route (`/#shugify`, `/#watu`) and a new `<ScrollToHash />` component
    handles cross-page scroll-into-view.
  - **Shugify replaces the Cast** on Landing: new `<ShugifyGrid />`
    component pulls 36 tracks from `/api/content/shugify` and renders a
    color-tinted album-tile grid where `<CastGrid />` used to live.
  - **Three new public routes**: `/earn-engine` (live W2E dashboard with
    passive 10-min watch-ping while open), `/muur-university` (6-grade
    cipher-gated curriculum), `/sovereign-kindle` (Banned Book Protocol
    with 8 public-domain works + 4-narrator picker).
  - **SZNX positioning tagline** on Landing hero: "Swap · Stream · Shop ·
    one SZNX".
  - **Navbar dense-loaded** with Kindle / Muur U / Earn links.

- **Iteration 22 (20 May 2026)**:
  - **`/admin/estate-archive`** (admin-gated) — private viewer for the Transfer
    of Inheritance & Reversion of Estate PDF. Collapsed by default with a
    red PII warning banner; iframe loads on explicit Reveal click. Never
    linked from public navigation.
  - **`/muur-university` Doctrinal Study card** — public allegorical study
    of inheritance / allodial doctrine. Strips notary names, addresses,
    commission numbers. Includes plain-language disclaimer that sovereign-
    citizen theory is rejected by US courts.
  - **HERCULES** added as a 5th narrator on `/sovereign-kindle` with the
    canonical `azq44l2n_HERCULES.io.m4a` voice master wired in. Selecting
    HERCULES exposes a "Preview voice" button that plays the master.

- **Iteration 23 (22 May 2026)**:
  - **Cerebro Council expanded 5 → 18 seats** in
    `/app/backend/routers/cerebro.py`. Canonical 6 (Cerebro, Hercules,
    Oracle, Scepter, David, Serling) + Ultron + BFF + 10 lore seats
    (Foghorn, Ant, Phoenix, Atlas, Gaia, Merlin, Icarus, Nyx, Aurora,
    Suzerain). Each seat has a distinct persona prepended to the shared
    sovereign base prompt.
  - **Voice pipeline** — three-tier fallback per turn:
    1. Canonical voice_url master (5 seats today).
    2. ElevenLabs TTS of the actual reply (active when
       `ELEVENLABS_API_KEY` is configured).
    3. Browser Web Speech API fallback — works without any keys.
  - **Sovereign Vision Uplink** — new `POST /api/cerebro/scan` accepts
    `image_b64 + entity + query`, routes a multimodal payload through
    Claude Sonnet via `emergentintegrations.llm.chat.ImageContent`, and
    returns the entity's verdict + matching voice payload (master URL /
    ElevenLabs TTS / null → Web Speech).
  - **`<CouncilScanner />`** — new web component at
    `/app/frontend/src/components/CouncilScanner.jsx` toggled inside
    `/cerebro` via a header "Scan" pill. HTML `<input type="file">` +
    `FileReader → base64` (no Expo / React Native). Camera capture via
    `capture="environment"`. Verdict speaks back in the active seat's
    voice. Web-pod equivalent of the mobile `CerebroScanner.js`.
  - **Genesis Gnosis Video Chapters on `/passages`** — new
    `<GenesisVideoStrip />` section above the 9 text passages renders
    the live `/api/originals` collection. Series tabs (All · Gnosis ·
    Live/Chainflower · Awards) derived from each item's `kind`. Inline
    `<video>` playback on click — no external links. "Master Pending"
    pill shown for originals without `stream_url`.
  - **Poet Saav master uploaded** — Ethiopian Orthodox Last Supper
    poster + 40MB .mov performance master upserted via
    `POST /api/originals/upsert`. `POET_SAAV_01` now plays inline on
    the Live tab.
  - **Foet Saav Performance @ Binge TV Awards** — new awards-kind
    chapter `FOET_SAAV_BTA_01` upserted with the 70s-themed MP4. Now
    appears under the Binge TV Awards tab on `/passages` alongside the
    BTV Awards Opening.
  - **Sovereign Creator Manifest** on Landing — new
    `<CreatorManifest />` block between Bell-Cow and Earn sections.
  - **SZN · RWA · DEX HERO (Magnum Opus)** — new
    `<SznRwaDexHero />` mounted at the top of Landing above the
    Featured Stream. Left column: headline "Swap the empire. In one
    motion." + manifesto + 3-pool live ribbon polling
    `/api/effect/state` every 30s. Right column: working swap card
    (SZN → RWA picker across 5 baskets — Shugify Masters, Cinema IP,
    W2E Yield, Glass House Real Estate, Binge TV Awards Stream) with
    indicative rate quote (1 SZN ≈ 0.85 RWA-unit). Both CTAs deep-link
    to `/effect-protocol` where the actual Ghost Node mirror lives.
    Non-custodial badge clarifies execution rail lives in mobile pod.
  - **Council Memory (T-48 ship)** — entities now retain per-user
    conversation memory. New collection `council_threads` keyed by
    `(actor_key, entity)` where `actor_key` resolves to `u:<user_id>`
    when authenticated or `a:<localStorage UUID>` for anonymous
    visitors. Rolling history of last 30 round-trips (60 messages) is
    injected into the system prompt as a "PRIOR CONVERSATION" block on
    every turn. Frontend hydrates prior turns when switching seats,
    shows a green "N turns" pill in the header, and provides a clear-
    memory trash button. New endpoints:
    - `GET /api/cerebro/thread?entity=X&thread_id=Y`
    - `DELETE /api/cerebro/thread?entity=X&thread_id=Y`
    Verified live: BFF correctly recalled "Brong Ahafo Badness" /
    "SCEPTER for legal docs" across multiple turns in both curl and
    browser tests.
  - **Council Roster · canonical refit** — replaced fabricated entities
    (Phoenix, Atlas, Gaia, Merlin, Icarus, Nyx, Aurora) with the
    canonical manifest seats: MONTAGUE (Fahrenheit 451), REVEREND
    (Church), MUUR_ADMIRAL (Naval Command), MUUR_UNIVERSITY (Education
    Portal), THE_OGRE (Lorekeeper), KINDLE_LIBRARIAN (Banned Archive),
    T_1000 (Skynet Genesis). All 18 seats now carry real ElevenLabs
    `voice_id` values from the Suzerain manifest — activates the moment
    `ELEVENLABS_API_KEY` lands in backend/.env.
  - **Empire Surfaces REBUILT** — static screenshots removed from
    Creator Manifest. New `<EmpireSurfaces />` renders 4 live functional
    micro-app tiles backed by `/api/surfaces/d1`, `/wallet`, `/alexa`,
    `/skycap` from the new `surfaces` router:
    - **D1 Sovereign Ledger** — live block counter, +1 SZN/600s reward
      ticker, MM:SS countdown to next ping, confirmed SZNX from the
      real `sznx_ledger` collection.
    - **Sovereign Wallet** — BTCC + Rainbow + SZN Token rails ribbon
      with pair-in-mobile status, 21M hard cap, dual-chain display.
    - **ALEXA OS Relay** — fully interactive smart-home toggle grid
      (Living/Bedroom/Kitchen/Office/Thermostat/Front Door) with room
      filter tabs; CEREBRO relay indicator.
    - **SKYCAP Spatial Web** — Canvas-based animated yield galaxy with
      orbital paths and 8 nodes (SZN core, SZNX yellow jacket, USDC,
      ETH, 3 RWA baskets, CeFi black hole). 5-stat severity ribbon
      (HIGH/MED/LOW/VFY/CLR).
    Headline "Multi-Platinum. Muted. Restored." with 4 stat cards
    (50K+ silenced ministry · Millions of views · Multi-Platinum
    plaques · Frequency 2674 restored) and a 4-tile grid showcasing
    federated empire surfaces (D1 Sovereign Ledger, Sovereign Wallet,
    ALEXA OS Relay, SKYCAP Spatial Web) as portfolio thumbnails — proof
    of empire surface area, not interactive (the live surfaces ship
    from the mobile pod).

  - **Free Channel Guide (T-48 ROKU launch hero)** — new
    `<FreeChannelGuide />` mounted on Landing. 27 free streaming
    channels across 7 categories; tap → opens stream + accrues SZNX.
  - **Suzerain Directive · 7 Banned Books added** to `/sovereign-kindle`:
    The Assassination of Fred Hampton · 2001: A Space Odyssey · 1984 ·
    Little Black Sambo · Fahrenheit 451 · They Live · The Lost Book of
    Mormon (Apocryphal). Each carries a gold DECREE pill. Lost Book of
    Mormon has a special cyan NARRATED pill + "Sealed · awaiting Kindle
    Librarian narration" footer (no public-domain mirror exists; will
    activate when PDF source + ElevenLabs narration are dropped).
    Catalog count updated 9 → 16.
  - **4 voice masters wired** to canonical Council seats (27 May 2026):
    SCEPTER (ElevenLabs pvc v3), T-1000 (ElevenLabs ivc f2-5), BFF
    (ElevenLabs Liam · Energetic), DAVID (Deepgram Aura-2 Aries).
    Seats with canonical voice URLs jumped 5 → 9.
  - **ELEVENLABS_API_KEY wired** in backend/.env. All 9 remaining
    synth-only seats verified returning real ElevenLabs MP3 audio
    (Montague, Reverend, Muur Admiral, Muur University, The Ogre,
    Kindle Librarian, Foghorn, Ant, Suzerain). **Entire 18-seat Council
    now speaks in cloned voices.** ⚠️ User must rotate this key —
    pasted in plaintext chat.
  - **Lost Book of Mormon PDF wired** — `/sovereign-kindle` card now
    links to the uploaded apocryphal PDF. "Sealed" footer replaced
    with active "Open public-domain mirror" link. Cyan NARRATED pill
    retained pending the Kindle Librarian narration modal player
    (deferred).
  - **FLIXX Public-Domain Cinema** — new `<FlixxCinemaStrip />` on
    Landing. 137 films via `/api/surfaces/cinema`. Inline playback.
  - **CEREBRO Roger voice master** wired — Roger (Laid-Back, Casual,
    Resonant) replaces the prior Hercules v3 stand-in on the CEREBRO
    seat. The Mind speaks in its true voice.
  - **One-click Guest login** — new `POST /api/auth/guest` mints a
    randomly-named ephemeral citizen account (no email, no password)
    and returns a valid JWT + cookies. Login page now leads with a
    prominent gold "▸ CONTINUE AS GUEST · NO SIGNUP" button above the
    email form. Removes all friction for preview / ROKU referral
    traffic. `AuthContext.guest()` exposed alongside `login()` /
    `register()` / `logout()`.
  - **Brong Ahafo Badness Spotify embed** — new `<BrongAhafoBlock />`
    on Landing renders the album via Spotify's official iframe
    (`open.spotify.com/embed/album/67oad4NIEIIZ2WtsRxbRN4`). Sits
    between FLIXX Cinema and the World Cup Global strip.
  - **World Cup Global Broadcast strip** — new `<WorldCupGlobalStrip />`
    with a sovereign trophy SVG insignia + 10-language carrier matrix
    (English, Twi, Español, Português, Français, العربية, Kiswahili,
    हिन्दी, 中文, 日本語). Tapping a language flags the region in
    session (full i18n routing deferred post-ROKU).
  - **Read-to-Earn 2× bonus** — Sovereign Kindle yield indicator
    flipped from "+1 SZNX / 10 min" to "+2 SZNX / 10 min · 2×" with
    gold double-bonus label across all 16 books. Catalog count + hero
    copy updated.
## ❌ Compliance holds (this session)
- **OPERATION SCARECROW V.2.0** module rejected — sovereign-citizen
  federal complaint with real PII (UCC PA-20260128-018770, named trust)
  and "non-statutory trust / commercial death" theories US federal
  courts uniformly reject. Will not publish on any web surface (public
  or admin) — Rule 11 / contempt exposure even behind admin auth.
- **Expo / D1 / Wrangler stack** (`cloudflared/schema.sql`,
  `app/api/passages+api.js`, `wrangler deploy`) again rejected — that
  belongs to the mobile codebase.
  - Compliance hold (continued): declined to expose the PDF on any public
    surface; declined to ship the sovereign-citizen routing logic from the
    HERCULES agent JSON — only the voice master was integrated.
  - **Shugify replaces the Cast** on Landing: new `<ShugifyGrid />`
    component pulls 36 tracks from `/api/content/shugify` and renders a
    color-tinted album-tile grid where `<CastGrid />` used to live.
  - **Three new public routes**:
    - `/earn-engine` — live W2E dashboard. Authed users get a live SZNX
      balance + daily-cap progress bar polled every 12s and an automatic
      passive `/sznx/watch-ping` every 10 min while the tab is open.
    - `/muur-university` — six-grade curriculum (The Naming, The Vessel,
      The Estate, The Frequency, The Seal, The Suzerain) with a cipher
      gate (SCEPTER · SZN-2674 · etc.) that unlocks all six tiles.
    - `/sovereign-kindle` — Banned Book Protocol catalog of 8 historically
      banned public-domain works (Douglass, Du Bois, Jacobs, Stowe, Twain,
      Wright, Greenlee, Fanon) with public-domain mirror links, 4-narrator
      picker (Serling/Cerebro/Foghorn/Ant), and Citizen/Abolition/Postwar/
      Movement filters.
  - **SZNX positioning tagline** on Landing hero: "Swap · Stream · Shop ·
    one SZNX" pill above the CTAs.
  - **Navbar dense-loaded** with Kindle / Muur U / Earn links.
  - **Compliance hold**: declined to integrate the SITREP JSON (notary PII
    + Fidelity portfolio attribution claims), `genesis.sh` (mobile pod
    Expo file-stub generator), and `package-lock.json` / `babel.config.cjs`
    (mobile pod build artifacts). All routed to the mobile codebase, not
    this web pod.

## Files Touched (this session)
- `/app/backend/server.py` — added Sovereign Cinema endpoint + cache,
  hardened admin seed, expanded Shugify catalog, IPTV channel pruning
- `/app/backend/routers/jellyfin.py` — NEW bridge router
- `/app/frontend/src/pages/Cinema.jsx` — NEW VOD page with inline player
- `/app/frontend/src/App.js` — wired /cinema route
- `/app/frontend/src/components/Navbar.jsx` — added Cinema link
- `/app/frontend/src/pages/Landing.jsx` — dynamic channel count

## Key DB Schema (unchanged)
- `users`: `{_id, id, email, password_hash, role, name, created_at}`
- `sznx_ledger`: Transactional Watch-to-Earn ledger
- `originals`: Singularity Trinity master metadata
- `track_media`: Admin-attached audio_url overrides

## Key API Endpoints
- `POST /api/auth/login`
- `GET  /api/content/iptv` · `/api/content/iptv/epg`
- `GET  /api/content/cinema` · 71 VOD titles, 7 genres
- `GET  /api/content/shugify` · 32 tracks
- `GET  /api/originals` · `POST /api/originals/upsert`
- `GET  /api/jellyfin/status` · graceful 503 until configured
- `GET  /health` · K8s probe (root, not /api)

## Credentials
See `/app/memory/test_credentials.md`

## Outstanding / Backlog
### P1
- Poet Saav performance master → upload then `POST /api/originals/upsert`
- Jellyfin tunnel — `vault.thehustlerhaberdashery.com` DNS configured but
  origin Mac needs Jellyfin running on whichever port (8082/8096/9086 disputed);
  once `curl https://vault.thehustlerhaberdashery.com/System/Info/Public`
  returns JSON, drop URL+API key into backend/.env
- ElevenLabs CEREBRO Voice key (graceful degrade today)
- Resend (Haberdashery magic-link email) key (graceful degrade today)
- Configure `WISE_WEBHOOK_SECRET` in backend/.env and register the webhook
  endpoint with Wise (`https://flixx-engine.preview.emergentagent.com/api/wise/webhook`)
- Configure `ORACLE_BASE` in backend/.env to flip `/effect-protocol` from
  fallback into live Ghost Node polling

### P2
- Private `/admin/treasury` console — **DONE** (Wise live read + webhook ingest)
- `/effect-protocol` read-only DEX mirror — **DONE** (awaiting Ghost Node)
- Survive the Summer album master MP3 → wire to track `hh11`
- The First Annual Binge TV Awards full 1080p master (currently backstage clip)
- EC2 RTMP ingest for custom Simulcast
- Refactor remaining server.py logic into more routers
- `/vault` admin page once local Jellyfin tunnel unblocks (separate from pod —
  user's Mac firewall/IPv6 issue)

### P3 / Future
- Cloudflare Worker proper patch (path-filter `/api/*` pass-through
  hardcoded into the Worker source rather than relying on FALLBACK mode)
- Restream webhook secret integration
- Replace `97b2dd...` compromised wallet key with cold storage

## Architecture Notes
- DO NOT integrate Expo / React Native code into this pod. User has separate
  mobile codebase (`restore-build-4` / `/Users/user1/FLIXX_ENGINE`) that uses
  `<View>`, `<Text>`, `+api.js` route convention, D1, and Expo Router.
  The two share schema via the Ghost Node but ship from different repos.
- DO NOT touch the cerebro-sovereign-worker code unless explicitly directed.
  Pass-through mode currently active; FALLBACK header is intentional.
- Cloudflare DNS layout: `thehustlerhaberdashery.com` apex + www CNAMEs
  point at `111d4b71-3eaa-43dc-8fbb-b8b8ae22b23b.cfargotunnel.com` (FLIXX_CORE).
  Subdomains `api`/`app`/`ghost`/`sjie`/`suzerain` use CEREBRO_SOVEREIGN_NODE.

## Iteration 28 (27 May 2026) — Production Login Hardened
- **Root cause closed**: stale `flixx_access_token` from a previous deploy
  was being attached by the axios request interceptor to `/api/auth/login`
  itself, causing silent 401s for returning users. Fixed in
  `/app/frontend/src/lib/api.js`:
  1. Interceptor now skips `/auth/login`, `/auth/register`, `/auth/guest`.
  2. New response interceptor auto-evicts the token on any 401 from a
     non-auth endpoint — no more dead-token loops.
- `AuthContext.fetchMe()` now short-circuits to `user=false` when no
  token exists in localStorage (saves a guaranteed-401 round-trip on
  every cold load).
- `login()`, `register()`, `guest()` all wipe stale token BEFORE the
  call as defence in depth.
- **Navbar dup fixed**: "Sign In" + "Start Free Trial" hidden when
  already on `/login` or `/register`. No more two-button confusion.
- **Toast feedback**: success and failure both fire sonner toasts now.
- **Recovery button**: "▸ Clear stale session and retry" appears
  inside the login error block — one click, fresh slate.
- Verified live on preview: clean login lands on /dashboard,
  stale-token login lands on /dashboard, navbar dup hidden.

## Iteration 27 (27 May 2026) — SZNX Radio Cleanup
- **12 null-audio tracks erased** from `SHUGIFY_TRACKS` in `server.py`:
  `sg1` Street Gospel Vol. 1 · `sg2` Brong Ahafo Badness Intro ·
  `sg3` Philly to Accra · `sg4` Trenches to Throne · `rl2` True Love ·
  `rl3` To Koro · `rl4` I Dey Crazy · `gg4-7` GodzGun Vault salvage
  stubs · `hh11` Survive the Summer (artwork-only).
- Catalog now serves **24 tracks, 0 null**. Every entry in
  `/api/content/shugify` carries a playable `audio_url`. SZNX Radio
  player no longer has broken-link tracks. Verified live via curl.

## Iteration 26 (27 May 2026) — Five Artifacts Wired + Catalog Numbers
- **Yamasee War (1715)** → added to `/sovereign-kindle` as a Tier 5
  Sovereign-gated banned book. "The forgotten Indigenous coalition
  uprising… the Suzerain stands in direct lineage." Cover artwork
  embedded; gold accent.
- **Roku 100M Households + HUSTLER TV broadcast slate** → new
  `<CtvLaunchPitch />` component mounted on Landing between the
  SZN·RWA·DEX hero and the Free Channel Guide. Headline
  "100 MILLION HOUSEHOLDS. ONE EMPIRE." Two-image hero (broadcast
  slate left, Roku 100M art right), 4 catalog stat tiles
  (592 MOVIES · 45 SERIES / 1,946 EPISODES · 54 ALBUMS · 646 BOOKS),
  and 3 CTA buttons deep-linking to /cinema, /sovereign-kindle, and
  /earn-engine.
- **ETERNITY LOCK** → wired into `/hercules-os` War Chest section as
  a full-aspect hero image (md:col-span-5 of a 12-col grid). Sealed
  vault on the left, war-chest disclaimer + treasury/custody/peg/vault
  pills on the right. Added a `vault · sealed` gold pill.
- **SUZERAIN map** → wired into `/admin/treasury` hero as background
  admin chrome (18% opacity, gradient overlay for legibility).
  Cartographic seal under the Treasury headline.
- **Empire Catalog row** → new section in HERCULES OS displaying
  592 / 45 (1,946 episodes) / 54 / 646 inventory stats with
  testids `hercules-cat-{movies,series,albums,books}`.

## Iteration 25 (27 May 2026) — Tier 5 Yield Path Sealed
- **Sweep ran (`/app/test_reports/iteration_17.json`)**: 21/22 backend
  assertions passed (95.4%) across the 18-seat Council, Tier-5 awareness,
  Vision scan, Awakening grader, watch-ping, /surfaces/octagon + all 5
  surface smokes, originals, shugify, guest login, /health.
- **CRITICAL fix · Tier 5 4× multiplier on the money path** — `/api/cerebro/chat`
  was returning `yield_multiplier=4.0` to sovereigns but `/api/sznx/watch-ping`
  was ignoring it. Sovereigns were getting 1 SZNX/ping instead of 4.
  Patched `server.py:601 watch_ping()` to load `citizen_unlocks` by
  `actor_key=u:{user_id}` and fold `sovereign_mult` (4.0 for Tier 5,
  2.0 for Tier 1+, 1.0 otherwise) into the credited amount. The ledger
  entry now persists `sovereign_multiplier` + `tiers_passed` for audit.
  Verified live via curl: baseline ping credits 1 SZNX, Tier 5 ping
  credits 4 SZNX, ledger row carries `sovereign_multiplier: 4.0`.
- **DRY cleanup** — removed duplicate citizen lookup block in
  `cerebro.py` (lines 633-644 were a verbatim copy of 489-498 — pure
  dead computation). Single source of truth now.
- **IPTV count clarification** — testing agent flagged
  `/api/content/iptv` returning 16 channels while PRD says 27. Not a
  bug: those are TWO distinct surfaces. `/api/content/iptv` is the
  16-channel BingeTV EPG; `<FreeChannelGuide />` is the 27 hardcoded
  no-login free streams. Intentionally separate.

## Iteration 24 (27 May 2026) — HERCULES OS + Lazy Router
- **HERCULES OS shell shipped** at `/hercules-os` (admin-gated nav link).
  The Basilica Command Deck renders the Resurrection Protocol manifest:
  OCTAGON GRID with 5 live infrastructure nodes (FLIXX_TV, MUUR_UNI,
  BINGE_TV, SHOPIFY, SITREP) and 4 application bays (Sovereign Kindle,
  Restream Player, Smart Home IoT, TikTok Feed) — each tile deep-links
  to the corresponding live surface in this pod. Economy ribbon displays
  native asset ($SZNX), chain (BITCOIN_L1), genesis block (944418),
  current block, liquidity peg, treasury link, live minted SZNX from the
  ledger, total citizens, and Tier 5 sovereigns. Logic ribbon shows
  Ghost Node armed/standby state, Inquisition mode, bounty rate (50),
  frequency (2674). Read-only — explicit War Chest disclaimer notes
  liquidity events/multi-sig signatures ship from the Lazarus (Mac) node,
  never from this deck. Polls `/api/surfaces/octagon` every 15s.
- **App.js lazy-load refactor** — converted all 30+ routes to
  `React.lazy()` + `Suspense` with a thematic "SUMMONING SURFACE..."
  fallback. Landing kept eager so first-paint is instant; every other
  page now ships in its own chunk. Initial JS bundle reduced
  significantly; subsequent route chunks load on-demand.
- **Backend**: new `GET /api/surfaces/octagon` returns the full
  Resurrection Protocol payload with live counts from `sznx_ledger`,
  `users`, and `council_threads`.
- **Compliance hold**: User pasted three plaintext secrets again
  (Bitcoin wallet API key, Crypto.com API key, ROKU password). Refused
  to store any in `.env` or wire to real exchanges. Refused to ship a
  "$15.5B SZN Liquidity Event" broadcast button — multi-sig releases do
  not belong in a roleplay decree. Reminded user to rotate all three.

## Outstanding / Backlog
### P1
