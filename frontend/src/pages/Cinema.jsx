import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Play, X, Film, Clapperboard, ArrowLeft } from "lucide-react";
import { api } from "@/lib/api";
import CommercialBreak from "@/components/CommercialBreak";

/**
 * Sovereign Cinema · public-domain VOD library
 *
 * Pulls /api/content/cinema (parsed from sovereign_cinema.m3u8) and surfaces
 * the catalog as genre-tabbed tiles. Click a tile → 3 sovereign commercials
 * play as a pre-roll (with rotating QR scan targets) → then the master
 * streams inline from archive.org. No transcoding, no DRM, just the
 * sovereign cut.
 */
export default function Cinema() {
  const [data, setData] = useState({ groups: [], total: 0, fetched_at: null });
  const [active, setActive] = useState("NOIR");
  const [pending, setPending] = useState(null); // item the user just clicked
  const [now, setNow] = useState(null);         // currently-playing item
  const [adBreakOn, setAdBreakOn] = useState(false);
  const [adSeed, setAdSeed] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get("/content/cinema")
      .then((r) => {
        setData(r.data);
        const first = r.data?.groups?.[0]?.name;
        if (first) setActive(first);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const tabs = useMemo(() => data.groups || [], [data]);
  const current = tabs.find((g) => g.name === active);

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white">
      {/* ─────────── header bar ─────────── */}
      <div className="sticky top-0 z-30 backdrop-blur-xl bg-black/70 border-b border-white/10">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8 h-14 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-zinc-400 hover:text-white"
            data-testid="cinema-back"
          >
            <ArrowLeft size={14} />
            Hustler Haberdashery
          </Link>
          <div className="inline-flex items-center gap-2">
            <Clapperboard size={16} className="text-[#F5C518]" />
            <span className="font-display font-black uppercase tracking-[0.22em] text-[13px]">
              Sovereign Cinema
            </span>
          </div>
          <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-zinc-500" data-testid="cinema-total">
            {data.total} TITLES · PUBLIC DOMAIN
          </div>
        </div>
      </div>

      {/* ─────────── hero ─────────── */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-8 pt-10 pb-6" data-testid="cinema-hero">
        <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">
          02 · Originals Vault
        </span>
        <h1 className="font-display font-black text-4xl sm:text-6xl tracking-tighter mt-3">
          Sovereign <span className="text-[#F5C518]">Cinema</span>
        </h1>
        <p className="mt-3 max-w-2xl text-zinc-400 text-base">
          A Suzerain-curated library. {data.total} films across {tabs.length} genres — every title in the public
          domain, every master served directly. No ads. No subscriptions. No middlemen.
        </p>
      </section>

      {/* ─────────── genre tabs ─────────── */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-8" data-testid="cinema-tabs">
        <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
          {tabs.map((g) => (
            <button
              key={g.name}
              onClick={() => setActive(g.name)}
              className={`px-4 h-9 rounded-full font-mono text-[11px] font-bold uppercase tracking-[0.22em] border transition-colors ${
                active === g.name
                  ? "bg-[#F5C518] text-black border-[#F5C518]"
                  : "bg-white/5 text-zinc-400 border-white/10 hover:border-[#F5C518]/40 hover:text-white"
              }`}
              data-testid={`cinema-tab-${g.name.toLowerCase()}`}
            >
              {g.name} · {g.count}
            </button>
          ))}
        </div>
      </section>

      {/* ─────────── tile grid ─────────── */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-8" data-testid="cinema-grid">
        {loading && <div className="text-zinc-500 text-sm font-mono">Loading sovereign library…</div>}
        {!loading && !current && (
          <div className="text-zinc-500 text-sm font-mono">No titles for this genre.</div>
        )}
        {current && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {current.items.map((it) => (
              <CinemaTile key={it.id} item={it} onPlay={() => {
                setPending(it);
                setAdSeed((s) => (s + 1) % 100);
                setAdBreakOn(true);
              }} />
            ))}
          </div>
        )}
      </section>

      {/* ─────────── inline player overlay ─────────── */}
      {now && <CinemaPlayer item={now} onClose={() => setNow(null)} />}
      <CommercialBreak
        open={adBreakOn}
        count={3}
        seed={adSeed}
        onComplete={() => {
          setAdBreakOn(false);
          if (pending) {
            setNow(pending);
            setPending(null);
          }
        }}
      />
    </div>
  );
}

function CinemaTile({ item, onPlay }) {
  const [posterFailed, setPosterFailed] = useState(false);
  return (
    <button
      onClick={onPlay}
      className="group relative overflow-hidden rounded-md border border-white/10 bg-zinc-900/40 hover:border-[#F5C518]/60 transition-all text-left"
      data-testid={`cinema-tile-${item.id}`}
    >
      <div className="relative aspect-[2/3] bg-black">
        {item.logo && !posterFailed ? (
          <img
            src={item.logo}
            alt={item.title}
            onError={() => setPosterFailed(true)}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover opacity-80 group-hover:opacity-100 group-hover:scale-[1.03] transition-all duration-500"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-zinc-900 to-black">
            <Film size={42} className="text-zinc-700" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
        <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/80 text-[8px] font-mono uppercase tracking-[0.25em] text-[#F5C518] border border-[#F5C518]/40">
          {item.group}
        </div>
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#F5C518] text-black shadow-2xl">
            <Play size={26} fill="currentColor" />
          </span>
        </div>
        <div className="absolute bottom-2 left-2 right-2 text-[11px] font-display font-bold leading-tight line-clamp-2">
          {item.title}
        </div>
      </div>
    </button>
  );
}

function CinemaPlayer({ item, onClose }) {
  useEffect(() => {
    const onEsc = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/90 backdrop-blur-md p-4"
      data-testid="cinema-player"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl rounded-lg overflow-hidden border border-[#F5C518]/30 bg-black"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-white/10 bg-black/80">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#F5C518]">
              {item.group}
            </div>
            <div className="font-display font-bold text-base mt-0.5 line-clamp-1">{item.title}</div>
          </div>
          <button
            onClick={onClose}
            className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/5 hover:bg-white/15 text-white"
            data-testid="cinema-player-close"
          >
            <X size={18} />
          </button>
        </div>
        <video
          key={item.id}
          src={item.url}
          controls
          autoPlay
          playsInline
          className="block w-full aspect-video bg-black"
          data-testid="cinema-player-video"
        />
      </div>
    </div>
  );
}
