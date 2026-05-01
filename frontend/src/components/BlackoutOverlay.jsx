import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { Lock, Tv, Zap } from "lucide-react";

/**
 * BlackoutOverlay · the 45:00 cut-to-black card.
 * Drop into any video player. Polls /api/player/tier on mount; if the user
 * is on the bait tier, after `cutoff_seconds` of watch time the overlay
 * full-screens itself with the THE FREE SIGNAL ENDS HERE card and the two
 * conversion CTAs (Roku 858946 + suzerain.online → /trial).
 *
 * Props:
 *   secondsWatched  : number      · current playback offset (seconds)
 *   onFire?         : () => void  · optional callback when the overlay activates
 *
 * Usage:
 *   <BlackoutOverlay secondsWatched={playerRef.current.currentTime} />
 */
export default function BlackoutOverlay({ secondsWatched = 0, onFire }) {
  const [tier, setTier] = useState(null);
  const [card, setCard] = useState(null);

  useEffect(() => {
    let alive = true;
    Promise.all([api.get("/player/tier"), api.get("/funnel/blackout-card")])
      .then(([t, c]) => {
        if (!alive) return;
        setTier(t.data);
        setCard(c.data);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const cutoff = tier?.cutoff_seconds ?? null;
  const isBait = tier?.tier === "bait";
  const fired = isBait && cutoff && secondsWatched >= cutoff;

  useEffect(() => {
    if (fired && typeof onFire === "function") onFire();
  }, [fired, onFire]);

  if (!fired || !card) return null;

  return (
    <div
      className="fixed inset-0 z-[10000] bg-black flex items-center justify-center p-6"
      data-testid="blackout-overlay"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(245,197,24,0.08),transparent_60%)]" />
      <div className="relative max-w-3xl w-full text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-red-500/40 bg-red-500/10 mb-8">
          <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
          <span className="text-[10px] font-mono uppercase tracking-[0.35em] text-red-400">
            Bait Tier · Cutoff Reached
          </span>
        </div>
        <h1
          className="font-display font-black text-4xl sm:text-6xl tracking-tighter text-white leading-[0.9]"
          data-testid="blackout-headline"
        >
          {card.headline}
        </h1>
        <div className="mt-6 mx-auto w-32 h-px bg-gradient-to-r from-transparent via-[#F5C518] to-transparent" />
        <p className="mt-6 text-base sm:text-lg text-zinc-300 max-w-xl mx-auto">{card.rule}</p>
        <div className="mt-10 grid sm:grid-cols-2 gap-4 max-w-xl mx-auto">
          {(card.ctas || []).map((cta, i) => {
            const isRoku = cta.label.toLowerCase().includes("roku");
            const Icon = isRoku ? Tv : Zap;
            return (
              <a
                key={i}
                href={cta.url}
                target={isRoku ? "_blank" : "_self"}
                rel="noreferrer"
                className={`group flex items-center justify-between gap-3 px-5 py-4 rounded-xl border transition-all ${
                  isRoku
                    ? "border-[#662D91]/50 bg-[#662D91]/10 hover:border-[#662D91] hover:bg-[#662D91]/20"
                    : "border-emerald-500/50 bg-emerald-500/10 hover:border-emerald-400 hover:bg-emerald-500/20"
                }`}
                data-testid={`blackout-cta-${isRoku ? "roku" : "trial"}`}
              >
                <span className="flex items-center gap-3">
                  <Icon size={18} className={isRoku ? "text-[#A56DCC]" : "text-emerald-400"} />
                  <span className="font-display font-bold text-base text-white">{cta.label}</span>
                </span>
                <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-400 group-hover:text-white">
                  Continue ▸
                </span>
              </a>
            );
          })}
        </div>
        <div className="mt-8 inline-flex items-center gap-2 px-3 py-1 rounded-full border border-white/10 text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500">
          <Lock size={10} />
          {card.footer}
        </div>
        <div className="mt-8 text-[10px] font-mono uppercase tracking-widest text-zinc-600">
          Or sign in to unlock the Sovereign Signal ·{" "}
          <Link to="/login" className="text-[#F5C518] hover:underline">
            /login
          </Link>
        </div>
      </div>
    </div>
  );
}
