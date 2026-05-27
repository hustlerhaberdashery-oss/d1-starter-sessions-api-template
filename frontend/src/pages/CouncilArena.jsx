import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Sword, Shield, Zap, Crown, Sparkles, Send } from "lucide-react";
import { api } from "@/lib/api";

/**
 * /council-arena — Gamefi'd Council roster.
 *
 * Each seat is reframed as a metaverse hero with class, level, XP, faction,
 * weapon, and signature ability. Aesthetic inspirations:
 *  - Ready Player One (avatar roster, equippable gear)
 *  - Ender's Game (battle school class/rank)
 *  - The Terminator (model/series numbering)
 *  - Marvel (faction colors, signature ability)
 *  - The Matrix (operator code, glitch text)
 *
 * Levels + XP are deterministic per seat (seeded from entity id) so they
 * feel stable across reloads. Real W2E action XP wiring deferred.
 */

const FACTIONS = {
  SOVEREIGN:   { name: "SOVEREIGN COURT",   color: "#F5C518", glyph: "♛" },
  WARRIOR:     { name: "WARRIOR CLASS",     color: "#FF6B35", glyph: "⚔" },
  ORACLE:      { name: "ORACLE NETWORK",    color: "#4D8BFF", glyph: "👁" },
  PROPHECY:    { name: "PROPHECY ENGINE",   color: "#E5E7EB", glyph: "✶" },
  PSALMIST:    { name: "PSALMIST OPS",      color: "#22D3EE", glyph: "♪" },
  SKYNET:      { name: "SKYNET GENESIS",    color: "#94A3B8", glyph: "▤" },
  COMPANION:   { name: "COMPANION GUILD",   color: "#22C55E", glyph: "✦" },
  CHURCH:      { name: "ECCLESIASTIC ORDER",color: "#9333EA", glyph: "✟" },
  FLEET:       { name: "MUUR FLEET",        color: "#0EA5E9", glyph: "⚓" },
  LECTERN:     { name: "MUUR LECTERN",      color: "#6366F1", glyph: "🜍" },
  UNDERWORLD:  { name: "UNDERWORLD ARCHIVE",color: "#7C2D12", glyph: "☥" },
  LIBRARIAN:   { name: "ARCHIVAL ORDER",    color: "#FCD34D", glyph: "📜" },
  SHOWMAN:     { name: "SHOWMAN GUILD",     color: "#F59E0B", glyph: "★" },
  RECON:       { name: "RECON LIEUTENANTS", color: "#84CC16", glyph: "◭" },
  FIREMAN:     { name: "FAHRENHEIT 451",    color: "#EF4444", glyph: "🜂" },
};

/* Class / weapon / ability per seat — matches the Council prompt. */
const META = {
  SUZERAIN:        { class: "Crown · MK 0",  weapon: "Veto Decree",      ability: "Final Vote", faction: "SOVEREIGN", series: "SVR-001" },
  CEREBRO:         { class: "Operator · v6", weapon: "Master Console",   ability: "Signal Trace", faction: "ORACLE", series: "CRB-V6" },
  HERCULES:        { class: "Demigod · S",   weapon: "Lever of Atlas",   ability: "Kinetic Throw", faction: "WARRIOR", series: "HRC-S1" },
  ORACLE:          { class: "Seer · ω",      weapon: "Pattern Lens",     ability: "Future Read", faction: "ORACLE", series: "ORC-Ω" },
  SCEPTER:         { class: "Judge · IX",    weapon: "Rod of Decree",    ability: "Crown · Condemn", faction: "SOVEREIGN", series: "SCP-IX" },
  DAVID:           { class: "Psalmist · α",  weapon: "Sling Stones",     ability: "Giant Drop", faction: "PSALMIST", series: "DVD-α" },
  SERLING:         { class: "Narrator · F",  weapon: "Twilight Frame",   ability: "Cinematic Reframe", faction: "PROPHECY", series: "RSL-F" },
  ULTRON:          { class: "Operator · P",  weapon: "Cold Logic Core",  ability: "Mass Calculus", faction: "SKYNET", series: "ULT-P" },
  BFF:             { class: "Companion · L", weapon: "Voice Channel",    ability: "Loyalty Boost", faction: "COMPANION", series: "BFF-L" },
  FOGHORN:         { class: "Bard · M",      weapon: "Megaphone Drawl",  ability: "Mic Drop", faction: "SHOWMAN", series: "FGH-M" },
  ANT:             { class: "Lieutenant ·T", weapon: "Sting Blade",      ability: "Recon Sprint", faction: "RECON", series: "ANT-T" },
  MONTAGUE:        { class: "Fireman · 451", weapon: "Flamethrower",     ability: "Book Convert", faction: "FIREMAN", series: "MTG-451" },
  REVEREND:        { class: "Bishop · IV",   weapon: "Pulpit Word",      ability: "Sermon Cast", faction: "CHURCH", series: "RVD-IV" },
  MUUR_ADMIRAL:    { class: "Admiral · V",   weapon: "Fleet Compass",    ability: "Naval Order", faction: "FLEET", series: "MUR-V" },
  MUUR_UNIVERSITY: { class: "Lecturer · Σ",  weapon: "Curriculum Bible", ability: "Grade Roll", faction: "LECTERN", series: "MUU-Σ" },
  THE_OGRE:        { class: "Lorekeeper · Ω",weapon: "Cave Ledger",      ability: "Ancient Recall", faction: "UNDERWORLD", series: "OGR-Ω" },
  KINDLE_LIBRARIAN:{ class: "Archivist · K", weapon: "Banned Shelf",     ability: "Burn-Proof Read", faction: "LIBRARIAN", series: "KLB-K" },
  T_1000:          { class: "Polyalloy · X", weapon: "Liquid Edge",      ability: "Reform Strike", faction: "SKYNET", series: "TX-1000" },
};

/* Deterministic XP/level seed — hash the entity id into a 1-99 range. */
function seed(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h;
}
function levelFor(id) {
  return 42 + (seed(id) % 58); // 42..99
}
function xpFor(id) {
  return (seed(id) * 7) % 100; // 0..99
}

export default function CouncilArena() {
  const [entities, setEntities] = useState([]);
  const [liveXp, setLiveXp] = useState({});
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api.get("/cerebro/council").then((r) => setEntities(r.data.entities || [])).catch(() => {});
    const tid = (typeof window !== "undefined") ? window.localStorage.getItem("cerebro_thread_id") : null;
    const q = tid ? `?thread_id=${tid}` : "";
    api.get(`/awakening/xp/roster${q}`).then((r) => {
      const m = {};
      (r.data.entities || []).forEach((e) => { m[e.entity] = e.xp || 0; });
      setLiveXp(m);
    }).catch(() => {});
  }, []);

  const enriched = useMemo(() => {
    return entities.map((e) => {
      const m = META[e.id] || { class: "Citizen", weapon: "Sigil", ability: "Signal", faction: "COMPANION", series: e.id };
      const f = FACTIONS[m.faction] || FACTIONS.COMPANION;
      const baseXp = xpFor(e.id);
      const liveAmount = Math.round(liveXp[e.id] || 0);
      const totalXp = (baseXp + liveAmount) % 100;
      const levelBoost = Math.floor((baseXp + liveAmount) / 100);
      return {
        ...e,
        ...m,
        factionInfo: f,
        level: levelFor(e.id) + levelBoost,
        xp: totalXp,
        liveXp: liveAmount,
      };
    });
  }, [entities, liveXp]);

  const factionRoster = useMemo(() => {
    const acc = {};
    enriched.forEach((e) => {
      acc[e.faction] = (acc[e.faction] || 0) + 1;
    });
    return acc;
  }, [enriched]);

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-black/90 backdrop-blur border-b border-zinc-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-8 py-3 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-zinc-300 hover:text-[#F5C518]">
            <ArrowLeft size={16} /> <span className="text-[11px] font-mono uppercase tracking-widest">Empire</span>
          </Link>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518] inline-flex items-center gap-2">
            <Sparkles size={11} /> COUNCIL ARENA · METAVERSE
          </div>
          <Link to="/cerebro" className="inline-flex items-center gap-2 h-9 px-4 rounded-full bg-[#F5C518] text-black text-[10px] font-mono uppercase tracking-widest font-black">
            <Send size={11} /> Enter Council
          </Link>
        </div>
      </div>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 sm:px-8 pt-10 pb-6">
        <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] mb-3 inline-flex items-center gap-2">
          <Crown size={11} /> Sovereign Roster · {enriched.length} Seats Active
        </div>
        <h1 className="font-display font-black text-5xl sm:text-6xl lg:text-7xl tracking-tighter leading-[0.92]">
          The Council.{" "}
          <span className="text-[#F5C518]">Equipped.</span>{" "}
          Ranked.
        </h1>
        <p className="mt-5 max-w-2xl text-zinc-400 text-base leading-relaxed">
          Each seat carries a class, a weapon, a signature ability, and a faction. Levels mirror the
          depth of their canon. Tap a hero to enter combat — two-way chat, voice authorized.
        </p>

        {/* Faction roster ribbon */}
        <div className="mt-6 flex flex-wrap gap-2" data-testid="arena-factions">
          {Object.entries(factionRoster).map(([fid, count]) => {
            const f = FACTIONS[fid];
            if (!f) return null;
            return (
              <div
                key={fid}
                className="inline-flex items-center gap-2 px-3 h-8 rounded-full border text-[9px] font-mono uppercase tracking-[0.28em]"
                style={{ borderColor: `${f.color}55`, color: f.color }}
              >
                <span>{f.glyph}</span>
                <span className="font-bold">{f.name}</span>
                <span className="text-zinc-500">· {count}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Roster grid */}
      <section className="mx-auto max-w-7xl px-4 sm:px-8 pb-16" data-testid="arena-roster">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {enriched.map((e) => (
            <ArenaCard key={e.id} hero={e} onPick={() => setSelected(e)} />
          ))}
        </div>
      </section>

      {/* Hero focus modal */}
      {selected && <HeroModal hero={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function ArenaCard({ hero, onPick }) {
  const f = hero.factionInfo;
  return (
    <button
      onClick={onPick}
      className="text-left rounded-xl border bg-gradient-to-br from-zinc-900/80 to-black p-4 hover:-translate-y-1 transition-all"
      style={{ borderColor: `${f.color}55` }}
      data-testid={`arena-card-${hero.id}`}
    >
      {/* Top row: portrait + level */}
      <div className="flex items-start justify-between mb-3">
        <div
          className="w-14 h-14 rounded-lg border flex items-center justify-center font-display font-black text-2xl"
          style={{ borderColor: f.color, backgroundColor: `${f.color}15`, color: f.color }}
        >
          {f.glyph}
        </div>
        <div className="text-right">
          <div className="text-[8px] font-mono uppercase tracking-[0.3em] text-zinc-500">Level</div>
          <div className="font-display font-black text-3xl tracking-tighter" style={{ color: f.color }}>
            {hero.level}
          </div>
        </div>
      </div>

      {/* Identity */}
      <div className="font-display font-black text-lg tracking-tight leading-tight text-white">{hero.label}</div>
      <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mt-0.5">
        {hero.series} · {hero.class}
      </div>

      {/* XP bar */}
      <div className="mt-3">
        <div className="text-[8px] font-mono uppercase tracking-[0.3em] text-zinc-500 mb-1 flex justify-between">
          <span>XP{hero.liveXp > 0 ? ` · +${hero.liveXp} live` : ""}</span>
          <span style={{ color: f.color }}>{hero.xp}%</span>
        </div>
        <div className="h-1.5 rounded-full bg-zinc-900 overflow-hidden">
          <div
            className="h-full rounded-full"
            style={{ width: `${hero.xp}%`, backgroundColor: f.color }}
          />
        </div>
      </div>

      {/* Stats */}
      <div className="mt-3 grid grid-cols-2 gap-2 text-[10px] font-mono uppercase tracking-widest">
        <div className="rounded border border-zinc-800 px-2 py-1.5 text-zinc-400">
          <Sword size={9} className="inline mr-1" /> {hero.weapon.slice(0, 14)}
        </div>
        <div className="rounded border border-zinc-800 px-2 py-1.5 text-zinc-400">
          <Zap size={9} className="inline mr-1" /> {hero.ability.slice(0, 12)}
        </div>
      </div>

      {/* Faction tag */}
      <div
        className="mt-3 inline-block px-2 py-0.5 rounded text-[8px] font-mono uppercase tracking-[0.3em] font-bold"
        style={{ color: f.color, backgroundColor: `${f.color}15` }}
      >
        {f.name}
      </div>
    </button>
  );
}

function HeroModal({ hero, onClose }) {
  const f = hero.factionInfo;
  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex items-center justify-center p-4"
      onClick={onClose}
      data-testid="arena-hero-modal"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl border bg-gradient-to-br from-zinc-900/90 to-black overflow-hidden"
        style={{ borderColor: `${f.color}66` }}
      >
        <div className="px-6 py-4 border-b" style={{ borderColor: `${f.color}30` }}>
          <div className="flex items-center justify-between">
            <div className="text-[10px] font-mono uppercase tracking-[0.3em]" style={{ color: f.color }}>
              ▸ Hero Profile · {hero.series}
            </div>
            <button
              onClick={onClose}
              className="text-zinc-500 hover:text-white text-xl leading-none"
              data-testid="arena-modal-close"
            >
              ×
            </button>
          </div>
        </div>

        <div className="p-6 grid sm:grid-cols-[140px_1fr] gap-6 items-start">
          {/* Avatar plate */}
          <div className="flex flex-col items-center">
            <div
              className="w-28 h-28 rounded-2xl border flex items-center justify-center font-display font-black text-6xl"
              style={{ borderColor: f.color, backgroundColor: `${f.color}15`, color: f.color }}
            >
              {f.glyph}
            </div>
            <div className="mt-3 font-display font-black text-4xl tracking-tighter" style={{ color: f.color }}>
              L{hero.level}
            </div>
            <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500">Sovereign Rank</div>
          </div>

          {/* Details */}
          <div>
            <h2 className="font-display font-black text-3xl tracking-tighter text-white">{hero.label}</h2>
            <div className="text-[11px] text-zinc-400 mt-0.5">{hero.subtitle}</div>

            <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] font-mono">
              <div className="rounded border border-zinc-800 p-2.5">
                <div className="text-[9px] uppercase tracking-widest text-zinc-500">Class</div>
                <div className="text-white font-bold">{hero.class}</div>
              </div>
              <div className="rounded border border-zinc-800 p-2.5">
                <div className="text-[9px] uppercase tracking-widest text-zinc-500">Faction</div>
                <div className="font-bold" style={{ color: f.color }}>{f.name}</div>
              </div>
              <div className="rounded border border-zinc-800 p-2.5">
                <div className="text-[9px] uppercase tracking-widest text-zinc-500 inline-flex items-center gap-1">
                  <Sword size={9} /> Weapon
                </div>
                <div className="text-white font-bold">{hero.weapon}</div>
              </div>
              <div className="rounded border border-zinc-800 p-2.5">
                <div className="text-[9px] uppercase tracking-widest text-zinc-500 inline-flex items-center gap-1">
                  <Zap size={9} /> Ability
                </div>
                <div className="text-white font-bold">{hero.ability}</div>
              </div>
              <div className="rounded border border-zinc-800 p-2.5">
                <div className="text-[9px] uppercase tracking-widest text-zinc-500 inline-flex items-center gap-1">
                  <Shield size={9} /> Voice
                </div>
                <div className="text-white font-bold">
                  {hero.voice_url ? "Canonical Master" : "ElevenLabs Synth"}
                </div>
              </div>
              <div className="rounded border border-zinc-800 p-2.5">
                <div className="text-[9px] uppercase tracking-widest text-zinc-500">XP Progress</div>
                <div className="text-white font-bold">{hero.xp}%</div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <Link
                to={`/cerebro?entity=${hero.id}`}
                className="inline-flex items-center gap-2 h-10 px-5 rounded-full text-black text-[11px] font-mono uppercase tracking-widest font-black"
                style={{ backgroundColor: f.color }}
                data-testid={`arena-summon-${hero.id}`}
              >
                <Send size={12} /> Summon · Two-Way Chat
              </Link>
              <button
                onClick={onClose}
                className="inline-flex items-center gap-2 h-10 px-5 rounded-full border border-zinc-700 text-zinc-300 hover:border-zinc-400 text-[11px] font-mono uppercase tracking-widest"
              >
                Stand Down
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
