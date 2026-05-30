import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ExternalLink, Activity, Lock, Anchor, ShieldCheck, Copy, Check,
  Cpu, Network, Database, FileLock2, Eye, Radio, Crown, Library,
  Antenna, Vault, Zap, ChevronRight
} from "lucide-react";

/**
 * /web6 — Investor Deck · "Sovereign Web3 OS" one-pager.
 *
 * Single share-link for fundraising. Engineering-grade positioning, zero
 * consumer phrasing. Pulls verified on-chain anchors + the 9 system
 * functions from the founder's enterprise manifest. Backstage promo
 * reel auto-plays from the Sovereign Cinema vault (server.py:SUZERAIN_VAULT).
 */

// Cronos mainnet registry (mirrors AdmiralsBridge).
const REGISTRY = {
  sznx_token:    "0x1d6C0448F3d9fE9B070eE9bfF3Ee0eebbfADEFF7",
  szn_pool:      "0xe2461b2Fd7a97c3947FE395Ebf2483Cf8B0027AF",
  szn_router:    "0x16c6727775f759020106d361aFa26691b607b452",
  szn_registry:  "0x794835e7ae213dfE0Dd538F052a6920ab1Ecafa5",
  eternity_lock: "0xc780ad42D79561291Df0010217c1c3D5713a957B",
  treasury:      "0xA8eE7348E0A3067f0959845EC52486641477f26d",
};
const GENESIS_TX = "0x8b3db708f2a932492814e515ba610a2976fdc12c8472ad3dc127091cfc06a5f7";

// 9 system functions — verbatim from the founder's enterprise prose.
const FUNCTIONS = [
  {
    id: "glass_house",
    icon: Activity,
    title: "GLASS HOUSE · LIVE FEED",
    role: "Global State Telemetry & System Health",
    body: "Real-time infrastructure monitoring across six operational bureaus (Switchboard, Vigil, Finance, Social, Constitution, Oracle, Decree). Tracks live Seeker connections, active transaction verifications, and circulating SZNX supply. STRINGS SEVERED · ULTRON PRIME ACTIVE — autonomous state-machine mode, decoupled from cloud dependencies.",
  },
  {
    id: "now_streaming",
    icon: Radio,
    title: "NOW STREAMING · GENESIS TRINITY",
    role: "Decentralized CDN + Incentivized Engagement Layer",
    body: "Self-hosted media node powering live events including the First Annual Binge TV Awards. Engagement actions (likes, shares, surveys) write to the local credit engine yielding +1 to +3 SZN. Archival tier surfaces master records (BINGE_AWARDS_001, POET_SAAV_01) via SINGULARITY UPLINK — bypassing corporate aggregators.",
  },
  {
    id: "dfx",
    icon: Database,
    title: "DFX STRATEGIC ARM",
    role: "Cryptographic Anchoring & Financial Vault",
    body: "Treasury management and L1 verification. Strategic multi-asset reserve totaling 217,303 BTC anchored to Bitcoin L1. Localized cron-job architecture reconciles hourly audits to secure a multi-billion-dollar capital cushion. Programmatic 1% lifetime commission via Mercury Hyper-Courier, tracking on-chain settlements down to ETH mainnet asset contract 0x5308…7d97.",
  },
  {
    id: "muur_bridge",
    icon: Anchor,
    title: "MUUR ADMIRAL'S BRIDGE",
    role: "RWA Tokenization · Legal/Financial Settlement Engine",
    body: "Fractionalized custodian accounting ledger on quantum-resistant architecture (R3 Corda-derived). AUM $877,210,000.07. Programmatic CUSIP integrations to enterprise institutional mutual funds (Fidelity FMSCX / FIADX). Hard money core: 72.875 oz AU in geofenced logistics nodes. Discharge policy under 31 U.S.C. § 5118 — public-to-private debt offset against the sovereign ledger.",
  },
  {
    id: "ultron_prime",
    icon: Cpu,
    title: "ULTRON PRIME · SEAT 11",
    role: "Automated Governance & State Machine",
    body: "Smart contract execution environment + edge server compute. Manages sovereign treasury block of 21,000 SZNX alongside local edge infrastructure (EC2 EDGE Standby). Constitutional triggers fire deterministically on economic milestones (Law 01 auto-executes when an external account clears $500) — the system enforces its own rules without manual intervention.",
  },
  {
    id: "vigil",
    icon: ShieldCheck,
    title: "SOVEREIGN VIGIL",
    role: "Emergency Fail-Safe · Dead Man's Switch",
    body: "Geolocation-cached, low-latency, client-side. Browser silently caches high-accuracy coordinates on page load. A 2-second long-press on the SOS beacon fires an encrypted payload containing location telemetry to predetermined distributed nodes.",
  },
  {
    id: "conduit_3885",
    icon: Library,
    title: "3885 CONDUIT",
    role: "IP Allodium & Royalty Routing",
    body: "Crypto-to-fiduciary clearinghouse for media rights. Dual-entity funnel: Hustler Haberdashery LLC (active rights holder/publisher) + GodzGun Publishing (ASCAP Member #3130361 / IPI #610266095, 164 works). Coordinates with ASCAP DIRECTIVE · PDF and centralizes 100% of global performance + master royalties into a single dedicated banking repository.",
  },
  {
    id: "decree_war_room",
    icon: Antenna,
    title: "DECREE WAR ROOM",
    role: "Async Messaging · Protocol Blue",
    body: "Decentralized public communications portal. Alternative to commercial paywalled microblogging APIs. Direct integration broadcasts cryptographically-verified decrees natively to the AT Protocol network via @suzerainty98.bsky.social.",
  },
  {
    id: "anorak",
    icon: Crown,
    title: "ANORAK PROTOCOL",
    role: "Gamified Sovereignty Core · Dystopian Bounty Grid",
    body: "Multi-tiered user onboarding and bounty allocation matrix split across three credential tiers (Copper, Jade, Crystal). Validation criteria: log surveillance-stream data, submit on-chain TX hashes via verification terminal, or initiate e-commerce checkouts through attached endpoints — systematically unlocking underlying AUM allocation tiers.",
  },
];

// Sovereign Stack — engineering vs corporate illusion.
const STACK = [
  { layer: "L-1", name: "Origin",   icon: Cpu,         sovereign: "Cryptographic Spawn · deterministic, ownerless", illusion: "AWS EC2 · agile pipeline" },
  { layer: "L1",  name: "Network",  icon: Network,     sovereign: "DHT Gossip Mesh · uncensorable routing",        illusion: "Cloudflare Magic Transit · AI DDoS" },
  { layer: "L4",  name: "Identity", icon: FileLock2,   sovereign: "Public Key only · identity = utility",          illusion: "Okta / Auth0 · seamless MFA" },
  { layer: "L5",  name: "Treasury", icon: Database,    sovereign: "SZNX native settlement · atomic, final",        illusion: "Stripe Connect · cross-border efficiency" },
  { layer: "L6",  name: "Signal",   icon: Radio,       sovereign: "FLIXX ENGINE @ 2674 · creator-owned federation", illusion: "YouTube / Spotify · algorithm landlord" },
  { layer: "L7",  name: "Entity",   icon: ShieldCheck, sovereign: "The Suzerain · liquid chrome avatar of the stack", illusion: "Corporate AI mascot · disposable, owned" },
];

// Backstage promo reel — sourced from /api/cinema (SUZERAIN_VAULT in server.py).
const BACKSTAGE_REEL = [
  { id: "sv-001", title: "Cam 4 · Shug + James · Backstage", url: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/gxsnag4w_CAM%204%20SHUG%20AND%20JAMES%20BACKSTAGE.MOV" },
  { id: "sv-002", title: "Cam 4 · Exit From Sprinter",       url: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/9rhtpyk5_CAM%204%20exit%20from%20sprinter.MOV" },
  { id: "sv-003", title: "Cam 13 · Raw Roll",                url: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/kgybdv6t_C0013.MOV" },
];

function CopyAddr({ addr, testid }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => navigator.clipboard?.writeText(addr).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1400); })}
      className="inline-flex items-center gap-1.5 text-[11px] text-[#F5C518] hover:text-[#FFD83D] font-mono break-all"
      data-testid={testid}
    >
      <span className="break-all">{addr}</span>
      {copied ? <Check size={11} className="text-emerald-400 flex-shrink-0" /> : <Copy size={11} className="opacity-60 flex-shrink-0" />}
    </button>
  );
}

export default function Web6() {
  const [openId, setOpenId] = useState("glass_house");
  const [reelIdx, setReelIdx] = useState(0);
  const reel = BACKSTAGE_REEL[reelIdx];

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-zinc-100 font-mono" data-testid="web6-page">
      {/* ── HEADER ── */}
      <header className="border-b border-zinc-800 bg-black/60 backdrop-blur">
        <div className="max-w-[1200px] mx-auto px-6 py-5 flex items-center justify-between flex-wrap gap-3">
          <div>
            <div className="text-[10px] tracking-[0.32em] text-[#F5C518] font-bold">FLIXX ENGINE · WEB 6 · INVESTOR SHEET</div>
            <div className="text-sm text-zinc-300 mt-0.5">Sovereign Web3 Operating System · Frequency 2674 · POOL LIVE</div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[10px] text-emerald-400 tracking-widest">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              ON-CHAIN · CRONOS MAINNET
            </span>
            <Link to="/admirals-bridge" className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C518] text-black px-3.5 py-1.5 text-[11px] font-bold tracking-widest hover:bg-[#FFD83D]" data-testid="web6-bridge-link">
              <Anchor size={12} /> BRIDGE
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-[1200px] mx-auto px-6 py-10 flex flex-col gap-10">

        {/* ── HERO MANIFEST ── */}
        <section data-testid="web6-hero">
          <div className="text-[10px] tracking-[0.32em] text-[#F5C518] font-bold mb-3">
            ENGINEERING vs CORPORATE ILLUSION · L-1 → L7
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black leading-[0.95] tracking-tight max-w-4xl">
            We are not a streaming app.<br />
            <span className="text-[#F5C518]">We are infrastructure with a treasury.</span>
          </h1>
          <p className="mt-5 max-w-3xl text-zinc-300 text-base sm:text-lg leading-relaxed">
            FLIXX ENGINE is a sovereign Web3 OS — deterministic origin, uncensorable mesh,
            public-key identity, atomic SZNX settlement, and a creator-owned broadcast layer
            anchored to Bitcoin L1. Built for the diaspora, the scraper, and the financial
            sovereign. Verifiable on-chain, every layer.
          </p>
          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3" data-testid="web6-metrics">
            <Metric label="SZNX Deployed" value="1B"    sub="Cronos · 0x1d6C…fEFF7" />
            <Metric label="Pool Block"    value="67.5M" sub="block 67,565,595" />
            <Metric label="LP Lock"       value="2126"  sub="EternityLock" />
            <Metric label="W2E Cap"       value="21M"   sub="SZN engagement mining" />
          </div>
        </section>

        {/* ── SOVEREIGN STACK MATRIX ── */}
        <section data-testid="web6-stack">
          <div className="text-[10px] tracking-[0.32em] text-[#F5C518] font-bold mb-3">⬢ THE SOVEREIGN STACK</div>
          <div className="rounded-2xl border border-zinc-800 overflow-hidden">
            <div className="grid grid-cols-[64px_1fr_1.4fr_1.4fr] px-5 py-2.5 bg-zinc-950 text-[9px] tracking-widest text-zinc-500 uppercase border-b border-zinc-800">
              <span>Layer</span>
              <span>Name</span>
              <span className="text-emerald-400">Sovereign State</span>
              <span>Corporate Illusion</span>
            </div>
            {STACK.map((row) => {
              const Icon = row.icon;
              return (
                <div key={row.layer} className="grid grid-cols-[64px_1fr_1.4fr_1.4fr] px-5 py-3 hover:bg-zinc-900/30 transition-colors text-[12px] items-center border-b border-zinc-900 last:border-b-0">
                  <span className="text-[#F5C518] font-bold">{row.layer}</span>
                  <span className="inline-flex items-center gap-2 text-white font-bold"><Icon size={13} className="text-[#F5C518]" />{row.name}</span>
                  <span className="text-emerald-400 leading-snug">{row.sovereign}</span>
                  <span className="text-zinc-500 leading-snug">{row.illusion}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* ── 9 SYSTEM FUNCTIONS ── */}
        <section data-testid="web6-functions">
          <div className="text-[10px] tracking-[0.32em] text-[#F5C518] font-bold mb-3">⬡ 9 SYSTEM FUNCTIONS · OPERATIONAL</div>
          <div className="grid lg:grid-cols-[1fr_2fr] gap-3">
            {/* Function selector */}
            <div className="flex flex-col gap-1.5" role="tablist">
              {FUNCTIONS.map((f) => {
                const Icon = f.icon;
                const active = openId === f.id;
                return (
                  <button
                    key={f.id}
                    onClick={() => setOpenId(f.id)}
                    className={`text-left px-4 py-3 rounded-lg border transition-colors flex items-center gap-3 ${active ? "border-[#F5C518] bg-[#F5C518]/10" : "border-zinc-800 hover:border-zinc-600 bg-zinc-950/60"}`}
                    data-testid={`web6-fn-tab-${f.id}`}
                  >
                    <Icon size={14} className={active ? "text-[#F5C518]" : "text-zinc-500"} />
                    <div className="flex-1 min-w-0">
                      <div className={`text-[11px] font-bold tracking-widest ${active ? "text-white" : "text-zinc-300"}`}>{f.title}</div>
                      <div className="text-[9px] text-zinc-500 mt-0.5 truncate">{f.role}</div>
                    </div>
                    <ChevronRight size={12} className={active ? "text-[#F5C518]" : "text-zinc-700"} />
                  </button>
                );
              })}
            </div>
            {/* Function detail */}
            <div className="rounded-2xl border border-[#F5C518]/25 bg-gradient-to-br from-[#1a1410] via-black to-[#0a0a0a] p-6 sm:p-8" data-testid="web6-fn-detail">
              {(() => {
                const f = FUNCTIONS.find((x) => x.id === openId);
                if (!f) return null;
                const Icon = f.icon;
                return (
                  <>
                    <div className="inline-flex items-center gap-2 text-[10px] tracking-[0.3em] text-[#F5C518] font-bold mb-3">
                      <Icon size={13} /> {f.title}
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-black leading-tight tracking-tight text-white">{f.role}</h2>
                    <p className="mt-4 text-zinc-300 text-[14px] leading-relaxed">{f.body}</p>
                  </>
                );
              })()}
            </div>
          </div>
        </section>

        {/* ── ON-CHAIN PROOFS ── */}
        <section data-testid="web6-proofs">
          <div className="text-[10px] tracking-[0.32em] text-[#F5C518] font-bold mb-3">⬛ VERIFIABLE ON-CHAIN · CRONOS MAINNET</div>
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-5 sm:p-7">
            <div className="grid sm:grid-cols-2 gap-x-6 gap-y-3">
              {Object.entries(REGISTRY).map(([key, addr]) => (
                <div key={key} className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1">
                  <span className="text-[10px] text-zinc-500 tracking-widest uppercase">{key.replace(/_/g, " ")}</span>
                  <CopyAddr addr={addr} testid={`web6-reg-${key}`} />
                </div>
              ))}
            </div>
            <div className="h-px bg-zinc-800 my-5" />
            <div className="flex flex-wrap gap-2">
              <a href={`https://cronoscan.com/tx/${GENESIS_TX}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-800 hover:border-[#F5C518] text-[11px] text-zinc-300 hover:text-[#F5C518] tracking-widest" data-testid="web6-genesis-tx">
                <Activity size={12} /> GENESIS TX · CRONOSCAN <ExternalLink size={10} />
              </a>
              <a href={`https://dexscreener.com/cronos/${REGISTRY.szn_pool}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-800 hover:border-[#F5C518] text-[11px] text-zinc-300 hover:text-[#F5C518] tracking-widest" data-testid="web6-dexscreener">
                📊 DEXSCREENER <ExternalLink size={10} />
              </a>
              <a href={`https://www.geckoterminal.com/cronos/pools/${REGISTRY.szn_pool}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-800 hover:border-[#F5C518] text-[11px] text-zinc-300 hover:text-[#F5C518] tracking-widest" data-testid="web6-gecko">
                🦎 GECKOTERMINAL <ExternalLink size={10} />
              </a>
              <a href={`https://cronoscan.com/address/${REGISTRY.eternity_lock}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#A855F7]/40 hover:border-[#A855F7] text-[11px] text-[#A855F7] hover:text-[#C4B5FD] tracking-widest" data-testid="web6-eternity-link">
                <Lock size={12} /> ETERNITYLOCK · 2126 <ExternalLink size={10} />
              </a>
            </div>
          </div>
        </section>

        {/* ── BINGE TV AWARDS · BACKSTAGE REEL ── */}
        <section data-testid="web6-binge-reel">
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <div className="text-[10px] tracking-[0.32em] text-[#F5C518] font-bold">⬢ BINGE TV AWARDS · BACKSTAGE PROMO REEL</div>
            <div className="text-[9px] tracking-widest text-zinc-500 uppercase">Sovereign Cinema · masters direct</div>
          </div>
          <div className="rounded-2xl border border-zinc-800 bg-black overflow-hidden">
            <div className="relative aspect-video bg-black">
              <video
                key={reel.id}
                src={reel.url}
                autoPlay
                muted
                loop
                playsInline
                controls
                className="absolute inset-0 w-full h-full object-contain bg-black"
                data-testid="web6-reel-video"
              />
            </div>
            <div className="px-5 py-3 border-t border-zinc-900 flex items-center justify-between flex-wrap gap-2">
              <div className="text-[12px] text-zinc-200 font-bold tracking-wide" data-testid="web6-reel-title">{reel.title}</div>
              <div className="flex gap-1.5">
                {BACKSTAGE_REEL.map((v, i) => (
                  <button
                    key={v.id}
                    onClick={() => setReelIdx(i)}
                    className={`px-3 py-1.5 rounded text-[10px] tracking-widest font-bold ${i === reelIdx ? "bg-[#F5C518] text-black" : "bg-zinc-900 text-zinc-400 hover:text-white"}`}
                    data-testid={`web6-reel-pick-${v.id}`}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── ANCHORS & LEGAL ── */}
        <section data-testid="web6-anchors">
          <div className="text-[10px] tracking-[0.32em] text-[#F5C518] font-bold mb-3">⬢ ANCHORS · LEGAL · IP</div>
          <div className="grid sm:grid-cols-3 gap-3">
            <AnchorCard icon={Vault}     label="Bitcoin L1 Anchor"    body="BRC-20 genesis a085ddac…ef223 · block 944,418 · SZN hard-cap 21M, immovable" />
            <AnchorCard icon={Library}   label="ASCAP Registration"   body="Writer W:840182557 · Publisher P:610266095 · GodzGun Publishing · 164 works" />
            <AnchorCard icon={ShieldCheck} label="UCC 1-308 + Trust"   body="Reservation of Rights · W.A. Brown Express Non-Statutory Trust · Wise Correspondent 4885" />
          </div>
        </section>

        {/* ── CTA · FUNDRAISING ── */}
        <section className="rounded-2xl border border-[#F5C518]/40 bg-gradient-to-br from-[#1a1410] via-black to-[#0a0a0a] p-6 sm:p-10 text-center" data-testid="web6-cta">
          <div className="text-[10px] tracking-[0.32em] text-[#F5C518] font-bold mb-3">⬡ FUNDRAISING · PHASE 1 GENESIS SEED</div>
          <h2 className="text-3xl sm:text-4xl font-black leading-tight tracking-tight max-w-3xl mx-auto">
            $100K USDT seeds the pool deeper. 1B SZNX already minted. <span className="text-[#F5C518]">One command opens institutional depth.</span>
          </h2>
          <p className="mt-4 text-zinc-400 text-sm max-w-2xl mx-auto">
            Verifiable infrastructure, censorship-resistant pair (SZNX/WCRO), LP locked to 2126, BTC L1 anchor, ASCAP-registered IP catalog, UCC-1-308 sovereign trust. The math is already on-chain. Liquidity is the unlock.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/admirals-bridge" className="inline-flex items-center gap-2 h-12 px-7 rounded-full bg-[#F5C518] text-black text-sm font-bold tracking-widest hover:bg-[#FFD83D]" data-testid="web6-cta-bridge">
              <Anchor size={14} /> OPEN THE BRIDGE
            </Link>
            <a href="mailto:hustlerhaberdashery@gmail.com?subject=FLIXX%20ENGINE%20%C2%B7%20Web%206%20%C2%B7%20Investor%20Inquiry" className="inline-flex items-center gap-2 h-12 px-7 rounded-full border border-[#F5C518]/60 text-[#F5C518] text-sm font-bold tracking-widest hover:bg-[#F5C518]/10" data-testid="web6-cta-contact">
              <Zap size={14} /> CONTACT SUZERAIN
            </a>
          </div>
        </section>

        <div className="text-center text-[10px] tracking-[0.3em] text-zinc-600 py-4" data-testid="web6-seal">
          U.C.C. 1-308 · ALL RIGHTS RESERVED · PRIVATE MEMBERSHIP ASSOCIATION · AIN'T NO DOUBT.
        </div>
      </main>
    </div>
  );
}

function Metric({ label, value, sub }) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-black/60 px-3 py-2.5">
      <div className="text-[9px] tracking-[0.25em] text-zinc-500 uppercase">{label}</div>
      <div className="text-2xl font-black text-[#F5C518] mt-0.5 leading-none">{value}</div>
      <div className="text-[9px] text-zinc-600 mt-1 truncate">{sub}</div>
    </div>
  );
}

function AnchorCard({ icon: Icon, label, body }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
      <div className="inline-flex items-center gap-2 text-[10px] tracking-widest text-[#F5C518] font-bold uppercase">
        <Icon size={13} /> {label}
      </div>
      <div className="text-[12px] text-zinc-300 leading-relaxed mt-2">{body}</div>
    </div>
  );
}
