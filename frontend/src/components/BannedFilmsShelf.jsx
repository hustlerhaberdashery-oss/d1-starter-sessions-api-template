import React, { useEffect, useState } from "react";
import { Film, ExternalLink, Eye, Play } from "lucide-react";

/**
 * <BannedFilmsShelf /> — anchor films the founder explicitly named.
 *
 *   Cryptopia · They Live · Fahrenheit 451 · 1984 · 2001: A Space Odyssey
 *
 * Source: /api/kindle/films
 * Each tile opens the chosen stream URL in a new tab (Archive / VHX).
 */
const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL ||
  (typeof window !== "undefined" ? window.location.origin : "");

export default function BannedFilmsShelf() {
  const [films, setFilms] = useState([]);

  useEffect(() => {
    fetch(`${BACKEND_URL}/api/kindle/films`)
      .then((r) => r.json())
      .then((d) => setFilms(d.films || []))
      .catch(() => {});
  }, []);

  if (!films.length) return null;

  return (
    <section
      className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-10"
      data-testid="banned-films-shelf"
    >
      <div className="flex items-baseline justify-between mb-5 border-b border-zinc-800 pb-3">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] font-bold mb-1 flex items-center gap-2">
            <Eye size={11} /> Banned Films · Anchor Catalog
          </div>
          <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tighter text-white leading-tight">
            What the Matrix has been <span className="text-[#F5C518]">showing you all along</span>.
          </h2>
        </div>
        <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 hidden sm:inline">
          {films.length} films
        </span>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {films.map((f) => (
          <a
            key={f.id}
            href={f.stream_url || f.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative aspect-[2/3] rounded-xl overflow-hidden border bg-gradient-to-br from-zinc-900 via-black to-black transition hover:scale-[1.02]"
            style={{ borderColor: `${f.accent}55` }}
            data-testid={`banned-film-${f.id}`}
          >
            <div
              className="absolute inset-0"
              style={{
                background: `radial-gradient(circle at 30% 25%, ${f.accent}66, #050505 70%)`,
              }}
              aria-hidden="true"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
            <Film size={40} className="absolute top-4 left-4 opacity-30" style={{ color: f.accent }} />
            <div className="absolute top-4 right-4 inline-flex items-center gap-1 h-6 px-2 rounded-full bg-black/70 backdrop-blur border border-white/10 text-[9px] font-mono uppercase tracking-widest text-white">
              {f.year}
            </div>
            <div className="absolute inset-x-0 bottom-0 p-4">
              <div className="font-display font-black text-lg sm:text-xl tracking-tighter text-white leading-tight line-clamp-2">
                {f.title}
              </div>
              <div className="text-[9px] font-mono uppercase tracking-widest text-zinc-400 mt-1">{f.director}</div>
              <p className="mt-2 text-[10px] text-zinc-400 leading-relaxed line-clamp-2">{f.ban_note}</p>
              <div className="mt-3 inline-flex items-center gap-1 text-[9px] font-mono uppercase tracking-widest" style={{ color: f.accent }}>
                <Play size={9} fill="currentColor" /> Watch <ExternalLink size={9} />
              </div>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
