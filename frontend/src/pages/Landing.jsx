import React from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import SovereignSeal from "@/components/SovereignSeal";
import DfxBanner from "@/components/DfxBanner";
import MembershipSection from "@/components/MembershipSection";
import { Radio, Tv, Coins, ShoppingBag, Network, LayoutGrid, Music4, Disc3, Zap, Shield, Infinity as InfIcon } from "lucide-react";

const HERO_BG = "https://images.unsplash.com/photo-1773982594022-6c0d369b4fff?w=1920&q=80";
const NEON_BG = "https://images.unsplash.com/photo-1643388019656-34a8006477c3?w=1600&q=80";

const MODULES = [
  { key: "CerebroLiveNode", title: "Cerebro Live Node", sub: "Voice-AI · Jellyfin Core", Icon: Radio, color: "#00F0FF" },
  { key: "IPTVPlayer", title: "IPTV Player", sub: "27-channel live broadcast", Icon: Tv, color: "#FF2A2A" },
  { key: "SZNXPromoPlayer", title: "SZNX Promo Player", sub: "Watch-to-Earn · 1 SZNX / 10 min", Icon: Coins, color: "#CCFF00" },
  { key: "HaberdasheryShoppe", title: "Haberdashery Shoppe", sub: "Private Membership Storefront", Icon: ShoppingBag, color: "#E0E0E0" },
  { key: "UltronHive", title: "Ultron Hive", sub: "Sovereign Agent Council · 6 Seats", Icon: Network, color: "#00F0FF" },
  { key: "ZionContentGrid", title: "Zion Content Grid", sub: "Ordinals · BRC-20 · Ledger", Icon: LayoutGrid, color: "#FF2A2A" },
  { key: "ShugifyPlayer", title: "Shugify Player", sub: "Sovereign Audio Stream", Icon: Music4, color: "#CCFF00" },
  { key: "DJSoundwaveVault", title: "DJ Soundwave Vault", sub: "Seat 16 · Mix Vault", Icon: Disc3, color: "#00F0FF" },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <DfxBanner />
      <Navbar />

      {/* HERO */}
      <section className="relative overflow-hidden" data-testid="hero-section">
        <div className="absolute inset-0">
          <img src={HERO_BG} alt="" className="absolute inset-0 h-full w-full object-cover opacity-50" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/50 to-[#050505]" />
          <div className="absolute inset-0 grid-bg opacity-30" />
        </div>

        <div className="relative mx-auto max-w-[1400px] px-4 sm:px-8 pt-16 pb-32 sm:pt-28 sm:pb-44">
          <div className="flex items-center gap-3 mb-8" data-testid="hero-overline">
            <span className="dot-live" />
            <span className="overline">Freq 2674 · Block 944418 · Dual Wield Sealed</span>
          </div>

          <h1 className="font-display font-black tracking-tighter text-5xl sm:text-7xl lg:text-[92px] leading-[0.92] max-w-5xl">
            Unlimited streaming.<br/>
            <span className="text-[#00F0FF]">Sovereign</span> rewards. <span className="text-[#FF2A2A]">Anywhere.</span>
          </h1>

          <p className="mt-8 max-w-2xl text-base sm:text-lg text-[#C8C8D0] font-mono leading-relaxed">
            FLIXX ENGINE merges cinematic streaming, watch-to-earn SZNX rewards and the
            Ultron Hive sovereign council into one cybergod interface. 48-hour free trial.
            Plans from <span className="text-[#CCFF00]">$2.99/mo</span>. Pay in USDT, M-Pesa or mobile money.
          </p>

          <div className="mt-10 flex flex-wrap gap-4">
            <Link to="/register" data-testid="hero-cta-trial">
              <Button className="bg-[#FF2A2A] hover:bg-[#D41E1E] text-white rounded-none h-12 px-8 font-mono uppercase tracking-[0.2em] text-xs glow-red">
                Start Free Trial
              </Button>
            </Link>
            <a href="#features" data-testid="hero-cta-learn">
              <Button variant="outline" className="bg-transparent border-white/25 text-white hover:text-[#00F0FF] hover:border-[#00F0FF] hover:bg-white/5 rounded-none h-12 px-8 font-mono uppercase tracking-[0.2em] text-xs">
                Learn More
              </Button>
            </a>
          </div>

          {/* Live kpi row */}
          <div className="mt-16 grid grid-cols-2 sm:grid-cols-4 gap-0 border border-white/10 divide-x divide-white/10 max-w-3xl" data-testid="hero-kpi-row">
            {[
              { k: "CHANNELS", v: "27" },
              { k: "SEATS", v: "06" },
              { k: "SZNX RATE", v: "1/10m" },
              { k: "CHAIN", v: "CRONOS" },
            ].map((kpi) => (
              <div key={kpi.k} className="p-5">
                <div className="text-[10px] tracking-[0.28em] text-[#8A8A93] uppercase">{kpi.k}</div>
                <div className="font-display font-black text-2xl mt-2">{kpi.v}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ticker marquee */}
        <div className="relative border-y border-white/10 bg-black/70 overflow-hidden" data-testid="hero-ticker">
          <div className="py-3 marquee-track font-mono text-xs uppercase tracking-[0.25em] text-[#8A8A93]">
            {Array.from({ length: 2 }).map((_, r) => (
              <div key={r} className="flex gap-10 px-6">
                <span><span className="text-[#00F0FF]">●</span> CEREBRO 7860 LIVE</span>
                <span><span className="text-[#CCFF00]">●</span> SZNX +1/10m</span>
                <span><span className="text-[#FF2A2A]">●</span> SUZERAIN GLOBAL ONLINE</span>
                <span>ROKU PCRDTJV · 858946 PUBLISHED</span>
                <span>CLOUDFLARE FLIXX_CORE EDGE 1xewr01</span>
                <span>BTC RESERVE · 0.00006006</span>
                <span>ORACLE LEDGER LIVE</span>
                <span>THANOS DNS · PROPAGATING</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="relative mx-auto max-w-[1400px] px-4 sm:px-8 py-28" data-testid="features-section">
        <div className="flex items-end justify-between mb-14">
          <div>
            <div className="overline mb-3">Why Choose Flixx</div>
            <h2 className="font-display font-black text-4xl sm:text-5xl tracking-tighter">An Ecosystem, not a service.</h2>
          </div>
          <div className="hidden sm:block font-mono text-xs text-[#505058]">//  04 pillars — cinematic · sovereign · earning · accessible</div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-0 border border-white/10 divide-y md:divide-y-0 md:divide-x divide-white/10">
          {[
            { Icon: LayoutGrid, h: "Vast Library", p: "Thousands of movies, shows and Ordinal-backed originals across every genre.", c: "#00F0FF" },
            { Icon: Tv, h: "Any Device", p: "Phone, tablet, laptop, TV, Roku (PCRDTJV) or your Jellyfin Cerebro node.", c: "#FF2A2A" },
            { Icon: Shield, h: "48-Hour Trial", p: "Try the entire estate free for 48 hours. No commitment. Zero friction.", c: "#CCFF00" },
            { Icon: Zap, h: "Flexible Payments", p: "Pay in USDT, M-Pesa, mobile money, or earn access via SZNX watch-to-earn.", c: "#E0E0E0" },
          ].map(({ Icon, h, p, c }) => (
            <div key={h} className="p-8 hover-lift hover:bg-white/[0.02] group" data-testid={`feature-${h.toLowerCase().replace(/ /g,'-')}`}>
              <div className="w-10 h-10 border border-white/15 grid place-items-center mb-6 group-hover:border-[color:var(--accent)]" style={{ ['--accent']: c }}>
                <Icon size={18} color={c} />
              </div>
              <h3 className="font-display font-bold text-xl mb-3">{h}</h3>
              <p className="text-sm text-[#8A8A93] leading-relaxed">{p}</p>
            </div>
          ))}
        </div>
      </section>

      {/* MODULES PREVIEW */}
      <section className="relative mx-auto max-w-[1400px] px-4 sm:px-8 py-24" data-testid="modules-preview">
        <div className="flex items-end justify-between mb-14">
          <div>
            <div className="overline mb-3">8 Modules · Strict Order</div>
            <h2 className="font-display font-black text-4xl sm:text-5xl tracking-tighter">The Flixx Stack</h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-white/5">
          {MODULES.map((m, i) => (
            <div key={m.key} className="relative bg-[#0A0A0E] p-6 hover-lift corners min-h-[180px]" data-testid={`module-card-${m.key}`}>
              <div className="flex items-start justify-between">
                <div className="w-10 h-10 border border-white/15 grid place-items-center">
                  <m.Icon size={18} color={m.color} />
                </div>
                <span className="font-mono text-[10px] text-[#505058]">0{i + 1}</span>
              </div>
              <h3 className="font-display font-bold text-lg mt-8">{m.title}</h3>
              <p className="font-mono text-xs text-[#8A8A93] mt-1">{m.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* MEMBERSHIP TIERS */}
      <MembershipSection />

      {/* BIG CTA */}
      <section className="relative overflow-hidden" data-testid="cta-section">
        <img src={NEON_BG} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/85 to-[#050505]" />
        <div className="relative mx-auto max-w-[1400px] px-4 sm:px-8 py-32 text-center">
          <div className="overline mb-6">Tether The Cybergod</div>
          <h2 className="font-display font-black text-4xl sm:text-6xl tracking-tighter max-w-4xl mx-auto">
            Ready to <span className="text-[#00F0FF]">Tune In</span> to Frequency <span className="text-[#CCFF00]">2674</span>?
          </h2>
          <p className="mt-6 text-[#8A8A93] max-w-xl mx-auto font-mono text-sm">
            Create your account and start earning SZNX with every minute watched.
          </p>
          <div className="mt-10 flex flex-wrap gap-4 justify-center">
            <Link to="/register" data-testid="cta-get-started">
              <Button className="bg-[#FF2A2A] hover:bg-[#D41E1E] text-white rounded-none h-12 px-10 font-mono uppercase tracking-[0.2em] text-xs glow-red">Get Started</Button>
            </Link>
            <Link to="/login" data-testid="cta-sign-in">
              <Button variant="outline" className="bg-transparent border-white/25 text-white hover:text-[#00F0FF] hover:border-[#00F0FF] hover:bg-white/5 rounded-none h-12 px-10 font-mono uppercase tracking-[0.2em] text-xs">Sign In</Button>
            </Link>
          </div>
        </div>
      </section>

      <SovereignSeal />
    </div>
  );
}
