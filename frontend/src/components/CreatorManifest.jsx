import React from "react";
import { Award, EyeOff, Eye, Zap } from "lucide-react";

/**
 * <CreatorManifest /> — public credentials block.
 *
 * Multi-platinum sovereign creator credentialing. Shows the cult-of-
 * personality numbers (silenced ministry, total reach, broadcast status)
 * and a 4-tile grid of empire surfaces shipped across the federation.
 *
 * The 4 surface images are screenshots of mobile-pod surfaces (D1
 * Sovereign Ledger, Sovereign Wallet, ALEXA OS Relay, SKYCAP Spatial
 * Web). They are PROOF, not interactive — clicking does not navigate.
 * Treat as portfolio thumbnails celebrating empire surface area.
 */
const SURFACES = [
  {
    label: "D1 Sovereign Ledger",
    sub: "Cloudflare D1 · +1 SZN / 600s",
    img: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/nxym46jp_IMG_0621.jpeg",
    accent: "#22C55E",
  },
  {
    label: "Sovereign Wallet",
    sub: "BTCC · Rainbow · SZN Token",
    img: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/2rse5ddt_IMG_0608.jpeg",
    accent: "#F59E0B",
  },
  {
    label: "ALEXA OS · Relay",
    sub: "Smart Home · Fire TV · CEREBRO",
    img: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/q83dkzxv_IMG_0595.jpeg",
    accent: "#38BDF8",
  },
  {
    label: "SKYCAP Spatial Web",
    sub: "Three.js · Yield Galaxy · Void Engine",
    img: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/gm4q80ca_IMG_0594.jpeg",
    accent: "#22D3EE",
  },
];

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

      {/* Surfaces */}
      <div className="flex items-end justify-between flex-wrap gap-3 mb-5">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500 mb-1">
            Empire Surfaces · Federated
          </div>
          <h3 className="font-display font-black text-2xl sm:text-3xl tracking-tighter text-white">
            What the signal built.
          </h3>
        </div>
        <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-600">
          {SURFACES.length} surfaces shipped
        </div>
      </div>

      <div
        className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4"
        data-testid="creator-surfaces"
      >
        {SURFACES.map((s) => (
          <div
            key={s.label}
            className="group relative rounded-xl border border-zinc-800 bg-zinc-950 overflow-hidden hover:-translate-y-1 transition-transform"
            data-testid={`surface-${s.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
          >
            <div className="aspect-[3/4] bg-black overflow-hidden">
              <img
                src={s.img}
                alt={s.label}
                loading="lazy"
                className="w-full h-full object-cover object-top opacity-90 group-hover:opacity-100 transition-opacity"
              />
            </div>
            <div
              className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black via-black/85 to-transparent"
              style={{ boxShadow: `inset 0 1px 0 ${s.accent}33` }}
            >
              <div
                className="text-[9px] font-mono uppercase tracking-[0.3em] mb-0.5"
                style={{ color: s.accent }}
              >
                Surface
              </div>
              <div className="font-display font-black text-sm text-white tracking-tight leading-tight">
                {s.label}
              </div>
              <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mt-1">
                {s.sub}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 text-[10px] font-mono uppercase tracking-widest text-zinc-600">
        ▸ Federated surfaces shipped from the mobile pod · this web layer is one of many
      </div>
    </section>
  );
}
