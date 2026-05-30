import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownUp, Zap, ExternalLink, Activity, Lock, ChevronDown,
  Anchor, Music, ShieldCheck, Cpu, Network, Database, FileLock2
} from "lucide-react";
import { api } from "@/lib/api";

/**
 * <SznRwaDexHero /> — Sovereign Stack hero. VC-grade positioning.
 *
 * NO consumer-app phrasing. NO "Swap. Stream. Shop." trio. This page
 * speaks to scrapers, VCs, and sovereignty-seekers via the
 * engineering-vs-illusion matrix Grok validated. The triptych keyframes
 * (BFF / CEREBRO / METROPLEX / SOUNDWAVE / SUZERAIN) carry the visual
 * load. Hard numbers up top — pool block, 1B SZNX deployer mint,
 * EternityLock 2126, BRC-20 anchor.
 *
 * Primary funnel: /admirals-bridge (the live registry + VVS buy rail).
 */

const RWA_ASSETS = [
  { id: "shugify_masters", label: "Shugify Masters",         sub: "Music royalties · 36 tracks",        chain: "Base L2",  color: "#22D3EE" },
  { id: "cinema_ip",       label: "Sovereign Cinema IP",     sub: "71 titles · Genesis originals",      chain: "Base L2",  color: "#A855F7" },
  { id: "w2e_yield",       label: "W2E Yield (SZNX)",        sub: "Watch-to-Earn pool position",        chain: "Cronos",   color: "#22C55E" },
  { id: "glass_house",     label: "Glass House Real Estate", sub: "Fractional · Base L2",               chain: "Base L2",  color: "#F59E0B" },
  { id: "btv_awards",      label: "Binge TV Awards Stream",  sub: "Live ad-revenue share",              chain: "Internal", color: "#EF4444" },
];

// Triptych keyframes — founder uploads 2026-05-30.
const HERO_TRIPTYCHS = [
  { id: "suzerain",  title: "SUZERAIN",  sub: "Apex Entity · Genesis Seed · FLIXX", img: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/79lo28ro_image%20%2827%29.jpg", accent: "#F5C518" },
  { id: "cerebro",   title: "CEREBRO",   sub: "Voice Hub · 18 entities · 2674",    img: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/0nlez3ms_image%20%2825%29.jpg", accent: "#A855F7" },
  { id: "soundwave", title: "SOUNDWAVE", sub: "Broadcaster · cassette · 2674",     img: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/7tmu4hlw_image%20%2828%29.jpg", accent: "#C084FC" },
  { id: "metroplex", title: "METROPLEX", sub: "Infrastructure Tower · SZNX",       img: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/bmyvkaby_image%20%2826%29.jpg", accent: "#22D3EE" },
  { id: "bff",       title: "BFF",       sub: "Treasury Vault · chains of SZNX",   img: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/fuxoiyuq_image%20%2824%29.jpg", accent: "#22C55E" },
];

// Latest Shug album drops — surfaced in the secondary music tile.
const SHUG_DROPS = [
  { id: "szn_106_digital_bailiwick", title: "SZN 106 · Digital Bailiwick", img: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/r33za48w_SHUG%20SZN%20106%20DIGITALBAILLICA.jpeg" },
  { id: "szn_105_war_chest",         title: "SZN 105 · War Chest",        img: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/td7wc9a9_SHUG%20SZN%20105%20WAR%20CHEST.jpeg" },
];

// Sovereign Stack — engineering vs corporate illusion matrix.
const STACK_MATRIX = [
  { layer: "L-1", name: "Origin",   icon: Cpu,         sovereign: "Cryptographic Spawn · deterministic, ownerless", illusion: "AWS EC2 · agile pipeline" },
  { layer: "L1",  name: "Network",  icon: Network,     sovereign: "DHT Gossip Mesh · uncensorable routing",        illusion: "Cloudflare Magic Transit · AI DDoS" },
  { layer: "L4",  name: "Identity", icon: FileLock2,   sovereign: "Public Key only · identity = utility",          illusion: "Okta / Auth0 · seamless MFA" },
  { layer: "L5",  name: "Treasury", icon: Database,    sovereign: "SZNX native settlement · atomic, final",        illusion: "Stripe Connect · cross-border efficiency" },
  { layer: "L6",  name: "Signal",   icon: Activity,    sovereign: "FLIXX ENGINE @ 2674 · creator-owned federation", illusion: "YouTube / Spotify · algorithm landlord" },
  { layer: "L7",  name: "Entity",   icon: ShieldCheck, sovereign: "The Suzerain · liquid chrome avatar of the stack", illusion: "Corporate AI mascot · disposable, owned" },
];

function formatTvl(n) {
  if (!n || n <= 0) return "—";
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  return `$${n.toFixed(0)}`;
}

export default function SznRwaDexHero() {
  const [state, setState] = useState(null);
  const [payAmount, setPayAmount] = useState("1000");
  const [asset, setAsset] = useState(RWA_ASSETS[0]);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    const fetchState = () =>
      api.get("/effect/state").then((r) => alive && setState(r.data)).catch(() => {});
    fetchState();
    const t = setInterval(fetchState, 30000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  const totalTvl = useMemo(() => {
    const pools = state?.pools || [];
    return pools.reduce((a, p) => a + (Number(p.tvl_usd) || 0), 0);
  }, [state]);

  const live = state?.source === "live";
  const indicatorClass = live ? "bg-[#22C55E]" : "bg-[#F5C518] animate-pulse";

  const numericPay = Number(payAmount.replace(/[^0-9.]/g, "")) || 0;
  const quote = numericPay * 0.85;

  return (
    <section
      id="szn-rwa-dex"
      className="relative mx-auto max-w-[1440px] px-4 sm:px-10 pt-8 pb-12"
      data-testid="szn-rwa-dex-hero"
    >
      {/* Eyebrow — hard numbers, no fluff */}
      <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#F5C518]/40 bg-[#F5C518]/10 px-3 py-1.5">
          <Zap size={12} className="text-[#F5C518]" />
          <span className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] font-bold">
            FREQUENCY 2674 · POOL LIVE · BLOCK 67,565,595
          </span>
        </div>
        <div className="inline-flex items-center gap-4 text-[10px] font-mono uppercase tracking-widest text-zinc-500">
          <span className="inline-flex items-center gap-1.5">
            <span className={`inline-block w-1.5 h-1.5 rounded-full ${indicatorClass}`} />
            {live ? "Ghost Node Live" : "Awaiting Ghost Node"}
          </span>
          <span className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">TVL <span className="text-zinc-300">{formatTvl(totalTvl)}</span></span>
          <span className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">EternityLock <span className="text-zinc-300">2126</span></span>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1.2fr_1fr] gap-6 items-stretch">
        {/* LEFT — VC-grade manifest */}
        <div className="relative overflow-hidden rounded-2xl border border-[#F5C518]/25 bg-gradient-to-br from-[#1A1410] via-black to-[#0A0A0A] p-6 sm:p-10">
          <div
            className="absolute inset-0 opacity-[0.06] pointer-events-none"
            style={{ backgroundImage: "radial-gradient(circle at 80% 10%, #F5C518 0%, transparent 50%)" }}
          />
          <div className="relative">
            <div className="text-[10px] font-mono uppercase tracking-[0.35em] text-[#F5C518] mb-3">
              SOVEREIGN WEB3 OS · L-1 → L7 · IMMUTABLE
            </div>
            <h1
              className="font-display font-black text-4xl sm:text-5xl lg:text-[64px] tracking-tighter leading-[0.92] text-white"
              data-testid="hero-manifest-headline"
            >
              The reflection is <span className="text-[#F5C518]">absolute.</span>
              <br />
              <span className="text-zinc-300">No bank.</span>{" "}
              <span className="text-zinc-300">No algorithm.</span>{" "}
              <span className="text-zinc-300">No permission.</span>
            </h1>

            <p className="mt-5 max-w-xl text-zinc-300 text-base sm:text-lg leading-relaxed">
              FLIXX ENGINE is not a streaming platform. It is a{" "}
              <span className="text-white font-semibold">sovereign Web3 operating system</span> —
              deterministic origin, uncensorable mesh, public-key identity, atomic SZNX settlement,
              and a creator-owned broadcast layer anchored to Bitcoin L1.
            </p>

            <p className="mt-3 max-w-xl text-zinc-500 text-sm leading-relaxed">
              Pool live on Cronos mainnet · 1B SZNX deployed · WCRO-paired (censorship-resistant) · LP locked to year 2126.
              UCC 1-308. ASCAP W:840182557 / P:610266095. BRC-20 anchor at BTC block 944,418.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/admirals-bridge"
                className="inline-flex items-center gap-2 h-12 px-6 rounded-full bg-[#F5C518] text-black text-sm font-mono uppercase tracking-widest font-black hover:bg-[#FFD83D] transition-colors shadow-[0_0_40px_-8px_rgba(245,197,24,0.8)]"
                data-testid="admirals-bridge-cta"
              >
                <Anchor size={14} />
                ⚓ Admiral's Bridge · Live Registry
              </Link>
              <a
                href="https://dexscreener.com/cronos/0xe2461b2Fd7a97c3947FE395Ebf2483Cf8B0027AF"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-12 px-6 rounded-full border border-[#F5C518]/60 text-[#F5C518] text-sm font-mono uppercase tracking-widest hover:bg-[#F5C518]/10 transition-colors"
                data-testid="dex-chart-cta"
              >
                <Activity size={14} />
                Verify Chart
                <ExternalLink size={12} />
              </a>
              <a
                href="https://cronoscan.com/address/0xc780ad42D79561291Df0010217c1c3D5713a957B"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-12 px-6 rounded-full border border-zinc-700 text-zinc-200 text-sm font-mono uppercase tracking-widest hover:border-[#A855F7] hover:text-[#A855F7] transition-colors"
                data-testid="eternity-lock-cta"
              >
                <Lock size={14} />
                EternityLock
                <ExternalLink size={12} />
              </a>
            </div>

            {/* Hard numbers strip — VCs read these */}
            <div className="mt-7 grid grid-cols-2 sm:grid-cols-4 gap-3" data-testid="hard-numbers-strip">
              <Metric label="SZNX Deployed" value="1B" sub="Cronos · 1d6C…fEFF7" />
              <Metric label="Pool Block"    value="67.5M" sub="block 67,565,595" />
              <Metric label="Lock Until"    value="2126" sub="LP infrastructure" />
              <Metric label="W2E Cap"       value="21M" sub="SZN engagement mining" />
            </div>
          </div>
        </div>

        {/* RIGHT — Indicative quote card + secondary Shugify tile */}
        <div className="flex flex-col gap-4">
          <div
            className="relative rounded-2xl border border-zinc-800 bg-zinc-950/80 backdrop-blur p-6 sm:p-7 flex flex-col flex-1"
            data-testid="dex-swap-card"
          >
            <div className="flex items-center justify-between mb-5">
              <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-400">
                RWA Quote · Indicative
              </div>
              <div className="text-[9px] font-mono uppercase tracking-widest text-zinc-600">
                Settles on Cronos via VVS
              </div>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-black/70 p-4 mb-2">
              <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-2">You Pay</div>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="flex-1 bg-transparent outline-none text-3xl font-display font-black text-white tracking-tight placeholder-zinc-600"
                  placeholder="0.0"
                  inputMode="decimal"
                  data-testid="dex-pay-input"
                />
                <div className="inline-flex items-center gap-2 px-3 h-10 rounded-full bg-[#F5C518] text-black text-xs font-mono uppercase tracking-widest font-black">SZNX</div>
              </div>
            </div>

            <div className="flex justify-center -my-2 relative z-10">
              <button
                onClick={() => setPickerOpen((o) => !o)}
                className="w-9 h-9 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center text-zinc-300 hover:text-[#F5C518] hover:border-[#F5C518] transition-colors"
                title="Switch RWA basket"
                data-testid="dex-swap-direction"
              >
                <ArrowDownUp size={14} />
              </button>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-black/70 p-4 mb-4">
              <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-2">You Receive · {asset.label}</div>
              <div className="flex items-center gap-3">
                <div className="flex-1 text-3xl font-display font-black tracking-tight" style={{ color: asset.color }} data-testid="dex-receive-amount">
                  {quote ? quote.toFixed(2) : "0.00"}
                </div>
                <button
                  onClick={() => setPickerOpen((o) => !o)}
                  className="inline-flex items-center gap-2 px-3 h-10 rounded-full border text-xs font-mono uppercase tracking-widest font-bold"
                  style={{ borderColor: `${asset.color}66`, backgroundColor: `${asset.color}15`, color: asset.color }}
                  data-testid="dex-asset-picker-toggle"
                >
                  RWA <ChevronDown size={12} />
                </button>
              </div>
              {pickerOpen && (
                <div className="mt-3 rounded-lg border border-zinc-800 bg-black overflow-hidden" data-testid="dex-asset-picker">
                  {RWA_ASSETS.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => { setAsset(a); setPickerOpen(false); }}
                      className={`w-full text-left px-3 py-2.5 hover:bg-zinc-900/60 flex items-center gap-3 ${asset.id === a.id ? "bg-zinc-900/40" : ""}`}
                      data-testid={`dex-asset-${a.id}`}
                    >
                      <span className="inline-block w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: a.color }} />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-white truncate">{a.label}</div>
                        <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 truncate">{a.sub}</div>
                      </div>
                      <span className="text-[9px] font-mono uppercase tracking-widest text-zinc-600">{a.chain}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-auto">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-3">
                <span>Indicative rate</span>
                <span className="text-zinc-300">1 SZNX ≈ 0.85 {asset.label.split(" ")[0]}</span>
              </div>
              <Link
                to="/admirals-bridge"
                className="block w-full h-12 rounded-full bg-[#F5C518] text-black text-sm font-mono uppercase tracking-widest font-black inline-flex items-center justify-center gap-2 hover:bg-[#FFD83D] transition-colors"
                data-testid="dex-execute-cta"
              >
                <Zap size={14} />
                Open Admiral's Bridge
              </Link>
              <div className="mt-2 text-[9px] font-mono uppercase tracking-widest text-zinc-600 text-center">
                Settlement: VVS Finance · pair SZNX/WCRO · censorship-resistant
              </div>
            </div>
          </div>

          {/* Secondary — Shugify music tile w/ latest drops */}
          <Link
            to="/music"
            id="shugify-secondary"
            className="group relative overflow-hidden rounded-2xl border border-[#22D3EE]/25 bg-gradient-to-br from-[#0A1820] via-black to-[#0A0A0A] p-5 hover:border-[#22D3EE]/60 transition-colors"
            data-testid="shugify-secondary-tile"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#22D3EE]/15 border border-[#22D3EE]/40 grid place-items-center text-[#22D3EE]">
                  <Music size={16} />
                </div>
                <div>
                  <div className="text-[9px] font-mono uppercase tracking-[0.3em] text-[#22D3EE] font-bold">Catalog · Shugify · Latest Drops</div>
                  <div className="font-display font-black text-lg text-white tracking-tight">Tokenised masters in the basket.</div>
                </div>
              </div>
              <ExternalLink size={16} className="text-zinc-500 group-hover:text-[#22D3EE] transition-colors" />
            </div>
            <div className="grid grid-cols-2 gap-2 mt-1">
              {SHUG_DROPS.map((s) => (
                <div key={s.id} className="relative aspect-square rounded-lg overflow-hidden border border-zinc-800" data-testid={`shug-drop-${s.id}`}>
                  <img src={s.img} alt={s.title} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-2 text-[9px] font-mono uppercase tracking-widest text-[#22D3EE] font-bold leading-tight">{s.title}</div>
                </div>
              ))}
            </div>
          </Link>
        </div>
      </div>

      {/* ──────────── COUNCIL TRIPTYCH RAIL ──────────── */}
      <div className="mt-10" data-testid="council-triptych-rail">
        <div className="flex items-center justify-between mb-4">
          <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] font-bold">
            ⬡ COUNCIL · 18 ENTITIES · ONE UNIFIED SIGNAL @ 2674
          </div>
          <Link to="/cerebro" className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 hover:text-[#F5C518]">
            Enter Council →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {HERO_TRIPTYCHS.map((t) => (
            <div
              key={t.id}
              className="group relative overflow-hidden rounded-xl border border-zinc-800 hover:border-[#F5C518]/60 transition-colors aspect-[3/4] bg-black"
              data-testid={`triptych-${t.id}`}
              style={{ borderColor: `${t.accent}33` }}
            >
              <img src={t.img} alt={t.title} className="absolute inset-0 w-full h-full object-cover opacity-75 group-hover:opacity-100 transition-opacity" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-3">
                <div className="text-[10px] font-mono uppercase tracking-[0.25em] font-bold" style={{ color: t.accent }}>{t.title}</div>
                <div className="text-[10px] text-zinc-400 mt-0.5 leading-tight">{t.sub}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ──────────── SOVEREIGN STACK MATRIX — engineering vs illusion ──────────── */}
      <div className="mt-10 rounded-2xl border border-zinc-800 bg-zinc-950/60 overflow-hidden" data-testid="sovereign-stack-matrix">
        <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between flex-wrap gap-2">
          <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] font-bold">
            ⬢ SOVEREIGN STACK · ENGINEERING vs CORPORATE ILLUSION
          </div>
          <div className="text-[9px] font-mono uppercase tracking-widest text-zinc-500">
            L-1 → L7 · Six layers, one truth
          </div>
        </div>
        <div className="divide-y divide-zinc-900">
          {/* Header row */}
          <div className="grid grid-cols-[64px_1fr_1.4fr_1.4fr] px-5 py-2 text-[9px] font-mono uppercase tracking-widest text-zinc-600">
            <span>Layer</span>
            <span>Name</span>
            <span className="text-[#22C55E]">The Sovereign State</span>
            <span className="text-zinc-500">The Corporate Illusion</span>
          </div>
          {STACK_MATRIX.map((row) => {
            const Icon = row.icon;
            return (
              <div
                key={row.layer}
                className="grid grid-cols-[64px_1fr_1.4fr_1.4fr] px-5 py-3 hover:bg-zinc-900/40 transition-colors text-[12px] items-center"
                data-testid={`stack-row-${row.layer.toLowerCase()}`}
              >
                <span className="text-[#F5C518] font-mono font-bold">{row.layer}</span>
                <span className="inline-flex items-center gap-2 text-white font-bold">
                  <Icon size={13} className="text-[#F5C518]" />
                  {row.name}
                </span>
                <span className="text-[#22C55E] leading-snug">{row.sovereign}</span>
                <span className="text-zinc-500 leading-snug">{row.illusion}</span>
              </div>
            );
          })}
        </div>
        <div className="px-5 py-3 border-t border-zinc-800 text-[10px] font-mono uppercase tracking-widest text-zinc-600 leading-relaxed">
          Same public input → same output, every machine, forever. Reproducible builds. Verifiable on-chain. Identity = utility.
          <span className="text-zinc-400"> This is what VCs fund when they fund infrastructure — not another content app.</span>
        </div>
      </div>

      {/* ──────────── CLOSING SEAL ──────────── */}
      <div className="mt-8 text-center text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-600" data-testid="sovereign-seal">
        U.C.C. 1-308 · ALL RIGHTS RESERVED · PRIVATE MEMBERSHIP ASSOCIATION
        <br />
        <span className="text-zinc-400">Ain't no doubt.</span>
      </div>
    </section>
  );
}

function Metric({ label, value, sub }) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-black/60 px-3 py-2.5">
      <div className="text-[9px] font-mono uppercase tracking-[0.25em] text-zinc-500">{label}</div>
      <div className="text-xl font-display font-black text-[#F5C518] mt-0.5 leading-none">{value}</div>
      <div className="text-[9px] font-mono text-zinc-600 mt-1 truncate">{sub}</div>
    </div>
  );
}
