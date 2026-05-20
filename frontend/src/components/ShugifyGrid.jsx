import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Play, Music, Headphones, Disc3 } from "lucide-react";
import { api } from "@/lib/api";

/**
 * ShugifyGrid — landing-page section that replaces the legacy CastGrid.
 *
 * Pulls the live Shugify catalog and shows a Spotify/Tidal-style track grid
 * with the Federation aesthetic. Each card pops the inline ShugifyPlayer
 * (via /module/ShugifyPlayer) so the listener never leaves the landing flow.
 */
export default function ShugifyGrid() {
  const [tracks, setTracks] = useState([]);
  const [count, setCount] = useState(0);

  useEffect(() => {
    api.get("/content/shugify").then((r) => {
      const list = r.data?.tracks || [];
      setTracks(list);
      setCount(list.length);
    }).catch(() => {});
  }, []);

  if (!tracks.length) return null;

  // Hash-tinted accent colors so each card feels distinct without manual config
  const accents = ["#F5C518", "#22C55E", "#29ABE2", "#E50914", "#A855F7", "#FB923C"];
  const accentFor = (id) => {
    let h = 0;
    for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return accents[h % accents.length];
  };

  return (
    <section
      id="shugify"
      className="mx-auto max-w-[1440px] px-4 sm:px-10 py-16 sm:py-20"
      data-testid="shugify-grid-section"
    >
      <div className="flex items-end justify-between flex-wrap gap-4 mb-8">
        <div>
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#F5C518] font-bold flex items-center gap-2">
            <Disc3 size={11} className="animate-[spin_8s_linear_infinite]" />
            Shugify · Sovereign Catalog
          </div>
          <h2 className="font-display font-black text-3xl sm:text-4xl lg:text-5xl tracking-tighter mt-2">
            The Catalog
          </h2>
          <p className="text-sm text-[#B3B3B3] mt-2 max-w-xl">
            {count} tracks streaming on Shugify — the Federation's own music bureau. No DSPs.
            No middlemen. Every play credits the artist and your SZNX ledger.
          </p>
        </div>
        <Link
          to="/module/ShugifyPlayer"
          className="inline-flex items-center gap-2 h-10 px-5 rounded-md bg-[#F5C518] hover:bg-[#E0AF00] text-black font-mono uppercase tracking-[0.2em] text-[11px] font-bold"
          data-testid="shugify-open-player"
        >
          <Headphones size={13} /> Open Player
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {tracks.slice(0, 24).map((t, i) => {
          const accent = accentFor(t.id || t.title);
          const initials = (t.artist || t.title || "?")
            .split(/\s+/)
            .map((w) => w[0])
            .filter(Boolean)
            .slice(0, 2)
            .join("")
            .toUpperCase();
          return (
            <Link
              key={t.id}
              to="/module/ShugifyPlayer"
              className="group relative rounded-lg overflow-hidden border border-white/10 bg-[#0f0f0f] hover-lift"
              style={{ animationDelay: `${i * 40}ms` }}
              data-testid={`shugify-card-${t.id}`}
            >
              <div className="relative aspect-square overflow-hidden">
                <div
                  className="absolute inset-0 transition-transform duration-700 group-hover:scale-110"
                  style={{
                    background: `radial-gradient(circle at 30% 25%, ${accent}55 0%, #0a0a0a 75%)`,
                  }}
                />
                {/* subtle vinyl grain */}
                <div
                  className="absolute inset-0 opacity-[0.07] mix-blend-overlay pointer-events-none"
                  style={{
                    backgroundImage:
                      "repeating-radial-gradient(circle, rgba(255,255,255,0.6) 0, rgba(255,255,255,0.6) 1px, transparent 2px, transparent 7px)",
                  }}
                />
                <div className="absolute inset-0 grid place-items-center">
                  <span
                    className="font-display font-black tracking-tighter leading-none select-none"
                    style={{
                      fontSize: "clamp(2.5rem, 7vw, 4.5rem)",
                      color: accent,
                      textShadow: `0 0 30px ${accent}66`,
                      letterSpacing: "-0.06em",
                    }}
                  >
                    {initials || <Music />}
                  </span>
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                <div
                  className="absolute left-0 top-0 bottom-0 w-1"
                  style={{ background: accent }}
                />
                <div className="absolute top-2 right-2 text-[9px] font-mono uppercase tracking-widest px-1.5 py-0.5 rounded bg-black/70 backdrop-blur text-white/70">
                  {t.duration || "—"}
                </div>
                <div className="absolute inset-0 grid place-items-center opacity-0 group-hover:opacity-100 transition">
                  <div
                    className="w-12 h-12 rounded-full grid place-items-center shadow-2xl"
                    style={{ background: accent }}
                  >
                    <Play size={18} className="text-black ml-0.5" fill="currentColor" />
                  </div>
                </div>
              </div>
              <div className="p-3 space-y-0.5">
                <div className="font-display font-bold text-sm leading-tight line-clamp-1 text-white">
                  {t.title}
                </div>
                <div className="text-[11px] text-white/55 font-mono truncate">
                  {t.artist}
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {count > 24 && (
        <div className="mt-6 text-center">
          <Link
            to="/module/ShugifyPlayer"
            className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.3em] text-white/55 hover:text-[#F5C518] transition"
            data-testid="shugify-browse-all"
          >
            Browse all {count} tracks →
          </Link>
        </div>
      )}
    </section>
  );
}
