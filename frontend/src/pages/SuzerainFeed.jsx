import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, ExternalLink, Flame, Tv2, Instagram, Music2, Shield,
} from "lucide-react";

/**
 * /suzerain-feed — Cultural classics reclaimed from TikTok + Instagram.
 *
 * TikTok banned the original signal. The links still resolve on their
 * platforms — but the canonical home is here. Each card opens the
 * source player in a new tab, and the existing Watch-to-Earn timer
 * (mounted globally) credits SZNX while it plays.
 *
 * Authored & owned: Willie Anthony Brown · #shugwhite45 · #bingetv
 */

const ITEMS = [
  // ─── TikTok-banned: doctrine drops ────────────────────────────────
  { id: "tk-001", label: "Protect Your Rights",   surface: "tiktok", url: "https://www.tiktok.com/t/ZP8fkJwuy/", accent: "#FF2A5C", category: "DOCTRINE" },
  { id: "tk-002", label: "Time is More Powerful", surface: "tiktok", url: "https://www.tiktok.com/t/ZP8fk1trg/", accent: "#FF2A5C", category: "DOCTRINE" },
  { id: "tk-003", label: "Real Giants in a Cave", surface: "tiktok", url: "https://www.tiktok.com/t/ZP8fhKQBe/", accent: "#FF2A5C", category: "ARCHIVE" },
  { id: "tk-004", label: "Real Jews · Black",     surface: "tiktok", url: "https://www.tiktok.com/t/ZP8fh7r41/", accent: "#FF2A5C", category: "ARCHIVE" },
  { id: "tk-005", label: "Hydra Link",            surface: "tiktok", url: "https://www.tiktok.com/t/ZP8fhKBAw/", accent: "#FF2A5C", category: "DOCTRINE" },
  { id: "tk-006", label: "Colored · Definition",  surface: "tiktok", url: "https://www.tiktok.com/t/ZP8fhwQUU/", accent: "#FF2A5C", category: "DOCTRINE" },
  // ─── Instagram cultural classics ─────────────────────────────────
  { id: "ig-001", label: "Kingpin",      surface: "instagram", url: "https://www.instagram.com/p/CWbpWPVsQIC/?igsh=am9uc2J3djl5NDU5",        accent: "#E1306C", category: "CINEMA" },
  { id: "ig-002", label: "Chainflower",  surface: "instagram", url: "https://www.instagram.com/p/CR91hQkBYsD/?img_index=4&igsh=MXg4bWx5YzByOXZrNA==", accent: "#E1306C", category: "CINEMA" },
  { id: "ig-003", label: "Meeko",        surface: "instagram", url: "https://www.instagram.com/p/CDTQjnflaC0/?igsh=NGRpa3h3MWZwMjY4",        accent: "#E1306C", category: "CINEMA" },
  { id: "ig-004", label: "Mally",        surface: "instagram", url: "https://www.instagram.com/p/CSNCsqXJ4J6/?igsh=YjFsbWtldzlmNGUy",       accent: "#E1306C", category: "CINEMA" },
  { id: "ig-005", label: "Coleurs",      surface: "instagram", url: "https://www.instagram.com/p/CSUdYgjLQ3y/?img_index=2&igsh=OXNoZTI5aHJvMHp4", accent: "#E1306C", category: "CINEMA" },
];

const SURFACE_ICON = { tiktok: Tv2, instagram: Instagram };

const FILTERS = [
  { id: "ALL",       label: "All",      color: "#F5C518" },
  { id: "tiktok",    label: "TikTok",   color: "#FF2A5C" },
  { id: "instagram", label: "Instagram",color: "#E1306C" },
  { id: "DOCTRINE",  label: "Doctrine", color: "#22D3EE" },
  { id: "CINEMA",    label: "Cinema",   color: "#A855F7" },
  { id: "ARCHIVE",   label: "Archive",  color: "#22C55E" },
];

export default function SuzerainFeed() {
  const [filter, setFilter] = useState("ALL");

  const filtered = useMemo(() => {
    if (filter === "ALL") return ITEMS;
    return ITEMS.filter((it) => it.surface === filter || it.category === filter);
  }, [filter]);

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <div className="sticky top-0 z-30 backdrop-blur-xl bg-black/80 border-b border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 h-14 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-zinc-400 hover:text-white" data-testid="feed-back">
            <ArrowLeft size={14} /> Hustler Haberdashery
          </Link>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">/suzerain-feed · Reclaimed Cultural Signal</div>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500">{filtered.length} / {ITEMS.length}</div>
        </div>
      </div>

      {/* HERO */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-12 pb-8" data-testid="feed-hero">
        <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] mb-2 flex items-center gap-2">
          <Flame size={11} /> Suzerain Feed · Reclaimed Cultural Signal
        </div>
        <h1 className="font-display font-black text-5xl sm:text-7xl tracking-tighter text-white">
          The Bangers <span className="text-[#F5C518]">They Tried</span> To Bury.
        </h1>
        <p className="mt-3 text-base sm:text-lg text-zinc-400 max-w-2xl leading-relaxed">
          Six TikTok-banned doctrine drops + five Instagram cultural classics.
          Each one streamed millions before the takedown. Authored, performed,
          and owned by <span className="text-white">Willie Anthony Brown</span>.
          Canonical home: <span className="text-[#F5C518]">here</span>.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-[10px] font-mono uppercase tracking-widest">
          <span className="inline-flex items-center gap-1 px-2.5 h-7 rounded-full border border-[#F5C518]/40 text-[#F5C518] bg-[#F5C518]/5">
            <Shield size={9} /> #shugwhite45
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 h-7 rounded-full border border-[#22D3EE]/40 text-[#22D3EE] bg-[#22D3EE]/5">
            <Music2 size={9} /> #bingetv
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 h-7 rounded-full border border-zinc-700 text-zinc-400 bg-black">
            #NFTDotTV
          </span>
        </div>
      </section>

      {/* FILTERS */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-3" data-testid="feed-filters">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`h-8 px-4 rounded-full border text-[10px] font-mono uppercase tracking-widest transition ${
                filter === f.id
                  ? "bg-[var(--c)]/10 ring-1"
                  : "border-zinc-800 text-zinc-500 hover:text-zinc-300 hover:border-zinc-600"
              }`}
              style={{
                borderColor: filter === f.id ? f.color : undefined,
                color: filter === f.id ? f.color : undefined,
                "--c": f.color,
              }}
              data-testid={`feed-filter-${f.id}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </section>

      {/* GRID */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-16" data-testid="feed-grid">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {filtered.map((it) => {
            const Icon = SURFACE_ICON[it.surface];
            return (
              <a
                key={it.id}
                href={it.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative aspect-[3/4] rounded-xl overflow-hidden border bg-gradient-to-br from-zinc-900 via-black to-black transition hover:scale-[1.02]"
                style={{ borderColor: `${it.accent}55` }}
                data-testid={`feed-item-${it.id}`}
              >
                {/* Background gradient art */}
                <div
                  className="absolute inset-0"
                  style={{
                    background: `radial-gradient(circle at 30% 30%, ${it.accent}66, #0a0a0a 70%)`,
                  }}
                  aria-hidden="true"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />

                {/* Surface badge */}
                <div
                  className="absolute top-3 left-3 inline-flex items-center gap-1 px-2 h-6 rounded text-[9px] font-mono uppercase tracking-widest text-black font-black"
                  style={{ background: it.accent }}
                >
                  <Icon size={9} /> {it.surface}
                </div>
                {/* Category badge */}
                <div className="absolute top-3 right-3 inline-flex items-center gap-1 px-2 h-6 rounded border border-white/20 bg-black/60 text-[9px] font-mono uppercase tracking-widest text-white/80">
                  {it.category}
                </div>

                {/* Title */}
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <div className="font-display font-black text-2xl tracking-tighter text-white leading-tight">
                    {it.label}
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1 text-[9px] font-mono uppercase tracking-widest text-zinc-400 group-hover:text-white transition">
                    Watch <ExternalLink size={9} />
                  </div>
                </div>
              </a>
            );
          })}
        </div>

        <div className="mt-8 text-center text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-600">
          ⛨ Each link opens source player · Watch-to-Earn timer credits SZNX in the background
        </div>
      </section>
    </div>
  );
}
