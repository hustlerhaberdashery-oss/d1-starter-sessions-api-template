import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import SovereignSeal from "@/components/SovereignSeal";
import SimulcastRibbon from "@/components/SimulcastRibbon";
import { api } from "@/lib/api";
import { Tv, Radio, Users, ChevronRight } from "lucide-react";

/**
 * /tv-guide · Public TV Guide / EPG grid for the IPTV FAST roster.
 * Pulls /api/content/iptv/epg (no auth) and renders current + upcoming
 * programs per channel. The "FLIXX Sovereign" row carries the Trinity
 * programming (Binge TV Awards, Chainflower, Poet Saav).
 */
export default function TvGuide() {
  const [grid, setGrid] = useState([]);
  const [activeCat, setActiveCat] = useState("All");

  useEffect(() => {
    api.get("/content/iptv/epg").then((r) => setGrid(r.data.grid || [])).catch(() => {});
  }, []);

  const cats = ["All", ...Array.from(new Set(grid.map((g) => g.category)))];
  const filtered = activeCat === "All" ? grid : grid.filter((g) => g.category === activeCat);

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <SimulcastRibbon />
      <Navbar />
      <section className="mx-auto max-w-[1440px] px-4 sm:px-10 py-16">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#F5C518]/40 bg-[#F5C518]/10 mb-5">
          <Tv size={12} className="text-[#F5C518]" />
          <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">
            Sovereign TV Guide · FAST Roster
          </span>
        </div>
        <h1 className="font-display font-black text-5xl md:text-6xl tracking-tighter text-white">
          Every channel. Every slot.
        </h1>
        <p className="mt-3 text-zinc-400 max-w-2xl text-sm">
          {grid.length} FAST channels · same well that feeds Pluto / Plex / Xumo / Tubi / Fire TV.
          FLIXX Sovereign carries the Trinity uncut at 4K · sourced from <Link to="/live" className="text-emerald-400 hover:underline">Restream simulcast</Link>.
        </p>

        {/* Category filter chips */}
        <div className="mt-8 flex flex-wrap gap-2" data-testid="tv-guide-filters">
          {cats.map((c) => (
            <button
              key={c}
              onClick={() => setActiveCat(c)}
              className={`px-3 py-1.5 rounded-full text-[10px] font-mono uppercase tracking-widest border transition-all ${
                activeCat === c
                  ? "bg-[#F5C518] text-black border-[#F5C518]"
                  : "border-white/15 text-zinc-400 hover:border-white/40 hover:text-white"
              }`}
              data-testid={`tv-guide-filter-${c}`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Channel grid */}
        <div className="mt-8 space-y-2" data-testid="tv-guide-grid">
          {filtered.map((ch) => (
            <ChannelRow key={ch.channel_id} ch={ch} />
          ))}
          {!filtered.length && (
            <div className="text-center py-12 text-zinc-500 text-sm">No channels in this category</div>
          )}
        </div>
      </section>
      <SovereignSeal />
    </div>
  );
}

function ChannelRow({ ch }) {
  const isSovereign = ch.channel_id === "ch-flixx";
  const current = ch.epg?.[0];
  const next = ch.epg?.[1];

  return (
    <Link
      to={`/module/IPTVPlayer?ch=${ch.channel_id}`}
      className={`flex items-stretch gap-3 rounded-xl border bg-zinc-900/30 hover:bg-zinc-900/60 transition-all overflow-hidden ${
        isSovereign ? "border-[#F5C518]/50 ring-1 ring-[#F5C518]/30" : "border-white/10"
      }`}
      data-testid={`tv-guide-row-${ch.channel_id}`}
    >
      {/* Channel meta */}
      <div className="w-44 sm:w-56 shrink-0 p-3 border-r border-white/5 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2">
            {isSovereign && (
              <Radio size={10} className="text-[#F5C518] animate-pulse" />
            )}
            <div className={`font-display font-bold text-sm truncate ${isSovereign ? "text-[#F5C518]" : "text-white"}`}>
              {ch.name}
            </div>
          </div>
          <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mt-0.5">
            {ch.category}
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-500">
          <Users size={10} />
          {(ch.viewers || 0).toLocaleString()}
        </div>
      </div>

      {/* Current + next program */}
      <div className="flex-1 min-w-0 grid grid-cols-2 gap-2 p-3">
        <div className="min-w-0">
          <div className="text-[9px] font-mono uppercase tracking-[0.25em] text-emerald-400 mb-1">Now</div>
          <div className="text-sm text-white truncate">{current?.title || "—"}</div>
          {current && (
            <div className="text-[10px] font-mono text-zinc-500 mt-0.5">
              {current.start} → {current.end}
            </div>
          )}
        </div>
        <div className="min-w-0 border-l border-white/5 pl-3">
          <div className="text-[9px] font-mono uppercase tracking-[0.25em] text-zinc-400 mb-1">Up Next</div>
          <div className="text-sm text-zinc-300 truncate">{next?.title || "—"}</div>
          {next && (
            <div className="text-[10px] font-mono text-zinc-500 mt-0.5">
              {next.start} → {next.end}
            </div>
          )}
        </div>
      </div>

      <div className="px-3 grid place-items-center text-zinc-500">
        <ChevronRight size={16} />
      </div>
    </Link>
  );
}
