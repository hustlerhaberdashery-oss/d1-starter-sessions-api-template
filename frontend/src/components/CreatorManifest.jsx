import React from "react";
import { Award, EyeOff, Eye, Zap } from "lucide-react";
import EmpireSurfaces from "@/components/EmpireSurfaces";

/**
 * <CreatorManifest /> — public credentials block.
 *
 * Multi-platinum sovereign creator credentialing + LIVE federated empire
 * surfaces. The surface tiles are now functional micro-apps wired to
 * /api/surfaces/* (D1 ledger ticker, sovereign wallet rails, Alexa toggles,
 * Skycap canvas yield galaxy). Static screenshots are gone.
 */

const STATS = [
  { label: "Silenced Ministry", value: "50K+", note: "muted pre-restoration", icon: EyeOff, accent: "#EF4444" },
  { label: "Total Views", value: "Millions", note: "across federated rails", icon: Eye, accent: "#F5C518" },
  { label: "Plaques", value: "Multi-Platinum", note: "verified creator", icon: Award, accent: "#A855F7" },
  { label: "Broadcast", value: "Frequency 2674", note: "signal restored", icon: Zap, accent: "#22C55E" },
];

export default function CreatorManifest() {
  return (
    <section
      id="creator-manifest"
      className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-16"
      data-testid="creator-manifest"
    >
      {/* Eyebrow */}
      <div className="text-[10px] font-mono uppercase tracking-[0.35em] text-[#F5C518] mb-3 inline-flex items-center gap-2">
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#F5C518]" />
        Sovereign Creator Manifest
      </div>

      {/* Headline */}
      <div className="max-w-4xl mb-10">
        <h2 className="font-display font-black text-4xl sm:text-5xl lg:text-6xl tracking-tighter leading-[0.95] text-white">
          Multi-Platinum.{" "}
          <span className="text-[#F5C518]">Muted.</span>{" "}
          <span className="text-white">Restored.</span>
        </h2>
        <p className="mt-5 text-zinc-400 text-base sm:text-lg max-w-2xl leading-relaxed">
          A ministry of fifty thousand was silenced when TikTok pulled the signal.
          The empire answered by building its own broadcast tower —{" "}
          <span className="text-zinc-200">Frequency 2674</span> — and shipping
          surfaces across the federation. Below: the receipts.
        </p>
      </div>

      {/* Stats row */}
      <div
        className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-10"
        data-testid="creator-stats"
      >
        {STATS.map((s) => (
          <div
            key={s.label}
            className="rounded-xl border bg-gradient-to-br from-zinc-900/60 to-black p-4 sm:p-5"
            style={{ borderColor: `${s.accent}33` }}
            data-testid={`creator-stat-${s.label.toLowerCase().replace(/\s+/g, "-")}`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="text-[9px] font-mono uppercase tracking-[0.28em] text-zinc-500">
                {s.label}
              </div>
              <s.icon size={14} style={{ color: s.accent }} />
            </div>
            <div
              className="font-display font-black text-2xl sm:text-3xl tracking-tighter"
              style={{ color: s.accent }}
            >
              {s.value}
            </div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-600 mt-1">
              {s.note}
            </div>
          </div>
        ))}
      </div>

      {/* Surfaces — rebuilt as live functional micro-apps */}
      <EmpireSurfaces />

      <div className="mt-6 text-[10px] font-mono uppercase tracking-widest text-zinc-600">
        ▸ Live surfaces · production rails ship from the mobile pod
      </div>
    </section>
  );
}
