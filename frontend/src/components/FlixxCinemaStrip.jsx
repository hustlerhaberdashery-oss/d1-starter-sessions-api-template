import React, { useEffect, useMemo, useState } from "react";
import { Play, Film, X } from "lucide-react";
import { api } from "@/lib/api";

/**
 * <FlixxCinemaStrip /> — 137 public-domain films from the FLIXX m3u.
 *
 * Source: /api/surfaces/cinema. Films play INLINE (archive.org allows
 * cross-origin embedding) which is the key differentiator from the
 * Free Channel Guide (which opens externally because providers block
 * iframes). Watch-to-Earn ticker stays on this surface.
 */

const GENRES = [
  { id: "all",     label: "All",     color: "#F5C518" },
  { id: "noir",    label: "Noir",    color: "#EF4444" },
  { id: "horror",  label: "Horror",  color: "#A855F7" },
  { id: "western", label: "Western", color: "#F59E0B" },
  { id: "war",     label: "War",     color: "#22C55E" },
  { id: "cartoon", label: "Cartoon", color: "#EC4899" },
  { id: "classic", label: "Classic", color: "#22D3EE" },
];

function cleanTitle(raw) {
  // Strip trailing dash-URL segments + bracketed metadata
  return raw
    .replace(/-\s*https?:\/\/\S+$/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export default function FlixxCinemaStrip() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [genre, setGenre] = useState("all");
  const [active, setActive] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get("/surfaces/cinema?limit=60")
      .then((r) => {
        setItems(r.data.items || []);
        setTotal(r.data.total || 0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (genre === "all") return items;
    return items.filter((x) => x.genre === genre);
  }, [items, genre]);

  return (
    <section
      className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-12"
      data-testid="flixx-cinema-strip"
    >
      <div className="flex items-end justify-between flex-wrap gap-3 mb-5">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] mb-2 inline-flex items-center gap-2">
            <Film size={12} />
            FLIXX Public-Domain Cinema · {total} Films
          </div>
          <h2 className="font-display font-black text-4xl sm:text-5xl tracking-tighter leading-[0.95] text-white">
            Plays here.{" "}
            <span className="text-[#22C55E]">Earns here.</span>
          </h2>
          <p className="mt-3 text-zinc-400 text-sm max-w-2xl">
            Noir, horror, westerns, cartoons — every film sourced from
            archive.org's public-domain catalog. Click play. Stays inside the
            empire. SZNX ticks while you watch.
          </p>
        </div>
        <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
          {filtered.length} showing
        </div>
      </div>

      {/* Genre tabs */}
      <div className="flex flex-wrap gap-1.5 mb-5" data-testid="flixx-genres">
        {GENRES.map((g) => (
          <button
            key={g.id}
            onClick={() => setGenre(g.id)}
            className={`h-9 px-3 rounded-full text-[10px] font-mono uppercase tracking-widest font-bold border transition-colors ${
              genre === g.id ? "text-black border-transparent" : "border-zinc-700 text-zinc-300 hover:border-zinc-400"
            }`}
            style={genre === g.id ? { backgroundColor: g.color } : {}}
            data-testid={`flixx-genre-${g.id}`}
          >
            {g.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-10 text-xs font-mono uppercase tracking-widest text-zinc-600">
          ▸ Loading FLIXX Archive…
        </div>
      ) : (
        <div
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3"
          data-testid="flixx-grid"
        >
          {filtered.slice(0, 24).map((f) => (
            <button
              key={f.id}
              onClick={() => setActive(f)}
              className="group text-left rounded-xl border border-zinc-800 bg-zinc-950 overflow-hidden hover:-translate-y-0.5 hover:border-[#F5C518]/60 transition-all"
              data-testid={`flixx-card-${f.id}`}
            >
              <div className="aspect-[3/4] bg-gradient-to-br from-zinc-900 to-black relative overflow-hidden">
                <div
                  className="absolute inset-0 opacity-30"
                  style={{
                    background: `radial-gradient(circle at 50% 30%, ${
                      GENRES.find((g) => g.id === f.genre)?.color || "#F5C518"
                    }, transparent 70%)`,
                  }}
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-black/70 border border-white/30 flex items-center justify-center group-hover:bg-[#F5C518] group-hover:border-transparent transition-colors">
                    <Play size={18} className="text-white group-hover:text-black ml-0.5" fill="currentColor" />
                  </div>
                </div>
                <div className="absolute top-2 left-2 text-[8px] font-mono uppercase tracking-widest px-1.5 py-0.5 rounded bg-black/70 text-zinc-300">
                  {f.genre}
                </div>
              </div>
              <div className="p-2.5">
                <div className="font-display font-bold text-[12px] text-white leading-tight line-clamp-2 min-h-[2.2em]">
                  {cleanTitle(f.title)}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      <div className="mt-5 text-[10px] font-mono uppercase tracking-widest text-zinc-600">
        ▸ All films sourced from archive.org public-domain catalog
      </div>

      {/* Player modal */}
      {active && (
        <div
          className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex items-center justify-center p-4"
          onClick={() => setActive(null)}
          data-testid="flixx-player-modal"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl rounded-xl overflow-hidden bg-black border border-zinc-800"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
              <div className="min-w-0">
                <div className="text-[9px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">
                  ▸ Now Playing · {active.genre}
                </div>
                <div className="font-display font-black text-base text-white truncate">
                  {cleanTitle(active.title)}
                </div>
              </div>
              <button
                onClick={() => setActive(null)}
                className="w-9 h-9 rounded-full border border-zinc-700 hover:border-[#F5C518] hover:text-[#F5C518] text-zinc-400 inline-flex items-center justify-center"
                data-testid="flixx-player-close"
              >
                <X size={16} />
              </button>
            </div>
            <video
              src={active.url}
              controls
              autoPlay
              className="w-full max-h-[75vh] bg-black"
              data-testid="flixx-player-video"
            />
            <div className="px-4 py-3 text-[10px] font-mono uppercase tracking-widest text-zinc-600 border-t border-zinc-800 flex justify-between">
              <span>archive.org · public domain</span>
              <span className="text-[#22C55E]">● Watch-to-Earn active</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
