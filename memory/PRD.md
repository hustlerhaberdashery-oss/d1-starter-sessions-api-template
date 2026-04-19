# FLIXX ENGINE · SSP SCEPTER PHOENIX GLOBAL — PRD

## Original Problem Statement
Build a sovereign-themed media-streaming + watch-to-earn platform modeled on Watu
(https://filmafrica.preview.emergentagent.com/) and extended with the FLIXX ENGINE ecosystem
(Frequency 2674 · Block 944418 · Dual-Wield sealed). Landing + Auth + Dashboard must expose
8 modules in strict order.

## Architecture
- **Backend**: FastAPI (`/app/backend/server.py`), MongoDB via motor, JWT (HS256) + bcrypt auth,
  httpOnly cookies + Bearer fallback, seeded sovereign admin on startup.
- **Frontend**: React 19 + React Router 7, TailwindCSS, Shadcn UI, Unbounded + Azeret Mono fonts,
  AuthContext + ProtectedRoute, holographic-cyberpunk palette
  (obsidian #050505 · cyan #00F0FF · crimson #FF2A2A · acid #CCFF00).

## User Personas
1. **Sovereign / Admin** — seeded (sovereign@flixx.engine / FLIXX2674); oversees estate.
2. **Citizen** — signs up, watches promos, earns SZNX, browses 8 modules.

## Core Requirements (static)
- Watu-style cinematic dark landing with hero + feature trio + CTAs.
- Signup / Login / Protected dashboard.
- 8 modules in strict order: CerebroLiveNode, IPTVPlayer, SZNXPromoPlayer, HaberdasheryShoppe,
  UltronHive, ZionContentGrid, ShugifyPlayer, DJSoundwaveVault.
- MOCKED SZNX ledger (MongoDB): 1 SZNX / watch-ping, cap 20/day, chain=CRONOS, ledger=D1_SOVEREIGN.
- Sovereign Seal footer: BLOCK 944418 · FREQ 2674 · DUAL_WIELD.

## What's Been Implemented (2026-04-19)
- ✅ JWT auth: register/login/me/logout/refresh with bcrypt hashing + seeded sovereign admin.
- ✅ SZNX watch-to-earn endpoints: /sznx/balance, /sznx/watch-ping, /sznx/ledger with daily cap.
- ✅ Content endpoints for all 8 modules (cerebro/iptv/zion/shoppe/hive/shugify/dj-vault).
- ✅ Landing page (hero, marquee ticker, feature trio, module preview, big CTA, Sovereign Seal).
- ✅ Login/Register forms (prefilled sovereign creds for demo).
- ✅ Dashboard: welcome header + SZNX balance card with daily progress + Cerebro strip + module grid.
- ✅ ModulePage with bespoke body per module (Cerebro telemetry, IPTV grid+active channel,
  SZNX player that actually credits the ledger, Shoppe grid, Hive 6-seat grid, Zion poster grid,
  Shugify player with now-playing, DJ Vault mix grid).
- ✅ Navbar with live SZNX ticker & balance.
- ✅ Holographic cyberpunk aesthetic per design_guidelines.json.
- ✅ 21/21 backend tests + 6/6 frontend flows pass.

## Backlog — Prioritized
**P0**
- Real Cronos L1 settlement for SZNX rewards (replace MOCKED ledger).
- Explicit CORS origins for production (currently '*').
- Atomic daily-cap enforcement (currently read-modify-insert).
**P1**
- Metaverse room (/metaverse.html) · 34 entities · 3 rings · WebXR AR/VR armed.
- Stripe / M-Pesa / USDT payment flows for 48-hour trial conversion.
- Cerebro real voice-AI streaming (currently static telemetry).
- Jellyfin SSO + real IPTV channel streams.
- Roku channel 858946 (PCRDTJV) device registry.
**P2**
- Ultron Hive agent realtime websocket council feed.
- SZNX inscription minting / Bitcoin Ordinals gallery.
- Haberdashery Shoppe Shopify sync.

## Next Tasks
- Choose a real payment integration to wire the 48-hour trial conversion.
- Decide on-chain rails (Cronos wallet/contract) vs keep demo ledger.
- Expand content library beyond demo placeholders.

## Update · 2026-04-19 (DFX Handshake)
- ✅ DFX-SZNX Partner Signature `DFX×SZNX/2674` baked into JWT claims + /auth/me.
- ✅ GET /api/partnership returns DFX directives + OPERATIONAL_EXCELLENCE status.
- ✅ GET /api/content/sectors — Carlin + Star Wars + SZNX Promo W2E sectors.
- ✅ POST /api/sznx/watch-ping accepts `sector` and writes it to the ledger.
- ✅ GET /api/membership/tiers — SZN Global + WATU Africa 3-tier matrix, accepted/rejected rails, WATU Airtel→SZN onramp.
- ✅ DFX marquee banner on Landing (top).
- ✅ Membership section with SZN Global + WATU Africa tiers, crypto-only badges, Fiat 410_GONE badge, 4-step WATU onramp.
- ✅ SZNXPromoPlayer has sector switcher (Carlin · Star Wars · SZNX Promo) with poster backdrop + color theming.
- ✅ Sovereign Seal footer shows SZNX_METAVERSE × DEFIANCE_DFX + Treasury 5AW1...wbwc + Signature DFX×SZNX/2674.
- ⚠️ NOT DONE (MOCKED / needs creds):
  - "Post DFX×SZNX partnership to X" — requires Twitter/X API credentials + consumer keys.
    If desired, provide X dev creds (or I can wire it via integration playbook).

## Update · 2026-04-19 (Mainstream Rebrand → Hustler Haberdashery)
- ✅ Full UI rebrand to mainstream streaming-app aesthetic; dropped sovereign/cybergod/gnosis copy from visible UI.
- ✅ Color system swapped: black/red (#E50914) primary, blue (#29ABE2) accent, green (#22C55E) for SZN earn, gold (#F5C518) ratings.
- ✅ Official HH logo wired into Navbar + Footer.
- ✅ New Landing section order: Hero (Brong Ahafo Badness featured) → Free Live TV → On Demand Library → Watch-to-Earn banner → Online Retail Shoppes → Shugify (Top Tracks + DJ Mixes) → WATU Plans (Global tiers + Africa onramp block) → Roku strip → Footer.
- ✅ Mainstream content rename: IPTV channels (HH Live, Africa 24, Kung Fu Kingdom, Cinema Noir, Nairobi Today, etc.), posters (Brong Ahafo Badness, Black History: Uncut, etc.), products (HH Signature Hoodie, Haberdashery Crewneck, Classic White Pullover), DJ mixes (WATU Afrobeats, East Africa Late Night, Philly x Nairobi Crossfade), Shug White tracks, Creators (Shug White, Hood Associates, DJ Nightsky, Amina K., Brother Malik, Priya S.).
- ✅ Module display names mainstreamed: Live Stream, Free Live TV, Watch & Earn, Shop, Creators, On Demand, Shugify, DJ Mixes (backend keys preserved).
- ✅ Admin display name updated to "Admin" (was "Ultron Prime").
- ✅ Roku Channel 858946 / Code PCRDTJV strip with "Add to Roku" CTA.
- ✅ Cloudflare Warp Tunnel 10.0.0.92 referenced in Live Stream module + footer.
- ✅ 28/28 backend tests pass; all major frontend flows validated.

## Backlog Update
- P0: Wire real Cronos L1 SZN settlement (replace MOCKED ledger).
- P0: Strip remaining "FLIXX/SSP/Sovereign" labels from API payloads if a fully neutral API surface is required (currently in `/api/sovereign/seal`, FastAPI app title, partner_signature on /auth/me).
- P1: Atomic daily-cap enforcement (use Mongo $inc on a counter doc).
- P1: Real X/Twitter post wiring (needs API credentials).
- P1: Stripe + M-Pesa Daraja API integration for the WATU onramp (currently link to https://app.thehustlerhaberdashery.com/watu).
- P1: Shopify storefront sync for Online Retail Shoppes (HH Signature Hoodie, etc.).
