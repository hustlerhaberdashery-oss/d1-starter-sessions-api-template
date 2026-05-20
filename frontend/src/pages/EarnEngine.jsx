import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Radio, Zap, Trophy, Tv, Music2, Coins } from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

/**
 * /earn-engine — public Watch-to-Earn dashboard.
 *
 * Anonymous visitors see the mechanics, sources and tagline ("Swap · Stream · Shop").
 * Signed-in users get a live balance + daily-cap progress polled every 12s.
 * The page is a passive "listener": once mounted by an authed user it pings the
 * existing /api/sznx/watch-ping endpoint every 10 minutes so background tabs
 * still earn while the user reads. Quotas are still enforced server-side.
 */
const SOURCES = [
  { name: "Carlin Archives", kind: "Documentary", rate: "1 SZNX / 10 min", color: "#F5C518" },
  { name: "Sovereign Cinema", kind: "On-demand VOD", rate: "1 SZNX / 10 min", color: "#E50914" },
  { name: "Shugify Catalog", kind: "Audio · listen-to-earn", rate: "1 SZNX / 10 min", color: "#22C55E" },
  { name: "Live IPTV", kind: "16 FAST channels", rate: "1 SZNX / 10 min", color: "#29ABE2" },
  { name: "Gnosis Passages", kind: "Audiobook", rate: "1 SZNX / 10 min", color: "#A855F7" },
  { name: "Banned Book Protocol", kind: "Restored literature", rate: "1 SZNX / 10 min", color: "#FB923C" },
];

export default function EarnEngine() {
  const { user } = useAuth();
  const authed = user && user !== false;
  const [bal, setBal] = useState(null);

  useEffect(() => {
    if (!authed) return;
    let stopped = false;
    const poll = () => {
      api.get("/sznx/balance").then((r) => { if (!stopped) setBal(r.data); }).catch(() => {});
    };
    poll();
    const id = setInterval(poll, 12000);
    // Passive listener — credits a watch ping every 10 min as long as the tab is open.
    const ping = () => {
      api.post("/sznx/watch-ping", {
        content_id: "earn_engine_passive",
        module: "EarnEngine",
        sector: "SZNX_PROMO_CRYPTO_V1",
      }).catch(() => {});
    };
    const pingId = setInterval(ping, 10 * 60 * 1000);
    return () => { stopped = true; clearInterval(id); clearInterval(pingId); };
  }, [authed]);

  const pct = bal && bal.daily_cap ? Math.min(100, Math.round((bal.daily_earned / bal.daily_cap) * 100)) : 0;

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <div className="sticky top-0 z-30 backdrop-blur-xl bg-black/80 border-b border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 h-14 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-zinc-400 hover:text-white" data-testid="earn-back">
            <ArrowLeft size={14} /> Hustler Haberdashery
          </Link>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">
            /earn-engine · Frequency 2674
          </div>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500">
            Cronos · D1 Ledger
          </div>
        </div>
      </div>

      <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-12 pb-8" data-testid="earn-hero">
        <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-emerald-400 mb-2 flex items-center gap-2">
          <Radio size={11} className="animate-pulse" /> SZNX Yield Engine · Active
        </div>
        <h1 className="font-display font-black text-5xl sm:text-7xl tracking-tighter text-white">
          The Earn <span className="text-[#F5C518]">Engine</span>
        </h1>
        <p className="mt-3 text-base sm:text-lg text-zinc-400 max-w-2xl">
          Watch · Listen · Refer · Ascend. Proof of Attention → SZNX on the D1 Sovereign Ledger.
          One token. Three verbs: <span className="text-emerald-400 font-mono">Swap</span> ·
          <span className="text-[#29ABE2] font-mono"> Stream</span> ·
          <span className="text-[#F5C518] font-mono"> Shop</span>.
        </p>
      </section>

      {/* Live balance — authed users only */}
      {authed && (
        <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-8" data-testid="earn-balance-card">
          <div className="rounded-2xl border border-[#F5C518]/40 bg-gradient-to-br from-[#F5C518]/10 via-black to-black p-6 sm:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500">Your Balance · Live</div>
                <div className="font-display font-black text-5xl sm:text-6xl text-[#F5C518] mt-1" data-testid="earn-balance">
                  {bal ? bal.balance.toLocaleString() : "—"} <span className="text-2xl text-zinc-400">SZNX</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500">Today</div>
                <div className="font-mono font-bold text-2xl text-emerald-400 mt-1">
                  {bal?.daily_earned ?? 0} / {bal?.daily_cap ?? 20}
                </div>
              </div>
            </div>
            <div className="h-2 rounded-full bg-zinc-900 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 via-[#F5C518] to-[#E50914] transition-all duration-1000"
                style={{ width: `${pct}%` }}
                data-testid="earn-progress"
              />
            </div>
            <div className="mt-3 text-[11px] font-mono text-zinc-500 flex items-center gap-2">
              <Zap size={11} className="text-[#F5C518]" />
              Passive listener active · pings the ledger every 10 min while this tab is open.
            </div>
          </div>
        </section>
      )}

      {!authed && (
        <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-8" data-testid="earn-cta-unauth">
          <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/40 via-black to-black p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-emerald-400 mb-1">Sign in to start earning</div>
              <div className="font-display font-black text-2xl">Free trial · No card. No bank. No fiat.</div>
            </div>
            <Link to="/register" className="inline-flex items-center gap-2 h-11 px-6 rounded-md bg-emerald-500 hover:bg-emerald-400 text-black font-mono text-[12px] font-bold uppercase tracking-widest" data-testid="earn-cta-register">
              <Coins size={14} /> Activate Wallet
            </Link>
          </div>
        </section>
      )}

      {/* Mechanics */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-10 grid sm:grid-cols-3 gap-4" data-testid="earn-mechanics">
        <Metric label="Rate" value="1 SZNX / 10 min" icon={<Tv size={18} />} accent="#F5C518" />
        <Metric label="Daily Cap" value="20 SZNX" icon={<Trophy size={18} />} accent="#22C55E" />
        <Metric label="Lifetime Referral" value="1% forever" icon={<Coins size={18} />} accent="#29ABE2" />
      </section>

      {/* Sources */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-16" data-testid="earn-sources">
        <div className="flex items-baseline justify-between mb-3 border-b border-zinc-800 pb-2">
          <h2 className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-400 flex items-center gap-2">
            <Music2 size={12} /> Proof-of-Attention Sources
          </h2>
          <span className="text-[10px] font-mono text-zinc-500">{SOURCES.length} surfaces live</span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SOURCES.map((s) => (
            <div
              key={s.name}
              className="rounded-xl border border-zinc-800 bg-gradient-to-br from-zinc-900/40 to-black p-4"
              data-testid="earn-source-card"
            >
              <div className="flex items-center gap-2 mb-2" style={{ color: s.color }}>
                <span className="w-2 h-2 rounded-full" style={{ background: s.color }} />
                <span className="text-[10px] font-mono uppercase tracking-[0.28em]">{s.kind}</span>
              </div>
              <div className="font-display font-bold text-base text-white">{s.name}</div>
              <div className="text-[11px] font-mono text-zinc-500 mt-1">{s.rate}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value, icon, accent }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-gradient-to-br from-zinc-900/40 to-black p-5">
      <div className="flex items-center gap-2 mb-2" style={{ color: accent }}>
        {icon}
        <span className="text-[10px] font-mono uppercase tracking-[0.28em]">{label}</span>
      </div>
      <div className="font-display font-black text-3xl text-white tracking-tighter">{value}</div>
    </div>
  );
}
