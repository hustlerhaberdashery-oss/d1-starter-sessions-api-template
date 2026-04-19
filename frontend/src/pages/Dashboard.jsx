import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import SovereignSeal from "@/components/SovereignSeal";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Radio, Tv, Coins, ShoppingBag, Network, LayoutGrid, Music4, Disc3 } from "lucide-react";

const ICONS = {
  CerebroLiveNode: Radio,
  IPTVPlayer: Tv,
  SZNXPromoPlayer: Coins,
  HaberdasheryShoppe: ShoppingBag,
  UltronHive: Network,
  ZionContentGrid: LayoutGrid,
  ShugifyPlayer: Music4,
  DJSoundwaveVault: Disc3,
};

export default function Dashboard() {
  const { user } = useAuth();
  const [modules, setModules] = useState([]);
  const [balance, setBalance] = useState({ balance: 0, daily_earned: 0, daily_cap: 20, rate: "+1 SZNX / 10 min", chain: "CRONOS", ledger: "D1_SOVEREIGN" });
  const [cerebro, setCerebro] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const [m, b, c] = await Promise.all([
          api.get("/modules"),
          api.get("/sznx/balance"),
          api.get("/content/cerebro"),
        ]);
        setModules(m.data.modules);
        setBalance(b.data);
        setCerebro(c.data);
      } catch {}
    })();
  }, []);

  const pct = Math.min(100, Math.round((balance.daily_earned / balance.daily_cap) * 100));

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <Navbar />

      {/* HEADER BAR */}
      <div className="relative border-b border-white/10 overflow-hidden" data-testid="dashboard-header">
        <div className="absolute inset-0 grid-bg opacity-30" />
        <div className="relative mx-auto max-w-[1400px] px-4 sm:px-8 py-12">
          <div className="flex flex-wrap items-start justify-between gap-8">
            <div>
              <div className="overline mb-3">Citizen · Seat Issued</div>
              <h1 className="font-display font-black text-4xl sm:text-5xl tracking-tighter">Welcome, <span className="text-[#00F0FF]">{user?.name || user?.email}</span></h1>
              <p className="font-mono text-xs text-[#8A8A93] mt-3">Role: <span className="text-white">{user?.role}</span> · Ledger: D1_SOVEREIGN · Chain: CRONOS</p>
            </div>

            {/* SZNX STAT */}
            <div className="border border-[#CCFF00]/30 bg-[#CCFF00]/5 p-6 min-w-[320px] corners" data-testid="sznx-stat-card">
              <div className="flex items-center justify-between">
                <span className="overline !text-[#CCFF00]/90">SZNX Balance</span>
                <span className="font-mono text-[10px] text-[#CCFF00]/70">{balance.rate}</span>
              </div>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="font-display font-black text-5xl text-[#CCFF00]" data-testid="sznx-dashboard-balance">{balance.balance}</span>
                <span className="font-mono text-xs text-[#8A8A93]">SZNX</span>
              </div>
              <div className="mt-4">
                <div className="h-1.5 w-full bg-white/5">
                  <div className="h-full bg-[#CCFF00]" style={{ width: `${pct}%` }} />
                </div>
                <div className="mt-2 flex justify-between font-mono text-[10px] text-[#8A8A93]">
                  <span data-testid="dashboard-daily-progress">Today {balance.daily_earned}/{balance.daily_cap}</span>
                  <span>Cap resets 00:00 UTC</span>
                </div>
              </div>
              <Link to="/module/SZNXPromoPlayer" className="mt-5 block" data-testid="sznx-earn-cta">
                <Button className="w-full bg-[#CCFF00] hover:bg-[#B8E800] text-black rounded-none h-10 font-mono uppercase tracking-[0.2em] text-[10px]">Watch to Earn →</Button>
              </Link>
            </div>
          </div>

          {/* Cerebro status strip */}
          {cerebro && (
            <div className="mt-10 flex flex-wrap gap-6 border border-white/10 p-5 bg-white/[0.02] font-mono text-xs" data-testid="cerebro-status-strip">
              <div className="flex items-center gap-2"><span className="dot-live" /><span className="text-[#8A8A93] uppercase tracking-widest">Cerebro</span><span className="text-white">{cerebro.status}</span></div>
              <div><span className="text-[#8A8A93]">Freq</span> <span className="text-[#00F0FF]">{cerebro.frequency}</span></div>
              <div><span className="text-[#8A8A93]">Port</span> <span className="text-white">{cerebro.port}</span></div>
              <div><span className="text-[#8A8A93]">WebXR</span> <span className="text-[#CCFF00]">{cerebro.webxr}</span></div>
              <div className="ml-auto"><span className="text-[#8A8A93]">Uptime</span> <span className="text-white">{cerebro.uptime_pct}%</span></div>
            </div>
          )}
        </div>
      </div>

      {/* MODULES GRID */}
      <section className="relative mx-auto max-w-[1400px] px-4 sm:px-8 py-16" data-testid="modules-grid">
        <div className="flex items-end justify-between mb-10">
          <div>
            <div className="overline mb-3">App Layout · Strict Order</div>
            <h2 className="font-display font-black text-3xl sm:text-4xl tracking-tighter">Flixx Modules</h2>
          </div>
          <div className="hidden sm:block font-mono text-xs text-[#505058]">//  CerebroLiveNode → DJSoundwaveVault</div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-white/5">
          {modules.map((m, i) => {
            const Icon = ICONS[m.key] || LayoutGrid;
            return (
              <Link key={m.key} to={`/module/${m.key}`}
                className="relative bg-[#0A0A0E] p-6 hover-lift corners min-h-[220px] block hover:bg-white/[0.03]"
                data-testid={`module-link-${m.key}`}>
                <div className="flex items-start justify-between">
                  <div className="w-11 h-11 border border-white/15 grid place-items-center" style={{ borderColor: `${m.accent}55` }}>
                    <Icon size={20} color={m.accent} />
                  </div>
                  <span className="font-mono text-[10px] text-[#505058]">0{i + 1}</span>
                </div>
                <h3 className="font-display font-bold text-lg mt-10">{m.title}</h3>
                <p className="font-mono text-xs text-[#8A8A93] mt-1">{m.subtitle}</p>
                <div className="absolute bottom-4 left-6 right-6 flex items-center justify-between text-[10px] font-mono">
                  <span className="dot-live" style={{ background: m.accent, boxShadow: `0 0 0 0 ${m.accent}` }} />
                  <span className="uppercase tracking-widest" style={{ color: m.accent }}>Open →</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <SovereignSeal />
    </div>
  );
}
