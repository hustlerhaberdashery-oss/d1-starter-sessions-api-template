import React from "react";
import { Link } from "react-router-dom";

const ROKU_ART = "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/al3z89ha_Illo_SOC_100M-Streamers_16-9_16-9.png";
const TV_SLATE = "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/tqkuljyc_HUSTLER%20TV%20LOGO.png";

const CATALOG = [
  { k: "MOVIES", v: "592", sub: "public-domain · sovereign cinema", c: "text-[#F5C518]" },
  { k: "SERIES", v: "45", sub: "1,946 episodes · curated", c: "text-emerald-300" },
  { k: "ALBUMS", v: "54", sub: "songs · Shugify masters", c: "text-cyan-300" },
  { k: "BOOKS", v: "646", sub: "Banned + canonical · 2× yield", c: "text-rose-300" },
];

/**
 * CTV Launch Pitch — broadcast-slate + Roku 100M households + catalog stats.
 * Sits between the SZN·RWA·DEX hero and the Free Channel Guide.
 */
export default function CtvLaunchPitch() {
  return (
    <section
      data-testid="ctv-launch-pitch"
      className="relative mx-auto max-w-[1440px] px-4 sm:px-8 py-16 sm:py-20"
    >
      {/* Header strip */}
      <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518] mb-3">
        <span className="w-2 h-2 rounded-full bg-[#F5C518] animate-pulse" />
        FLIXX ENGINE · SOVEREIGN BROADCAST · ROKU APPROVED
      </div>
      <h2 className="font-display font-black text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-[0.95] max-w-3xl">
        100 MILLION HOUSEHOLDS.<br />
        <span className="text-[#F5C518]">ONE EMPIRE.</span>
      </h2>
      <p className="mt-4 max-w-2xl text-sm text-[#B3B3B3] leading-relaxed">
        FLIXX ENGINE ships to every Roku in North America the moment the slate goes live. 592 films, 45 series across 1,946 episodes, 54 master tracks, 646 banned and canonical books — all routed through one SZNX-backed CTV channel.
      </p>

      {/* Hero row — broadcast slate + Roku art */}
      <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Broadcast Slate */}
        <div
          className="lg:col-span-5 rounded-2xl overflow-hidden border border-[#F5C518]/20 bg-gradient-to-br from-[#1a0a2e] to-black aspect-square relative group"
          data-testid="ctv-broadcast-slate"
        >
          <img
            src={TV_SLATE}
            alt="HUSTLER HABERDASHERY TV — Sovereign Streaming Network"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
            loading="lazy"
          />
          <div className="absolute bottom-0 inset-x-0 p-4 bg-gradient-to-t from-black/90 to-transparent">
            <div className="text-[9px] font-mono uppercase tracking-[0.28em] text-[#F5C518] mb-1">
              CH 858946 · CODE PCRDTJV · U.C.C. 1-308
            </div>
            <div className="font-display font-black text-base tracking-tight">BROADCAST SLATE · ACTIVE</div>
          </div>
        </div>

        {/* Roku 100M Households */}
        <div
          className="lg:col-span-7 rounded-2xl overflow-hidden border border-white/8 bg-gradient-to-br from-[#2D1B69] to-[#1a0a2e] aspect-[16/9] relative group"
          data-testid="ctv-roku-100m"
        >
          <img
            src={ROKU_ART}
            alt="Roku · 100 Million Streaming Households and Counting"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
            loading="lazy"
          />
          <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-black/70 border border-[#F5C518]/30 backdrop-blur-sm text-[10px] font-mono uppercase tracking-[0.25em] text-[#F5C518]">
            ▸ DISTRIBUTION TARGET
          </div>
          <div className="absolute bottom-0 inset-x-0 p-5 bg-gradient-to-t from-black/95 to-transparent">
            <div className="text-[9px] font-mono uppercase tracking-[0.28em] text-[#B3B3B3] mb-1">
              CTV LANDING · NORTH AMERICA
            </div>
            <div className="font-display font-black text-2xl tracking-tight">100,000,000 households · one tap to add</div>
          </div>
        </div>
      </div>

      {/* Catalog stats — 4 tiles */}
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3" data-testid="ctv-catalog-stats">
        {CATALOG.map((s) => (
          <div
            key={s.k}
            className="rounded-xl border border-white/8 bg-zinc-950/80 p-5 hover:border-[#F5C518]/30 transition-colors"
            data-testid={`ctv-stat-${s.k.toLowerCase()}`}
          >
            <div className="text-[9px] font-mono uppercase tracking-[0.3em] text-[#B3B3B3]">{s.k}</div>
            <div className={`mt-2 font-display font-black text-4xl ${s.c}`}>{s.v}</div>
            <div className="mt-1 text-[10px] font-mono uppercase tracking-[0.2em] text-[#B3B3B3]/70">
              {s.sub}
            </div>
          </div>
        ))}
      </div>

      {/* CTA strip */}
      <div className="mt-8 flex flex-wrap items-center gap-3 text-sm">
        <Link
          to="/cinema"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F5C518] text-black font-semibold hover:bg-[#E5B500] transition-colors"
          data-testid="ctv-cta-cinema"
        >
          ▸ Browse 592 films
        </Link>
        <Link
          to="/sovereign-kindle"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/15 text-white hover:bg-white/5 transition-colors"
          data-testid="ctv-cta-kindle"
        >
          ▸ Open the 646-book library
        </Link>
        <Link
          to="/earn-engine"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-emerald-400/30 text-emerald-300 hover:bg-emerald-400/10 transition-colors"
          data-testid="ctv-cta-earn"
        >
          ▸ Earn while you watch
        </Link>
      </div>
    </section>
  );
}
