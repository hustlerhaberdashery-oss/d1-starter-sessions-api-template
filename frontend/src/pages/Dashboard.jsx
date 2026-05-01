import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import SovereignSeal from "@/components/SovereignSeal";
import SimulcastRibbon from "@/components/SimulcastRibbon";
import OriginalsRow from "@/components/OriginalsRow";
import T1000Intro from "@/components/T1000Intro";
import CouncilWidget from "@/components/CouncilWidget";
import BondStrip from "@/components/BondStrip";
import I2EBar from "@/components/I2EBar";
import WarRoomHeader from "@/components/WarRoomHeader";
import DfxReconciliationWidget from "@/components/DfxReconciliationWidget";
import TetrahedronSeal from "@/components/TetrahedronSeal";
import GoldenLinkCTA from "@/components/GoldenLinkCTA";
import SovereignPortfolio from "@/components/SovereignPortfolio";
import CronosVerifyWidget from "@/components/ChainVerifyWidget";
import AnorakBountyGrid from "@/components/AnorakBountyGrid";
import AnorakLeaderboard from "@/components/AnorakLeaderboard";
import ShugConstitutionWidget from "@/components/ShugConstitutionWidget";
import SovereignVigil from "@/components/SovereignVigil";
import SocialGrid from "@/components/SocialGrid";
import ConstitutionTicker from "@/components/ConstitutionTicker";
import ScepterAllodium from "@/components/ScepterAllodium";
import DecreeWarRoom from "@/components/DecreeWarRoom";
import SystemHealth from "@/components/SystemHealth";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Radio, Tv, Coins, ShoppingBag, Network, LayoutGrid, Music4, Disc3, Play } from "lucide-react";

const MODULE_DISPLAY = {
  CerebroLiveNode:     { label: "Live Stream",   sub: "Your home stream node",        Icon: Radio,       color: "#29ABE2" },
  IPTVPlayer:          { label: "Free Live TV",  sub: "12 channels streaming now",    Icon: Tv,          color: "#E50914" },
  SZNXPromoPlayer:     { label: "Watch & Earn",  sub: "Earn SZN while you watch",     Icon: Coins,       color: "#22C55E" },
  HaberdasheryShoppe:  { label: "Shop",          sub: "Hustler Haberdashery retail",  Icon: ShoppingBag, color: "#F5C518" },
  UltronHive:          { label: "Creators",      sub: "Featured talent & crew",       Icon: Network,     color: "#29ABE2" },
  ZionContentGrid:     { label: "On Demand",     sub: "Movies & series library",      Icon: LayoutGrid,  color: "#E50914" },
  ShugifyPlayer:       { label: "Shugify",       sub: "Music & street gospel",        Icon: Music4,      color: "#F5C518" },
  DJSoundwaveVault:    { label: "DJ Mixes",      sub: "Live sets & mixtapes",         Icon: Disc3,       color: "#29ABE2" },
};

export default function Dashboard() {
  const { user } = useAuth();
  const [modules, setModules] = useState([]);
  const [balance, setBalance] = useState({ balance: 0, daily_earned: 0, daily_cap: 20, rate: "+1 SZN / 10 min" });
  const [featured, setFeatured] = useState(null);
  const [census, setCensus] = useState(null);
  const [showIntro, setShowIntro] = useState(() => sessionStorage.getItem("t1000_played") !== "1");

  useEffect(() => {
    (async () => {
      try {
        const [m, b, f] = await Promise.all([api.get("/modules"), api.get("/sznx/balance"), api.get("/content/featured")]);
        setModules(m.data.modules);
        setBalance(b.data);
        setFeatured(f.data.featured);
      } catch {}
    })();
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/census/level")
      .then((r) => { if (!cancelled) setCensus(r.data); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [user?.email]);

  const onIntroDone = () => {
    sessionStorage.setItem("t1000_played", "1");
    setShowIntro(false);
  };

  const pct = Math.min(100, Math.round((balance.daily_earned / balance.daily_cap) * 100));

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white">
      {showIntro && <T1000Intro onDone={onIntroDone}/>}
      <SimulcastRibbon />
      <Navbar />
      <ConstitutionTicker />
      <SystemHealth />
      <WarRoomHeader />

      {/* BILLBOARD featured */}
      {featured && (
        <section className="relative min-h-[70vh] flex items-end pb-16" data-testid="dashboard-billboard">
          <img src={featured.backdrop} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/60 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0A0A0A] to-transparent" />
          <div className="relative mx-auto max-w-[1440px] w-full px-4 sm:px-10">
            <div className="inline-flex items-center gap-2 bg-[#E50914] text-white text-[11px] font-bold uppercase tracking-[0.15em] px-3 py-1.5 rounded mb-5">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"/> Now Streaming
            </div>
            <h1 className="font-display font-black text-5xl sm:text-7xl tracking-tighter max-w-4xl">{featured.title}</h1>
            <p className="mt-5 max-w-2xl text-[#E5E5E5] text-base">{featured.tagline}</p>
            <div className="mt-8 flex flex-wrap gap-3 items-center">
              <Link to="/module/SZNXPromoPlayer" data-testid="billboard-play-btn">
                <Button className="bg-white hover:bg-white/90 text-black rounded-md h-12 px-8 font-bold"><Play size={18} className="mr-2 fill-black"/>Play</Button>
              </Link>
              <Button variant="outline" className="bg-white/10 hover:bg-white/20 border-white/20 text-white rounded-md h-12 px-8 font-bold">More Info</Button>
              <div className="ml-2"><I2EBar target={featured.id}/></div>
            </div>
          </div>
        </section>
      )}

      {/* Greeting + earn + bond */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-10 py-8 space-y-6" data-testid="dashboard-greeting">
        <BondStrip />
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <div className="text-xs uppercase tracking-widest text-[#B3B3B3] font-semibold">Welcome back</div>
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <h2 className="font-display font-black text-3xl tracking-tighter">{user?.name || user?.email}</h2>
              {census?.level != null && (
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-[#F5C518]/40 bg-[#F5C518]/10 text-[#F5C518] font-mono uppercase tracking-[0.22em] text-[10px] font-bold"
                  data-testid="dashboard-census-level-badge"
                  title={census.oracle_reachable ? "Census Bureau · verified" : "Census Bureau · cached"}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F5C518]" />
                  Level {census.level}
                </span>
              )}
            </div>
          </div>
          <div className="rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/5 p-5 min-w-[320px]" data-testid="sznx-stat-card">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.2em] text-[#22C55E] font-bold">SZN Balance</span>
              <span className="text-[10px] text-[#B3B3B3]">{balance.rate}</span>
            </div>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="font-display font-black text-4xl text-[#22C55E]" data-testid="sznx-dashboard-balance">{balance.balance}</span>
              <span className="text-xs text-[#B3B3B3]">SZN</span>
            </div>
            <div className="mt-3 h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full bg-[#22C55E]" style={{ width: `${pct}%` }} />
            </div>
            <div className="mt-2 flex justify-between text-[10px] text-[#B3B3B3] font-mono">
              <span data-testid="dashboard-daily-progress">Today {balance.daily_earned}/{balance.daily_cap}</span>
              <span>Resets 00:00 UTC</span>
            </div>
          </div>
        </div>
      </section>

      {/* The Council */}
      <CouncilWidget />

      {/* Singularity Originals · Genesis Trinity */}
      <OriginalsRow />

      {/* WAR ROOM · Reconciliation + Tetrahedron + Golden Link */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-10 pb-8" data-testid="war-room-section">
        <div className="mb-5">
          <div className="text-[11px] uppercase tracking-[0.3em] text-[#F5C518] font-bold">Cinematic War Room · Vibranium</div>
          <h3 className="font-display font-black text-2xl tracking-tighter mt-1">DFX Strategic Arm</h3>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <DfxReconciliationWidget />
          <TetrahedronSeal />
          <GoldenLinkCTA />
        </div>
        <div className="mt-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
          <CronosVerifyWidget />
          <div className="rounded-xl border border-white/10 bg-[#141414] p-5">
            <div className="text-[11px] uppercase tracking-[0.3em] text-[#22C55E] font-bold">Muur Admirals Bridge</div>
            <div className="font-display font-bold text-base mt-1">Command · Forge · DEX</div>
            <p className="text-xs text-[#B3B3B3] mt-3 leading-relaxed">
              Your R3-secured bridge console. The SZN Protocol tokenizes real-world assets —
              Real Estate, Gold, Commodities — wrapped and fractionalized.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2 text-[10px] font-mono uppercase tracking-widest">
              <div className="rounded border border-white/10 bg-black/40 p-2 text-center"><div className="text-[#29ABE2]">Bridge</div><div className="text-white/60 mt-0.5">Command</div></div>
              <div className="rounded border border-white/10 bg-black/40 p-2 text-center"><div className="text-[#F5C518]">DEX</div><div className="text-white/60 mt-0.5">AMM</div></div>
              <div className="rounded border border-white/10 bg-black/40 p-2 text-center"><div className="text-[#22C55E]">Vault</div><div className="text-white/60 mt-0.5">Forge</div></div>
            </div>
          </div>
        </div>
      </section>

      {/* Sovereign Portfolio · Asset Trinity */}
      <SovereignPortfolio />

      {/* S.H.U.G. Constitution · Ultron Prime */}
      <ShugConstitutionWidget />

      {/* Sovereign Vigil · Dead Man's Switch */}
      <SovereignVigil />

      {/* Scepter · IP Allodium (Publishing Vessels) */}
      <ScepterAllodium />

      {/* Decree War Room · Bluesky Voice Bureau */}
      <DecreeWarRoom />

      {/* Social Grid · Ghost-Writer vertical feed */}
      <SocialGrid />

      {/* Anorak Protocol · Dystopian Bounty Grid */}
      <AnorakBountyGrid />

      {/* Leaderboard */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-10 pb-8">
        <AnorakLeaderboard />
      </section>

      {/* Browse rows */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-10 py-8" data-testid="modules-grid">
        <div className="mb-6">
          <h3 className="font-display font-black text-2xl tracking-tighter">Browse</h3>
          <p className="text-sm text-[#B3B3B3] mt-1">Pick a lane — every module is its own earning sector.</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {modules.map((m, i) => {
            const disp = MODULE_DISPLAY[m.key] || { label: m.title, sub: m.subtitle, Icon: LayoutGrid, color: "#29ABE2" };
            const Icon = disp.Icon;
            return (
              <Link key={m.key} to={`/module/${m.key}`}
                className="liquid-card group relative rounded-xl border border-white/10 bg-[#141414] hover:bg-[#1A1A1A] hover:border-white/30 p-5 block hover-lift min-h-[170px]"
                data-testid={`module-link-${m.key}`}>
                <div className="flex items-start justify-between relative z-[2]">
                  <div className="w-11 h-11 rounded-md grid place-items-center" style={{ background: `${disp.color}22`, border: `1px solid ${disp.color}55` }}>
                    <Icon size={18} color={disp.color} />
                  </div>
                  <span className="text-[10px] text-[#6B6B6B] font-mono">0{i+1}</span>
                </div>
                <div className="mt-8 relative z-[2]">
                  <div className="font-display font-bold text-lg">{disp.label}</div>
                  <div className="text-xs text-[#B3B3B3] mt-1">{disp.sub}</div>
                </div>
                <div className="absolute bottom-4 right-5 text-[11px] text-[#B3B3B3] group-hover:text-white transition z-[2]">Open →</div>
              </Link>
            );
          })}
        </div>
      </section>

      <SovereignSeal />
    </div>
  );
}
