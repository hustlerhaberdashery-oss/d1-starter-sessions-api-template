import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownUp, Settings, Zap, Activity, Lock, ChevronRight } from "lucide-react";

/**
 * <LandingSwapPreview /> — PancakeSwap-style trade deck embedded on the
 * Landing page. Cosmetic-only quote (no wallet connect here); the
 * "TRADE NOW" CTA funnels into /admirals-bridge for the real live
 * ethers.js + SZNRouter execution.
 */
const TOKENS = [
  { sym: "CRO",  color: "#002D74", price: 0.085 },
  { sym: "SZNX", color: "#F5C518", price: 0.10  },
  { sym: "USDC", color: "#2775CA", price: 1.0   },
  { sym: "USDT", color: "#26A17B", price: 1.0   },
];

export default function LandingSwapPreview() {
  const [from, setFrom] = useState(TOKENS[0]);
  const [to, setTo]     = useState(TOKENS[1]);
  const [amt, setAmt]   = useState("100");

  const quote = useMemo(() => {
    const n = parseFloat(amt) || 0;
    if (!n || from.price <= 0 || to.price <= 0) return 0;
    return (n * from.price) / to.price;
  }, [amt, from, to]);

  const flip = () => { const f = from; setFrom(to); setTo(f); };

  return (
    <section className="relative max-w-[1440px] mx-auto px-4 sm:px-10 py-12" data-testid="landing-swap-preview">
      <div className="grid lg:grid-cols-[1.1fr_460px] gap-8 items-center">
        {/* Copy */}
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] font-bold mb-3">
            ⇄ SOVEREIGN DEX · PANCAKE-STYLE · LIVE ON CRONOS
          </div>
          <h2 className="font-display font-black text-3xl sm:text-4xl lg:text-5xl tracking-tighter leading-[0.95] text-white">
            Trade SZNX. <span className="text-[#F5C518]">Active.</span><br />
            <span className="text-zinc-400 text-2xl sm:text-3xl lg:text-4xl">SushiSwap mechanics. Sovereign treasury.</span>
          </h2>
          <p className="mt-4 max-w-xl text-zinc-300 text-[15px] leading-relaxed">
            Real swap routing through <span className="text-white font-semibold">SZNRouter</span> on Cronos mainnet.
            Multi-wallet connect (Crypto.com DeFi, MetaMask, Coinbase, Trust, Rabby) auto-detect.
            Slippage tolerance, min-received, LP fee, price impact — every PancakeSwap discipline,
            executing against your own censorship-resistant pool.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3 text-[10px] font-mono uppercase tracking-widest text-zinc-500">
            <span className="inline-flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Pool LIVE · block 67,565,595</span>
            <span>·</span>
            <span>LP locked <span className="text-zinc-300">2126</span></span>
            <span>·</span>
            <span>0.3% LP fee</span>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/admirals-bridge"
              className="inline-flex items-center gap-2 h-12 px-6 rounded-full bg-[#F5C518] text-black text-sm font-mono uppercase tracking-widest font-black hover:bg-[#FFD83D] transition-colors shadow-[0_0_40px_-8px_rgba(245,197,24,0.8)]"
              data-testid="landing-swap-trade-cta"
            >
              <Zap size={14} /> TRADE NOW
            </Link>
            <a
              href="https://dexscreener.com/cronos/0xe2461b2Fd7a97c3947FE395Ebf2483Cf8B0027AF"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 h-12 px-6 rounded-full border border-[#F5C518]/60 text-[#F5C518] text-sm font-mono uppercase tracking-widest hover:bg-[#F5C518]/10 transition-colors"
              data-testid="landing-swap-chart-cta"
            >
              <Activity size={14} /> VIEW CHART
            </a>
          </div>
        </div>

        {/* PancakeSwap-style swap card */}
        <div className="rounded-2xl border border-zinc-800 bg-zinc-950 shadow-[0_0_60px_-20px_rgba(245,197,24,0.45)]" data-testid="landing-swap-card">
          <div className="flex items-center justify-between px-5 pt-4 pb-2">
            <div className="text-sm font-bold tracking-widest text-zinc-200">SWAP</div>
            <Link to="/admirals-bridge" className="text-zinc-400 hover:text-[#F5C518]" data-testid="landing-swap-settings">
              <Settings size={16} />
            </Link>
          </div>

          {/* From */}
          <div className="mx-5 mt-2 rounded-xl bg-black/60 border border-zinc-800 p-4">
            <div className="text-[10px] text-zinc-500 tracking-widest uppercase mb-2">From</div>
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={amt}
                onChange={(e) => setAmt(e.target.value.replace(/[^0-9.]/g, ""))}
                inputMode="decimal"
                className="flex-1 bg-transparent outline-none text-3xl font-bold tracking-tight text-white placeholder-zinc-700"
                placeholder="0.0"
                data-testid="landing-swap-from-input"
              />
              <TokenPill token={from} onClick={() => setFrom(TOKENS[(TOKENS.indexOf(from) + 1) % TOKENS.length])} testid="landing-swap-from-pill" />
            </div>
          </div>

          {/* Flip */}
          <div className="flex justify-center -my-2 relative z-10">
            <button
              onClick={flip}
              className="w-9 h-9 rounded-lg bg-zinc-900 border-2 border-[#0a0a0f] flex items-center justify-center text-zinc-300 hover:text-[#F5C518] hover:bg-zinc-800 transition-colors"
              data-testid="landing-swap-flip"
            >
              <ArrowDownUp size={14} />
            </button>
          </div>

          {/* To */}
          <div className="mx-5 mt-0 rounded-xl bg-black/60 border border-zinc-800 p-4">
            <div className="text-[10px] text-zinc-500 tracking-widest uppercase mb-2">To · Estimated</div>
            <div className="flex items-center gap-3">
              <div className="flex-1 text-3xl font-bold tracking-tight text-white truncate" data-testid="landing-swap-to-amount">
                {quote ? quote.toFixed(4) : "0.0"}
              </div>
              <TokenPill token={to} onClick={() => setTo(TOKENS[(TOKENS.indexOf(to) + 1) % TOKENS.length])} testid="landing-swap-to-pill" />
            </div>
          </div>

          {/* Details */}
          <div className="mx-5 mt-3 mb-2 text-[11px] text-zinc-400 space-y-1">
            <Row label="Rate"        value={`1 ${from.sym} = ${(from.price / to.price).toFixed(6)} ${to.sym}`} />
            <Row label="LP Fee"      value="0.3%" />
            <Row label="Slippage"    value="0.5%" />
            <Row label="Routes via"  value="SZNRouter · 0x16c6…b452" />
          </div>

          {/* CTA */}
          <div className="px-5 pb-5 pt-2">
            <Link
              to="/admirals-bridge"
              className="w-full h-14 rounded-xl bg-[#F5C518] hover:bg-[#FFD83D] text-black font-bold tracking-widest text-[13px] inline-flex items-center justify-center gap-2 transition-colors"
              data-testid="landing-swap-execute"
            >
              CONNECT WALLET & SWAP <ChevronRight size={14} />
            </Link>
            <div className="mt-2 text-[9px] font-mono uppercase tracking-widest text-zinc-600 text-center inline-flex items-center justify-center gap-1.5 w-full">
              <Lock size={9} /> Non-custodial · ethers.js · Cronos mainnet
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function TokenPill({ token, onClick, testid }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-2 px-3 h-10 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 transition-colors"
      data-testid={testid}
    >
      <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: token.color }} />
      <span className="text-[12px] font-bold tracking-wide">{token.sym}</span>
      <ChevronRight size={11} className="text-zinc-500 -mr-1" />
    </button>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-zinc-500">{label}</span>
      <span className="text-zinc-200 truncate">{value}</span>
    </div>
  );
}
