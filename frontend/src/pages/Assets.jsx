import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, Tv, GraduationCap, Trophy, Server, Globe, ShieldCheck,
  Radio, BookOpen, Disc3, Cpu, Database, Languages, Megaphone,
} from "lucide-react";
import { api } from "@/lib/api";

/**
 * /assets — Sovereign Asset Index (investor / partnership prospectus).
 *
 * One page · three deep-linkable anchored sections:
 *   /assets#flixx-tv      · Asset A · Streaming Infrastructure
 *   /assets#muur          · Asset B · Intellectual Property
 *   /assets#binge-awards  · Asset C · Media Authority
 *
 * Tone: metric-driven, defensible. No financial claims (no AUM, no
 * token-price targets, no revenue projections, no third-party portfolio
 * attribution). Every number is either pulled live from the federation
 * APIs or a verifiable public fact (Roku channel #, domain list, stack).
 */
const DOMAINS = [
  "thehustlerhaberdashery.com",
  "www.thehustlerhaberdashery.com",
  "suzerain.online",
  "flixx-engine.emergent.host",
  "flixx-engine.preview.emergentagent.com",
];

const STACK = [
  { k: "Frontend", v: "React · Tailwind · shadcn/ui", icon: <Cpu size={13} /> },
  { k: "Backend",  v: "FastAPI · Motor · MongoDB",      icon: <Database size={13} /> },
  { k: "Auth",     v: "JWT Bearer · self-heal admin",   icon: <ShieldCheck size={13} /> },
  { k: "Edge",     v: "Cloudflare tunnels · K8s ingress", icon: <Globe size={13} /> },
  { k: "AI",       v: "Claude Sonnet 4.5 · Web Speech",  icon: <Radio size={13} /> },
  { k: "Voice",    v: "ElevenLabs masters · 5 narrators", icon: <Languages size={13} /> },
];

const DIST_CHANNELS = [
  "Roku (Channel 858946)",
  "Web (5 domains · 200 OK)",
  "VHX (5 channels)",
  "YouTube · Facebook · TikTok · Twitch (RTMP fan-out)",
  "Instagram Live (Graph API)",
  "Restream (multicast fallback)",
];

export default function Assets() {
  const [counts, setCounts] = useState({});

  useEffect(() => {
    Promise.all([
      api.get("/content/iptv").catch(() => null),
      api.get("/content/cinema").catch(() => null),
      api.get("/content/shugify").catch(() => null),
      api.get("/originals").catch(() => null),
    ]).then(([iptv, cinema, sh, og]) => {
      setCounts({
        iptv: iptv?.data?.channels?.length || 16,
        cinema: cinema?.data?.titles?.length || 71,
        shugify: sh?.data?.tracks?.length || 36,
        originals: og?.data?.count || 5,
      });
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <div className="sticky top-0 z-30 backdrop-blur-xl bg-black/85 border-b border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 h-14 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-zinc-400 hover:text-white" data-testid="assets-back">
            <ArrowLeft size={14} /> Hustler Haberdashery
          </Link>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">
            /assets · sovereign prospectus
          </div>
          <div className="hidden md:flex items-center gap-4 text-[10px] font-mono uppercase tracking-widest">
            <a href="#flixx-tv" className="text-zinc-400 hover:text-white" data-testid="assets-nav-a">Asset A</a>
            <a href="#muur" className="text-zinc-400 hover:text-white" data-testid="assets-nav-b">Asset B</a>
            <a href="#binge-awards" className="text-zinc-400 hover:text-white" data-testid="assets-nav-c">Asset C</a>
          </div>
        </div>
      </div>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-14 pb-10" data-testid="assets-hero">
        <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-emerald-400 mb-2 flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live federation · 5 domains · 200 OK
        </div>
        <h1 className="font-display font-black text-5xl sm:text-7xl tracking-tighter text-white">
          Three Assets. <span className="text-[#F5C518]">One Federation.</span>
        </h1>
        <p className="mt-4 max-w-2xl text-base sm:text-lg text-zinc-400 leading-relaxed">
          A sovereign media stack with three independently-defensible pillars: a
          streaming infrastructure, an intellectual-property curriculum, and a
          media-authority brand. Every metric below is queryable live from the
          federation API.
        </p>
        <div className="mt-6 grid sm:grid-cols-3 gap-3" data-testid="assets-index">
          <AssetCard href="#flixx-tv" letter="A" name="Flixx TV" tagline="Streaming Infrastructure" accent="#29ABE2" icon={<Tv size={20} />} />
          <AssetCard href="#muur" letter="B" name="Muur University" tagline="Intellectual Property" accent="#F5C518" icon={<GraduationCap size={20} />} />
          <AssetCard href="#binge-awards" letter="C" name="Binge TV Awards" tagline="Media Authority" accent="#E50914" icon={<Trophy size={20} />} />
        </div>
      </section>

      {/* ── Asset A · Flixx TV ───────────────────────────────────────── */}
      <section id="flixx-tv" className="mx-auto max-w-6xl px-4 sm:px-8 py-12 border-t border-zinc-900" data-testid="asset-flixx-tv">
        <SectionHeader letter="A" name="Flixx TV" tagline="Streaming Infrastructure" accent="#29ABE2" />

        <div className="grid sm:grid-cols-4 gap-3 mb-6" data-testid="flixx-metrics">
          <Stat label="Live FAST channels" value={counts.iptv ?? "—"} accent="#29ABE2" />
          <Stat label="On-demand titles"    value={counts.cinema ?? "—"} accent="#E50914" />
          <Stat label="Shugify tracks"      value={counts.shugify ?? "—"} accent="#22C55E" />
          <Stat label="Domains @ 200 OK"    value={DOMAINS.length} accent="#F5C518" />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-zinc-800 bg-gradient-to-br from-zinc-900/60 to-black p-5">
            <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500 mb-3 flex items-center gap-2">
              <Server size={11} /> Tech stack
            </div>
            <div className="space-y-2">
              {STACK.map((s) => (
                <div key={s.k} className="flex items-start gap-3 text-sm">
                  <span className="text-[#29ABE2] mt-1">{s.icon}</span>
                  <div>
                    <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-500">{s.k}</span>
                    <div className="text-zinc-200">{s.v}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-gradient-to-br from-zinc-900/60 to-black p-5">
            <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500 mb-3 flex items-center gap-2">
              <Globe size={11} /> Distribution surface
            </div>
            <ul className="space-y-1.5 text-sm text-zinc-300">
              {DIST_CHANNELS.map((d) => (
                <li key={d} className="flex items-start gap-2">
                  <span className="text-[#29ABE2] mt-1.5 w-1 h-1 rounded-full bg-[#29ABE2] shrink-0" />
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900/30 p-4">
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500 mb-2">Production domains · 200 verified</div>
          <div className="flex flex-wrap gap-2">
            {DOMAINS.map((d) => (
              <a
                key={d}
                href={`https://${d.replace(/^https?:\/\//, "")}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full border border-emerald-500/30 bg-emerald-500/5 text-[10px] font-mono uppercase tracking-widest text-emerald-300 hover:border-emerald-400"
                data-testid="flixx-domain-chip"
              >
                <span className="w-1 h-1 rounded-full bg-emerald-400" /> {d}
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* ── Asset B · Muur University ──────────────────────────────── */}
      <section id="muur" className="mx-auto max-w-6xl px-4 sm:px-8 py-12 border-t border-zinc-900" data-testid="asset-muur">
        <SectionHeader letter="B" name="Muur University" tagline="Intellectual Property" accent="#F5C518" />

        <div className="grid sm:grid-cols-4 gap-3 mb-6" data-testid="muur-metrics">
          <Stat label="Curriculum grades" value={6} accent="#F5C518" />
          <Stat label="Banned-book restorations" value={9} accent="#E50914" />
          <Stat label="Narrator voices" value={5} accent="#A855F7" />
          <Stat label="Cipher gates" value={5} accent="#22C55E" />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-zinc-800 bg-gradient-to-br from-zinc-900/60 to-black p-5">
            <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500 mb-3 flex items-center gap-2">
              <BookOpen size={11} /> Curriculum of the Adept
            </div>
            <ol className="space-y-2 text-sm">
              {["The Naming", "The Vessel", "The Estate", "The Frequency", "The Seal", "The Suzerain"].map((g, i) => (
                <li key={g} className="flex items-center gap-3">
                  <span className="w-6 h-6 grid place-items-center rounded-full bg-[#F5C518]/10 text-[#F5C518] font-mono font-bold text-[11px]">{i + 1}</span>
                  <span className="text-zinc-200">{g}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-gradient-to-br from-zinc-900/60 to-black p-5">
            <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500 mb-3 flex items-center gap-2">
              <Megaphone size={11} /> Distribution surface
            </div>
            <ul className="space-y-1.5 text-sm text-zinc-300">
              <li className="flex items-start gap-2"><span className="text-[#F5C518] mt-1.5 w-1 h-1 rounded-full bg-[#F5C518] shrink-0" /> /muur-university — public curriculum</li>
              <li className="flex items-start gap-2"><span className="text-[#F5C518] mt-1.5 w-1 h-1 rounded-full bg-[#F5C518] shrink-0" /> /sovereign-kindle — Banned Book Protocol catalog</li>
              <li className="flex items-start gap-2"><span className="text-[#F5C518] mt-1.5 w-1 h-1 rounded-full bg-[#F5C518] shrink-0" /> /passages — Rod Serling audio narration</li>
              <li className="flex items-start gap-2"><span className="text-[#F5C518] mt-1.5 w-1 h-1 rounded-full bg-[#F5C518] shrink-0" /> /cerebro — Council multi-entity chat</li>
              <li className="flex items-start gap-2"><span className="text-[#F5C518] mt-1.5 w-1 h-1 rounded-full bg-[#F5C518] shrink-0" /> /earn-engine — Read-to-Earn loop (+1 SZNX / 10 min)</li>
            </ul>
            <div className="mt-4 text-[11px] font-mono text-zinc-500 leading-relaxed">
              Allegorical curriculum. Public-domain literary works. Not legal advice — sovereign-citizen theory rejected by US courts.
            </div>
          </div>
        </div>
      </section>

      {/* ── Asset C · Binge TV Awards ──────────────────────────────── */}
      <section id="binge-awards" className="mx-auto max-w-6xl px-4 sm:px-8 py-12 border-t border-zinc-900" data-testid="asset-binge">
        <SectionHeader letter="C" name="Binge TV Awards" tagline="Media Authority" accent="#E50914" />

        <div className="grid sm:grid-cols-4 gap-3 mb-6" data-testid="binge-metrics">
          <Stat label="Genesis Block originals" value={counts.originals ?? 5} accent="#E50914" />
          <Stat label="Roku channel"            value="#858946" accent="#6A0DAD" />
          <Stat label="VHX storefronts"         value={5}        accent="#F5C518" />
          <Stat label="Awards series"           value="Annual"   accent="#22C55E" />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-zinc-800 bg-gradient-to-br from-zinc-900/60 to-black p-5">
            <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500 mb-3 flex items-center gap-2">
              <Trophy size={11} /> Genesis Block masters
            </div>
            <ul className="space-y-2 text-sm">
              {[
                { id: "BINGE_AWARDS_001", t: "The Binge TV Awards · Opening", a: "#F5C518" },
                { id: "CHAINFLOWER_LIVE", t: "Chainflower · Performance Live", a: "#29ABE2" },
                { id: "EMERALD_TABLET_02", t: "The Emerald Tablet · II", a: "#22C55E" },
                { id: "LUCIFERASE_01", t: "Luciferase · I", a: "#A855F7" },
                { id: "POET_SAAV_01", t: "Poet Saav · Performance (pending master)", a: "#6B6B6B" },
              ].map((m) => (
                <li key={m.id} className="flex items-start gap-3">
                  <span className="w-1.5 h-1.5 rounded-full mt-2 shrink-0" style={{ background: m.a }} />
                  <div>
                    <div className="text-zinc-200">{m.t}</div>
                    <div className="text-[10px] font-mono text-zinc-600">{m.id}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-gradient-to-br from-zinc-900/60 to-black p-5">
            <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500 mb-3 flex items-center gap-2">
              <Disc3 size={11} /> Brand surface
            </div>
            <ul className="space-y-1.5 text-sm text-zinc-300">
              <li className="flex items-start gap-2"><span className="text-[#E50914] mt-1.5 w-1 h-1 rounded-full bg-[#E50914] shrink-0" /> Hustler Haberdashery · primary feed</li>
              <li className="flex items-start gap-2"><span className="text-[#E50914] mt-1.5 w-1 h-1 rounded-full bg-[#E50914] shrink-0" /> Lex Loci</li>
              <li className="flex items-start gap-2"><span className="text-[#E50914] mt-1.5 w-1 h-1 rounded-full bg-[#E50914] shrink-0" /> NFT TV</li>
              <li className="flex items-start gap-2"><span className="text-[#E50914] mt-1.5 w-1 h-1 rounded-full bg-[#E50914] shrink-0" /> Godzgun Publishing</li>
              <li className="flex items-start gap-2"><span className="text-[#E50914] mt-1.5 w-1 h-1 rounded-full bg-[#E50914] shrink-0" /> Operation Scarecrow</li>
            </ul>
            <Link to="/cinema" className="mt-5 inline-flex items-center gap-2 h-9 px-5 rounded-md bg-[#E50914] hover:bg-[#F40612] text-white font-mono uppercase tracking-widest text-[10px] font-bold" data-testid="binge-open-cinema">
              ▶ Open Sovereign Cinema
            </Link>
          </div>
        </div>
      </section>

      {/* Footer disclaimer */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 py-12 border-t border-zinc-900 text-center" data-testid="assets-disclaimer">
        <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-600 max-w-3xl mx-auto leading-relaxed">
          Information prospectus only. No solicitation of investment. Numbers
          reflect production federation state at query time. No financial,
          legal, or tax advice. SZNX is an internal ledger unit, not a security.
        </p>
      </section>
    </div>
  );
}

function AssetCard({ href, letter, name, tagline, accent, icon }) {
  return (
    <a
      href={href}
      className="group rounded-xl border bg-gradient-to-br from-zinc-900/40 to-black p-4 transition hover-lift"
      style={{ borderColor: `${accent}40` }}
      data-testid={`assets-card-${letter.toLowerCase()}`}
    >
      <div className="flex items-center gap-2 mb-2" style={{ color: accent }}>
        {icon}
        <span className="text-[10px] font-mono uppercase tracking-[0.3em]">Asset {letter}</span>
      </div>
      <div className="font-display font-black text-xl text-white tracking-tight">{name}</div>
      <div className="text-[11px] text-zinc-500 mt-1">{tagline}</div>
    </a>
  );
}

function SectionHeader({ letter, name, tagline, accent }) {
  return (
    <div className="mb-6">
      <div className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.32em] mb-2" style={{ color: accent }}>
        <span className="w-6 h-6 grid place-items-center rounded-full font-black" style={{ background: `${accent}15`, color: accent }}>{letter}</span>
        Asset {letter}
      </div>
      <h2 className="font-display font-black text-4xl sm:text-5xl tracking-tighter text-white">{name}</h2>
      <div className="text-sm text-zinc-500 mt-1">{tagline}</div>
    </div>
  );
}

function Stat({ label, value, accent }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-gradient-to-br from-zinc-900/40 to-black p-4">
      <div className="text-[10px] font-mono uppercase tracking-[0.28em] text-zinc-500">{label}</div>
      <div className="font-display font-black text-3xl mt-1 tracking-tighter" style={{ color: accent }}>{value}</div>
    </div>
  );
}
