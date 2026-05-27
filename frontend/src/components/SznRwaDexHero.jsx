import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownUp, Zap, ExternalLink, Activity, Lock, ChevronDown } from "lucide-react";
import { api } from "@/lib/api";

/**
 * <SznRwaDexHero /> — Magnum Opus hero strip at the top of Landing.
 *
 * Frames the SZN · RWA · DEX SWAP as the empire's #1 asset. Surfaces
 * a non-custodial swap card (SZN → RWA basket) plus a live pool ribbon
 * pulled from /api/effect/state. The actual execution rail lives in
 * the mobile pod / Effect Protocol Ghost Node — this hero is the
 * showcase + funnel into /effect-protocol.
 *
 * RWA basket includes tokenised receipts on:
 *  - Master Music Catalog (Shugify masters + royalties)
 *  - Sovereign Cinema IP (71 titles + Genesis Block originals)
 *  - Watch-to-Earn Yield (SZNX W2E pool)
 *  - Glass House Real Estate (Base L2 fractional)
 *  - Binge TV Awards Streams (live ad revenue share)
 */

const RWA_ASSETS = [
  { id: "shugify_masters", label: "Shugify Masters", sub: "Music royalties · 36 tracks", chain: "Base L2", color: "#22D3EE" },
  { id: "cinema_ip",       label: "Sovereign Cinema IP", sub: "71 titles · Genesis Block originals", chain: "Base L2", color: "#A855F7" },
  { id: "w2e_yield",       label: "W2E Yield (SZNX)", sub: "Watch-to-Earn pool position", chain: "Cronos", color: "#22C55E" },
  { id: "glass_house",     label: "Glass House Real Estate", sub: "Fractional · Base L2", chain: "Base L2", color: "#F59E0B" },
  { id: "btv_awards",      label: "Binge TV Awards Stream", sub: "Live ad-revenue share", chain: "Internal", color: "#EF4444" },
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
      api
        .get("/effect/state")
        .then((r) => alive && setState(r.data))
        .catch(() => {});
    fetchState();
    const t = setInterval(fetchState, 30000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  const totalTvl = useMemo(() => {
    const pools = state?.pools || [];
    return pools.reduce((a, p) => a + (Number(p.tvl_usd) || 0), 0);
  }, [state]);

  const live = state?.source === "live";
  const indicatorClass = live
    ? "bg-[#22C55E]"
    : "bg-[#F5C518] animate-pulse";

  // Soft synthetic quote: 1 SZN ≈ 0.85 RWA-unit (the real quote arrives from Ghost Node)
  const numericPay = Number(payAmount.replace(/[^0-9.]/g, "")) || 0;
  const quote = numericPay * 0.85;

  return (
    <section
      id="szn-rwa-dex"
      className="relative mx-auto max-w-[1440px] px-4 sm:px-10 pt-8 pb-12"
      data-testid="szn-rwa-dex-hero"
    >
      {/* Eyebrow ticker */}
      <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#F5C518]/40 bg-[#F5C518]/10 px-3 py-1.5">
          <Zap size={12} className="text-[#F5C518]" />
          <span className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] font-bold">
            Magnum Opus · Frequency 2674
          </span>
        </div>
        <div className="inline-flex items-center gap-4 text-[10px] font-mono uppercase tracking-widest text-zinc-500">
          <span className="inline-flex items-center gap-1.5">
            <span className={`inline-block w-1.5 h-1.5 rounded-full ${indicatorClass}`} />
            {live ? "Ghost Node Live" : "Awaiting Ghost Node"}
          </span>
          <span className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">
            TVL <span className="text-zinc-300">{formatTvl(totalTvl)}</span>
          </span>
          <span className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">
            Pools <span className="text-zinc-300">{state?.pools?.length || 0}</span>
          </span>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1.2fr_1fr] gap-6 items-stretch">
        {/* LEFT — Headline + manifesto */}
        <div className="relative overflow-hidden rounded-2xl border border-[#F5C518]/25 bg-gradient-to-br from-[#1A1410] via-black to-[#0A0A0A] p-6 sm:p-10">
          {/* Texture accent */}
          <div
            className="absolute inset-0 opacity-[0.06] pointer-events-none"
            style={{
              backgroundImage:
                "radial-gradient(circle at 80% 10%, #F5C518 0%, transparent 50%)",
            }}
          />
          <div className="relative">
            <div className="text-[10px] font-mono uppercase tracking-[0.35em] text-[#F5C518] mb-3">
              SZN · RWA · DEX · SWAP
            </div>
            <h1 className="font-display font-black text-5xl sm:text-6xl lg:text-7xl tracking-tighter leading-[0.92] text-white">
              SZN RWA{" "}
              <span className="text-[#F5C518]">DEX</span>{" "}
              SWAP
            </h1>
            <p className="mt-5 font-display font-black text-xl sm:text-2xl text-zinc-200 leading-tight tracking-tight">
              One nation. One ledger.{" "}
              <span className="text-[#F5C518]">21 million total.</span>
              <br />
              The swap is live. The clock is running.
              <br />
              Whose side of the cap are you on?
            </p>
            <p className="mt-5 max-w-xl text-zinc-400 text-base sm:text-lg leading-relaxed">
              The Sovereign DEX trades{" "}
              <span className="text-white font-semibold">Real-World Assets</span>{" "}
              denominated in SZN — master music catalogs, cinema IP,
              Watch-to-Earn yield, fractional real estate, and live ad-revenue
              streams. One token. Five baskets. No custodians.
            </p>
            <div className="mt-4 text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500 border-l-2 border-[#F5C518]/40 pl-3 max-w-xl">
              The hero title is not an invitation. It is a border crossing.
              <span className="block mt-1 text-[#F5C518]/80">— CEREBRO / FLIXX ENGINE</span>
            </div>

            {/* Pool ribbon */}
            <div className="mt-7 grid grid-cols-3 gap-3" data-testid="dex-pool-ribbon">
              {(state?.pools || []).slice(0, 3).map((p) => (
                <div
                  key={p.pair}
                  className="rounded-lg border border-zinc-800 bg-black/60 px-3 py-2"
                >
                  <div className="text-[9px] font-mono uppercase tracking-[0.28em] text-zinc-500">
                    {p.pair}
                  </div>
                  <div className="text-sm font-display font-black text-white mt-0.5">
                    {p.price > 0 ? `$${p.price}` : "—"}
                  </div>
                  <div className="text-[9px] font-mono uppercase tracking-widest text-zinc-600 mt-0.5">
                    {p.chain}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/effect-protocol"
                className="inline-flex items-center gap-2 h-12 px-6 rounded-full bg-[#F5C518] text-black text-sm font-mono uppercase tracking-widest font-black hover:bg-[#FFD83D] transition-colors"
                data-testid="dex-launch-cta"
              >
                <Activity size={14} />
                Launch DEX Console
              </Link>
              <a
                href="#earn"
                className="inline-flex items-center gap-2 h-12 px-6 rounded-full border border-zinc-700 text-zinc-200 text-sm font-mono uppercase tracking-widest hover:border-[#F5C518] hover:text-[#F5C518] transition-colors"
                data-testid="dex-learn-earn"
              >
                Earn First
                <ExternalLink size={12} />
              </a>
            </div>

            <div className="mt-5 inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-zinc-600">
              <Lock size={10} />
              Non-custodial · Wallets connect via Rainbow / WalletConnect v2 in the mobile pod
            </div>
          </div>
        </div>

        {/* RIGHT — Swap card */}
        <div
          className="relative rounded-2xl border border-zinc-800 bg-zinc-950/80 backdrop-blur p-6 sm:p-7 flex flex-col"
          data-testid="dex-swap-card"
        >
          <div className="flex items-center justify-between mb-5">
            <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-400">
              Sovereign Swap
            </div>
            <div className="text-[9px] font-mono uppercase tracking-widest text-zinc-600">
              Preview · executes in DEX console
            </div>
          </div>

          {/* You Pay */}
          <div className="rounded-xl border border-zinc-800 bg-black/70 p-4 mb-2">
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-2">
              You Pay
            </div>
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
              <div className="inline-flex items-center gap-2 px-3 h-10 rounded-full bg-[#F5C518] text-black text-xs font-mono uppercase tracking-widest font-black">
                SZN
              </div>
            </div>
          </div>

          {/* Swap arrow */}
          <div className="flex justify-center -my-2 relative z-10">
            <button
              onClick={() => setPickerOpen((o) => !o)}
              className="w-9 h-9 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center text-zinc-300 hover:text-[#F5C518] hover:border-[#F5C518] transition-colors"
              title="Swap direction"
              data-testid="dex-swap-direction"
            >
              <ArrowDownUp size={14} />
            </button>
          </div>

          {/* You Receive */}
          <div className="rounded-xl border border-zinc-800 bg-black/70 p-4 mb-4">
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-2">
              You Receive · {asset.label}
            </div>
            <div className="flex items-center gap-3">
              <div
                className="flex-1 text-3xl font-display font-black tracking-tight"
                style={{ color: asset.color }}
                data-testid="dex-receive-amount"
              >
                {quote ? quote.toFixed(2) : "0.00"}
              </div>
              <button
                onClick={() => setPickerOpen((o) => !o)}
                className="inline-flex items-center gap-2 px-3 h-10 rounded-full border text-xs font-mono uppercase tracking-widest font-bold"
                style={{
                  borderColor: `${asset.color}66`,
                  backgroundColor: `${asset.color}15`,
                  color: asset.color,
                }}
                data-testid="dex-asset-picker-toggle"
              >
                RWA <ChevronDown size={12} />
              </button>
            </div>
            {pickerOpen && (
              <div
                className="mt-3 rounded-lg border border-zinc-800 bg-black overflow-hidden"
                data-testid="dex-asset-picker"
              >
                {RWA_ASSETS.map((a) => (
                  <button
                    key={a.id}
                    onClick={() => {
                      setAsset(a);
                      setPickerOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2.5 hover:bg-zinc-900/60 flex items-center gap-3 ${
                      asset.id === a.id ? "bg-zinc-900/40" : ""
                    }`}
                    data-testid={`dex-asset-${a.id}`}
                  >
                    <span
                      className="inline-block w-2 h-2 rounded-full flex-shrink-0"
                      style={{ backgroundColor: a.color }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-white truncate">{a.label}</div>
                      <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 truncate">
                        {a.sub}
                      </div>
                    </div>
                    <span className="text-[9px] font-mono uppercase tracking-widest text-zinc-600">
                      {a.chain}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quote line + CTA */}
          <div className="mt-auto">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-3">
              <span>Indicative rate</span>
              <span className="text-zinc-300">
                1 SZN ≈ 0.85 {asset.label.split(" ")[0]}
              </span>
            </div>
            <Link
              to="/effect-protocol"
              className="block w-full h-12 rounded-full bg-[#F5C518] text-black text-sm font-mono uppercase tracking-widest font-black inline-flex items-center justify-center gap-2 hover:bg-[#FFD83D] transition-colors"
              data-testid="dex-execute-cta"
            >
              <Zap size={14} />
              Execute in DEX Console
            </Link>
            <div className="mt-2 text-[9px] font-mono uppercase tracking-widest text-zinc-600 text-center">
              Settlement rail lives in Effect Protocol · Ghost Node mirrors here
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
