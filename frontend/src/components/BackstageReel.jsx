import React, { useState } from "react";
import { Film, ExternalLink } from "lucide-react";

/**
 * <BackstageReel /> — Binge TV Awards · backstage masters.
 *
 * Sourced from backend SUZERAIN_VAULT (BACKSTAGE group). Plays in-app,
 * never redirects. Three cameras: Cam 4 Backstage, Cam 4 Sprinter Exit,
 * Cam 13 raw roll.
 */
const REEL = [
  { id: "sv-001", label: "Cam 4 · Shug + James · Backstage",        url: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/gxsnag4w_CAM%204%20SHUG%20AND%20JAMES%20BACKSTAGE.MOV" },
  { id: "sv-002", label: "Cam 4 · Exit From Sprinter",              url: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/9rhtpyk5_CAM%204%20exit%20from%20sprinter.MOV" },
  { id: "sv-003", label: "Cam 13 · Raw Roll",                       url: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/kgybdv6t_C0013.MOV" },
  { id: "sv-004", label: "Binge TV Awards · Opening Video",          url: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/qvisk47e_The%20binge%20tv%20awards%20OPENING%20VIDEO.mp4" },
  { id: "sv-005", label: "Chainflower · Live Performance",           url: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/q1d613ya_CHAINFLOWER%20PERFORMANCE%20LIVE%20.MP4" },
  { id: "sv-006", label: "Sovereign · 2021 Roll",                    url: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/yerubtkv_20210730_145307.mov" },
  { id: "sv-007", label: "Promo · Seventies Cut",                    url: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/uipe7558_70s-seventies.mp4" },
];

export default function BackstageReel() {
  const [idx, setIdx] = useState(0);
  const active = REEL[idx];
  return (
    <div className="mt-7 max-w-3xl rounded-2xl border border-[#F5C518]/25 bg-black/50 overflow-hidden" data-testid="hero-backstage-reel">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-900">
        <div className="inline-flex items-center gap-2">
          <Film size={12} className="text-[#F5C518]" />
          <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518] font-bold">
            Backstage · Binge TV Awards · Sovereign Masters
          </span>
        </div>
        <div className="flex gap-1">
          {REEL.map((r, i) => (
            <button
              key={r.id}
              onClick={() => setIdx(i)}
              className={`w-7 h-7 rounded text-[10px] font-mono font-bold tracking-widest transition-colors ${
                i === idx ? "bg-[#F5C518] text-black" : "bg-zinc-900 text-zinc-400 hover:text-white"
              }`}
              data-testid={`hero-backstage-pick-${r.id}`}
            >
              {String(i + 1).padStart(2, "0")}
            </button>
          ))}
        </div>
      </div>
      <div className="relative aspect-video bg-black">
        <video
          key={active.id}
          src={active.url}
          autoPlay
          muted
          loop
          playsInline
          controls
          className="absolute inset-0 w-full h-full object-contain bg-black"
          data-testid="hero-backstage-video"
        />
      </div>
      <div className="px-4 py-2.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-zinc-400 border-t border-zinc-900">
        <span className="truncate" data-testid="hero-backstage-title">{active.label}</span>
        <a
          href="/web6#web6-binge-reel"
          className="inline-flex items-center gap-1 text-zinc-500 hover:text-[#F5C518]"
          data-testid="hero-backstage-deck-link"
        >
          View in investor deck <ExternalLink size={10} />
        </a>
      </div>
    </div>
  );
}
