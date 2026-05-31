import React, { useEffect, useMemo, useRef, useState } from "react";
import { Play, Square, Search, Zap, Tv2, ExternalLink } from "lucide-react";
import { api } from "@/lib/api";

/**
 * <FreeChannelGuide /> — ROKU-launch hero.
 *
 * 27 open, free, no-login streaming channels across 7 categories.
 * Tap → opens the external stream + starts a local SZNX accrual timer.
 * Gold "EARNING SZNX · N" ticker pulses while a channel is active.
 *
 * Web equivalent of the mobile FreeChannelGuide.js. localStorage
 * persists the all-time SZNX accrual across reloads. When the real
 * W2E ping endpoint lands we'll wire it here too — the local timer
 * is the floor, not the ceiling.
 */

const CATEGORIES = [
  { id: "ALL",    label: "All", color: "#F5C518" },
  { id: "NEWS",   label: "News", color: "#EF4444" },
  { id: "MOVIES", label: "Movies", color: "#A855F7" },
  { id: "MUSIC",  label: "Music", color: "#22D3EE" },
  { id: "SPORTS", label: "Sports", color: "#22C55E" },
  { id: "DOCS",   label: "Docs", color: "#F59E0B" },
  { id: "KIDS",   label: "Kids", color: "#EC4899" },
  { id: "FAITH",  label: "Faith", color: "#FCD34D" },
];

/* 27 free channels — open access, no login. URLs point to each
 * provider's public web player; many will open in a new tab because
 * of provider X-Frame-Options policies, which is fine — we still
 * fire the SZNX accrual timer locally. */
const CHANNELS = [
  // NEWS
  { id: "abc_news",   name: "ABC News Live",         cat: "NEWS",   provider: "Amazon Freevee", url: "https://www.amazon.com/gp/video/storefront/" },
  { id: "fox_weather",name: "FOX Weather",           cat: "NEWS",   provider: "FOX",            url: "https://www.foxweather.com/watch-live" },
  { id: "pluto_news", name: "Pluto News",            cat: "NEWS",   provider: "Pluto TV",       url: "https://pluto.tv/en/live-tv/cbsn" },
  { id: "vice_news",  name: "VICE News",             cat: "NEWS",   provider: "VICE",           url: "https://www.vicetv.com/en_us" },

  // MOVIES
  { id: "tubi_movies",   name: "Tubi Movies",        cat: "MOVIES", provider: "Tubi",       url: "https://tubitv.com/category/movies" },
  { id: "pluto_movies",  name: "Pluto Movies",       cat: "MOVIES", provider: "Pluto TV",   url: "https://pluto.tv/en/live-tv/pluto-tv-movies" },
  { id: "crackle",       name: "Crackle Free Movies",cat: "MOVIES", provider: "Crackle",    url: "https://www.crackle.com" },
  { id: "freevee",       name: "Amazon Freevee",     cat: "MOVIES", provider: "Amazon",     url: "https://www.amazon.com/freevee" },
  { id: "plex_free",     name: "Plex Free Movies",   cat: "MOVIES", provider: "Plex",       url: "https://watch.plex.tv" },

  // MUSIC
  { id: "shugify",       name: "Shugify Radio",      cat: "MUSIC",  provider: "FLIXX",      url: "/#shugify" },
  { id: "pluto_classic", name: "MTV Classic",        cat: "MUSIC",  provider: "Pluto TV",   url: "https://pluto.tv/en/live-tv/mtv-classic" },
  { id: "vevo_pop",      name: "VEVO Pop",           cat: "MUSIC",  provider: "Pluto TV",   url: "https://pluto.tv/en/live-tv/vevo-pop" },
  { id: "audacy",        name: "Audacy Live",        cat: "MUSIC",  provider: "Audacy",     url: "https://www.audacy.com" },

  // SPORTS
  { id: "nfl",           name: "NFL Channel",        cat: "SPORTS", provider: "Pluto TV",   url: "https://pluto.tv/en/live-tv/nfl-channel" },
  { id: "fox_sports_pluto",name: "FOX Sports",       cat: "SPORTS", provider: "Pluto TV",   url: "https://pluto.tv/en/live-tv/fox-sports" },
  { id: "bw_sports",     name: "Black & White Sports",cat:"SPORTS", provider: "Tubi",       url: "https://tubitv.com/category/sports" },

  // DOCS
  { id: "smithsonian",   name: "Smithsonian",        cat: "DOCS",   provider: "Pluto TV",   url: "https://pluto.tv/en/live-tv/smithsonian-channel-selects" },
  { id: "nasa",          name: "NASA TV",            cat: "DOCS",   provider: "NASA",       url: "https://www.nasa.gov/nasalive/" },
  { id: "history_pluto", name: "History",            cat: "DOCS",   provider: "Pluto TV",   url: "https://pluto.tv/en/live-tv/history" },
  { id: "pbs",           name: "PBS",                cat: "DOCS",   provider: "PBS",        url: "https://www.pbs.org/livestream/" },

  // KIDS
  { id: "pbs_kids",      name: "PBS Kids",           cat: "KIDS",   provider: "PBS",        url: "https://pbskids.org/video/live-tv" },
  { id: "pluto_kids",    name: "Pluto Kids",         cat: "KIDS",   provider: "Pluto TV",   url: "https://pluto.tv/en/live-tv/pluto-tv-kids" },
  { id: "tubi_kids",     name: "Tubi Kids",          cat: "KIDS",   provider: "Tubi",       url: "https://tubitv.com/category/kids" },

  // FAITH
  { id: "impact",        name: "Impact Network",     cat: "FAITH",  provider: "Impact",     url: "https://impactnetwork.tv/watch-live/" },
  { id: "tbn",           name: "TBN",                cat: "FAITH",  provider: "TBN",        url: "https://watch.tbn.org" },
  { id: "daystar",       name: "Daystar",            cat: "FAITH",  provider: "Daystar",    url: "https://www.daystar.com/ondemand/live/" },
  { id: "faith_pluto",   name: "Pluto Faith",        cat: "FAITH",  provider: "Pluto TV",   url: "https://pluto.tv/en/on-demand/category/categories-religion-spirituality-faith-en-pluto-en-us" },
];

const STORAGE_KEY = "fcg_total_sznx_v1";
const RATE_PER_MIN = 0.1; // synthetic base accrual until backend ping wired

function readMultiplier() {
  if (typeof window === "undefined") return 1;
  const n = parseFloat(window.localStorage.getItem("flixx_yield_multiplier") || "1");
  return Number.isFinite(n) && n > 0 ? n : 1;
}

function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = (s % 60).toString().padStart(2, "0");
  return `${m}:${sec}`;
}

export default function FreeChannelGuide() {
  const [category, setCategory] = useState("ALL");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [sessionSznx, setSessionSznx] = useState(0);
  const [totalSznx, setTotalSznx] = useState(0);
  const [multiplier, setMultiplier] = useState(1);
  const timerRef = useRef(null);

  // Hydrate all-time total + yield multiplier
  useEffect(() => {
    try {
      const stored = parseFloat(window.localStorage.getItem(STORAGE_KEY) || "0");
      if (!Number.isNaN(stored)) setTotalSznx(stored);
    } catch { /* noop */ }
    setMultiplier(readMultiplier());
  }, []);

  // Earning timer
  useEffect(() => {
    if (!active) return;
    setElapsed(0);
    setSessionSznx(0);
    let xpAccum = 0;
    const lastEntity = (() => {
      try {
        return window.localStorage.getItem("cerebro_last_entity") || "CEREBRO";
      } catch { return "CEREBRO"; }
    })();
    const tid = window.localStorage.getItem("cerebro_thread_id");
    const mult = readMultiplier();
    const effectiveRate = RATE_PER_MIN * mult;
    timerRef.current = setInterval(() => {
      setElapsed((e) => {
        const next = e + 1;
        const accrued = +(effectiveRate * (next / 60)).toFixed(4);
        setSessionSznx(accrued);
        setTotalSznx((prev) => {
          const updated = +(prev + effectiveRate / 60).toFixed(4);
          try { window.localStorage.setItem(STORAGE_KEY, String(updated)); } catch { /* noop */ }
          return updated;
        });
        // Heartbeat XP every 60 ticks (1 minute) to the last summoned entity
        xpAccum += 1;
        if (xpAccum >= 60) {
          xpAccum = 0;
          api.post("/awakening/xp/accrue", {
            entity: lastEntity,
            minutes: 1.0,
            thread_id: tid,
            source: "free-channel-guide",
          }).catch(() => {});
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [active]);

  const startChannel = (ch) => {
    if (active?.id === ch.id) return;
    setActive(ch);
  };

  const stopChannel = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setActive(null);
    setElapsed(0);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHANNELS.filter((c) => {
      if (category !== "ALL" && c.cat !== category) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.provider.toLowerCase().includes(q) ||
        c.cat.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const catColor = (cat) =>
    (CATEGORIES.find((c) => c.id === cat) || { color: "#F5C518" }).color;

  return (
    <section
      id="free-channels"
      className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-12"
      data-testid="free-channel-guide"
    >
      {/* Earning ticker — pulses while a channel is active */}
      <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#22C55E]/40 bg-[#22C55E]/10 px-3 py-1.5">
          <Tv2 size={12} className="text-[#22C55E]" />
          <span className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#22C55E] font-bold">
            ROKU · Hustler Haberdashery TV · Live
          </span>
        </div>
        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 ${
            active
              ? "border-[#F5C518] bg-[#F5C518]/10 text-[#F5C518] animate-pulse"
              : "border-zinc-700 text-zinc-400"
          }`}
          data-testid="fcg-earning-ticker"
        >
          <Zap size={11} />
          <span className="text-[10px] font-mono uppercase tracking-[0.3em] font-bold">
            {active ? "Earning SZNX" : "Idle"} ·{" "}
            <span className={active ? "text-[#FCD34D]" : "text-zinc-300"}>
              {totalSznx.toFixed(4)} TOTAL
            </span>
            {multiplier > 1 && (
              <span className="text-[#FCD34D] ml-1.5" title="Citizen yield multiplier">
                · {multiplier}× CITIZEN
              </span>
            )}
          </span>
        </div>
      </div>

      <h2 className="font-display font-black text-4xl sm:text-5xl tracking-tighter leading-[0.95] text-white mb-1">
        Free Channels.{" "}
        <span className="text-[#22C55E]">You Earn.</span>
      </h2>
      <p className="text-zinc-400 text-base max-w-2xl mb-7">
        27 open streams. No login, no paywall, no signal cut. Every minute
        you watch puts SZNX in your ledger. Tap to begin.
      </p>

      {/* Active channel banner + INLINE PLAYER (stays in-app, no redirect) */}
      {active && (
        <div className="mb-5 space-y-3">
          <div
            className="rounded-xl border border-[#F5C518]/40 bg-gradient-to-r from-[#1A1410] via-[#F5C518]/5 to-black p-4 flex items-center justify-between"
            data-testid="fcg-active-banner"
          >
            <div className="min-w-0">
              <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518] mb-1">
                ▸ Now Watching · {active.provider}
              </div>
              <div className="font-display font-black text-xl text-white truncate">{active.name}</div>
              <div className="text-[11px] font-mono uppercase tracking-widest text-zinc-400 mt-1">
                Session {formatTime(elapsed)} · <span className="text-[#FCD34D]">+{sessionSznx.toFixed(4)} SZNX</span>
              </div>
            </div>
            <button
              onClick={stopChannel}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-red-600 hover:bg-red-500 text-white text-[11px] font-mono uppercase tracking-widest font-black"
              data-testid="fcg-stop-btn"
            >
              <Square size={12} fill="currentColor" /> Stop
            </button>
          </div>

          {/* In-app player · iframe first; provider X-Frame fallback link surfaced inline */}
          <div className="rounded-xl border border-zinc-800 bg-black overflow-hidden" data-testid="fcg-inline-player">
            <div className="relative aspect-video bg-black">
              <iframe
                key={active.id}
                src={active.url}
                title={active.name}
                allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                allowFullScreen
                referrerPolicy="no-referrer"
                sandbox="allow-same-origin allow-scripts allow-forms allow-popups allow-presentation"
                className="absolute inset-0 w-full h-full"
                data-testid="fcg-player-iframe"
              />
              {/* X-Frame fallback overlay — shown over the iframe so it never looks 'broken' */}
              <div className="pointer-events-none absolute inset-0 grid place-items-center bg-gradient-to-t from-black via-black/30 to-transparent">
                <div className="pointer-events-auto rounded-xl border border-[#F5C518]/40 bg-black/85 backdrop-blur px-5 py-4 text-center max-w-md">
                  <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518] font-bold mb-1.5">
                    ▸ Streaming inside FLIXX
                  </div>
                  <div className="text-[12px] text-zinc-300 leading-snug">
                    Some providers block in-app embedding for licensing reasons. If the player above is blank, hit <span className="text-[#F5C518]">Pop-out</span> below. Your SZNX accrual continues either way.
                  </div>
                </div>
              </div>
            </div>
            <div className="px-4 py-2.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-zinc-500 border-t border-zinc-900">
              <span>Played inside FLIXX · SZNX accrual live</span>
              <a
                href={active.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-zinc-400 hover:text-[#F5C518]"
                data-testid="fcg-player-fallback-link"
                title="Some providers (X-Frame-Options) block embedding — use this link if the player is blank"
              >
                Pop-out <ExternalLink size={10} />
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Search + categories */}
      <div className="flex flex-wrap items-center gap-2 mb-5">
        <div className="flex-1 min-w-[200px] relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search channels…"
            className="w-full h-10 pl-9 pr-3 rounded-full bg-zinc-900/70 border border-zinc-800 text-sm outline-none focus:border-[#F5C518] placeholder-zinc-600"
            data-testid="fcg-search"
          />
        </div>
        <div className="flex flex-wrap gap-1.5" data-testid="fcg-categories">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={`h-10 px-3 rounded-full text-[10px] font-mono uppercase tracking-widest font-bold border transition-colors ${
                category === c.id
                  ? "text-black border-transparent"
                  : "border-zinc-700 text-zinc-300 hover:border-zinc-400"
              }`}
              style={category === c.id ? { backgroundColor: c.color } : {}}
              data-testid={`fcg-cat-${c.id}`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Channel grid */}
      <div
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3"
        data-testid="fcg-channel-grid"
      >
        {filtered.map((ch) => {
          const color = catColor(ch.cat);
          const isActive = active?.id === ch.id;
          return (
            <button
              key={ch.id}
              onClick={() => startChannel(ch)}
              className={`relative text-left rounded-xl border bg-zinc-950 p-3 transition-all hover:-translate-y-0.5 ${
                isActive ? "ring-2" : ""
              }`}
              style={{
                borderColor: isActive ? color : "rgb(39,39,42)",
                "--tw-ring-color": color,
              }}
              data-testid={`fcg-channel-${ch.id}`}
            >
              <div className="flex items-center justify-between mb-2">
                <span
                  className="text-[9px] font-mono uppercase tracking-[0.28em] font-bold"
                  style={{ color }}
                >
                  {ch.cat}
                </span>
                {isActive ? (
                  <span className="text-[9px] font-mono uppercase tracking-widest text-[#22C55E] inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" /> LIVE
                  </span>
                ) : (
                  <Play size={11} className="text-zinc-500" />
                )}
              </div>
              <div className="font-display font-black text-base text-white tracking-tight leading-tight mb-1">
                {ch.name}
              </div>
              <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 inline-flex items-center gap-1">
                {ch.provider}
                <ExternalLink size={9} />
              </div>
            </button>
          );
        })}
        {filtered.length === 0 && (
          <div className="col-span-full text-center py-10 text-xs font-mono text-zinc-600">
            No channels match.
          </div>
        )}
      </div>

      <div className="mt-5 text-[9px] font-mono uppercase tracking-widest text-zinc-600">
        ▸ Streams open in a new tab · accrual ticker runs in this window ·{" "}
        local rate {RATE_PER_MIN} SZNX/min
      </div>
    </section>
  );
}
