import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, BookOpen, Shield, Flame, Mic2, Play, Pause,
  Loader2, AlertTriangle, Volume2, Server, X, RefreshCw,
} from "lucide-react";

/**
 * /sovereign-kindle — Banned Book Protocol.
 *
 * Streams the Suzerain's self-hosted Jellyfin Watch-to-Earn libraries:
 *
 *    · Banned Books      (anything matching "banned" in the library name)
 *    · Banned YouTube    (anything matching "youtube" or "banned youtube")
 *    · Magazines         (anything matching "magazine")
 *    · Lost Books        (anything matching "lost" or "hidden")
 *
 * Every title plays in-app through `/api/jellyfin/proxy/*` so the
 * vault URL + API key never reach the public client. Per-title narrator
 * narration (HERCULES / CEREBRO etc.) is wired through `/api/kindle/narrate`.
 *
 * ZERO external redirects — only the Crypto.com referral on the Landing
 * page goes off-platform.
 */
const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL ||
  (typeof window !== "undefined" ? window.location.origin : "");

// Library name substrings that qualify for Watch-to-Earn surfacing.
const W2E_FILTERS = ["banned", "youtube", "magazine", "lost", "hidden"];

const NARRATORS = [
  {
    id: "hercules",
    name: "HERCULES",
    subtitle: "Supreme Intelligence · Freq 2674",
    color: "#FF2A2A",
    glyph: "⚡",
    preview_url:
      "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/azq44l2n_HERCULES.io.m4a",
  },
  {
    id: "cerebro",
    name: "CEREBRO",
    subtitle: "Oracle · Council Seat",
    color: "#F5C518",
    glyph: "👁",
    preview_url:
      "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/ytb88ism_ElevenLabs_2026-04-02T19_49_27_HERCULES.io_ivc_sp100_s50_sb75_v3.mp3",
  },
  { id: "serling",  name: "Rod Serling", subtitle: "Kindle Host",        color: "#A855F7", glyph: "🌀", preview_url: null },
  { id: "foghorn",  name: "Foghorn",     subtitle: "Sovereign Counsel",  color: "#E50914", glyph: "🐓", preview_url: null },
  { id: "ant",      name: "The Ant",     subtitle: "Field Operative",    color: "#22C55E", glyph: "🐜", preview_url: null },
];

export default function SovereignKindle() {
  const [narratorId, setNarratorId] = useState("hercules");
  const [vault, setVault] = useState(null);
  const [curated, setCurated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [vaultErr, setVaultErr] = useState("");
  const [narrationBusy, setNarrationBusy] = useState(null);
  const [playingNarration, setPlayingNarration] = useState(null);
  const [active, setActive] = useState(null); // book id currently open in player
  const [err, setErr] = useState("");
  const audioRef = useRef(null);
  const narrator = NARRATORS.find((n) => n.id === narratorId);

  const loadVault = async () => {
    setLoading(true);
    setVaultErr("");
    try {
      const [vaultRes, booksRes] = await Promise.allSettled([
        fetch(`${BACKEND_URL}/api/jellyfin/vault?per_library=30`).then((r) => r.json().then((j) => ({ ok: r.ok, j, status: r.status }))),
        fetch(`${BACKEND_URL}/api/kindle/books`).then((r) => r.json().then((j) => ({ ok: r.ok, j }))),
      ]);
      if (vaultRes.status === "fulfilled" && vaultRes.value.ok) {
        setVault(vaultRes.value.j);
      } else if (vaultRes.status === "fulfilled") {
        setVaultErr(vaultRes.value.j?.detail || `Vault HTTP ${vaultRes.value.status}`);
      }
      if (booksRes.status === "fulfilled" && booksRes.value.ok) {
        setCurated(booksRes.value.j?.books || []);
      }
    } catch (e) {
      setVaultErr(e.message || "Vault unreachable");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadVault(); }, []);

  // Filter libraries to Watch-to-Earn-eligible ones
  const w2eLibraries = useMemo(() => {
    if (!vault?.libraries) return [];
    return vault.libraries.filter((l) => {
      const nm = (l.name || "").toLowerCase();
      return W2E_FILTERS.some((f) => nm.includes(f)) && (l.items || []).length > 0;
    });
  }, [vault]);

  const totalItems = useMemo(
    () => w2eLibraries.reduce((acc, l) => acc + (l.items || []).length, 0),
    [w2eLibraries]
  );

  useEffect(() => () => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
  }, []);

  const stopNarration = () => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    setPlayingNarration(null);
  };

  const playSrc = (src, key) => {
    stopNarration();
    const a = new Audio(src);
    a.addEventListener("ended", () => setPlayingNarration(null));
    a.play().then(() => setPlayingNarration(key)).catch(() => setPlayingNarration(null));
    audioRef.current = a;
  };

  const previewNarrator = () => {
    setErr("");
    if (!narrator?.preview_url) {
      setErr(`${narrator?.name || "This narrator"} has no preview reel yet — tap any vault title to hear them narrate.`);
      return;
    }
    playSrc(narrator.preview_url, `__preview-${narrator.id}`);
  };

  const narrateItem = async (it) => {
    setErr("");
    if (playingNarration === it.id) { stopNarration(); return; }
    setNarrationBusy(it.id);
    const text = (it.overview && it.overview.slice(0, 580)) ||
                 `${it.name}. From the sovereign vault. ${it.type}${it.year ? ", " + it.year : ""}.`;
    try {
      const r = await fetch(`${BACKEND_URL}/api/kindle/narrate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ narrator: narratorId, text, book_id: it.id }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        if (r.status === 402 && narrator?.preview_url) {
          playSrc(narrator.preview_url, it.id);
          setErr(j.detail || "ElevenLabs quota exhausted · playing narrator preview reel instead.");
          return;
        }
        throw new Error(j.detail || `Narration failed (HTTP ${r.status})`);
      }
      const data = await r.json();
      if (data.audio_url) playSrc(data.audio_url, it.id);
    } catch (e) {
      setErr(e.message || "Narration failed");
    } finally {
      setNarrationBusy(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <div className="sticky top-0 z-30 backdrop-blur-xl bg-black/80 border-b border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 h-14 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-zinc-400 hover:text-white" data-testid="kindle-back">
            <ArrowLeft size={14} /> Hustler Haberdashery
          </Link>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">
            /sovereign-kindle · Watch-to-Earn Vault
          </div>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500">SSP · Read-to-Earn</div>
        </div>
      </div>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-12 pb-8" data-testid="kindle-hero">
        <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] mb-2 flex items-center gap-2">
          <Flame size={11} /> Banned Book Protocol · Sovereign Narration
        </div>
        <h1 className="font-display font-black text-5xl sm:text-7xl tracking-tighter text-white">
          Sovereign <span className="text-[#F5C518]">Kindle</span>
        </h1>
        <p className="mt-3 text-base sm:text-lg text-zinc-400 max-w-2xl leading-relaxed">
          Banned books, banned YouTube truth videos, and assorted magazines —
          all streamed in-app from the founder's self-hosted{" "}
          <span className="text-white font-semibold">{vault?.server?.name || "Suzerain Flixx"}</span> vault.
          Pick a narrator. Tap any title. Earn while you watch.
          <span className="block mt-1 text-[#F5C518] font-mono uppercase tracking-[0.2em] text-xs">
            Watch · Read · Listen · Earn <span className="text-[#FCD34D]">2× SZNX / 10 min</span> · {totalItems} live titles
          </span>
        </p>
      </section>

      {/* Narrator picker */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-6" data-testid="kindle-narrator">
        <div className="flex items-baseline justify-between mb-3 border-b border-zinc-800 pb-2">
          <h2 className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-400 flex items-center gap-2">
            <Mic2 size={12} /> Step 1 · Pick your narrator
          </h2>
          <span className="text-[10px] font-mono text-zinc-500 hidden sm:inline">Active: {narrator?.name}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {NARRATORS.map((n) => {
            const isActive = narratorId === n.id;
            return (
              <button
                key={n.id}
                onClick={() => setNarratorId(n.id)}
                className={`group rounded-xl border bg-gradient-to-br from-zinc-900/40 to-black p-4 text-left transition ${isActive ? "ring-2" : ""}`}
                style={{ borderColor: isActive ? n.color : "#27272a" }}
                data-testid={`kindle-narrator-${n.id}`}
              >
                <div className="text-2xl mb-1" aria-hidden="true">{n.glyph}</div>
                <div className="font-display font-bold text-base" style={{ color: n.color }}>{n.name}</div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mt-0.5">{n.subtitle}</div>
                {n.preview_url ? (
                  <div className="text-[9px] font-mono uppercase tracking-widest text-emerald-400 mt-2">● preview reel</div>
                ) : (
                  <div className="text-[9px] font-mono uppercase tracking-widest text-zinc-600 mt-2">○ tts-synthesised</div>
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
          {narrator?.preview_url && (
            <button
              onClick={previewNarrator}
              className="inline-flex items-center gap-2 h-9 px-5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black font-mono uppercase tracking-widest text-[10px] font-bold"
              data-testid="kindle-preview-voice"
            >
              <Play size={11} /> Preview {narrator.name}
            </button>
          )}
          <Link
            to={`/cerebro?entity=${(narrator?.id || "").toUpperCase()}`}
            className="inline-flex items-center gap-2 h-9 px-5 rounded-full border border-[#F5C518] text-[#F5C518] hover:bg-[#F5C518] hover:text-black font-mono uppercase tracking-widest text-[10px] font-bold transition-colors"
            data-testid="kindle-talk-narrator"
          >
            ✦ Two-Way Chat · {narrator?.name}
          </Link>
        </div>
      </section>

      {err && (
        <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-3" data-testid="kindle-error">
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-300 px-4 py-2 text-[12px] inline-flex items-start gap-2">
            <AlertTriangle size={13} className="mt-0.5 shrink-0" />
            <span>{err}</span>
          </div>
        </section>
      )}

      {/* Catalog */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-16" data-testid="kindle-catalog">
        <div className="flex items-center justify-between mb-4 border-b border-zinc-800 pb-2">
          <h2 className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-400 flex items-center gap-2">
            <BookOpen size={12} /> Step 2 · Live vault titles · tap to play in-app
          </h2>
          <button
            onClick={loadVault}
            disabled={loading}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-600 text-[10px] font-mono uppercase tracking-widest disabled:opacity-50"
            data-testid="kindle-refresh"
          >
            {loading ? <Loader2 size={10} className="animate-spin" /> : <RefreshCw size={10} />}
            Refresh
          </button>
        </div>

        {vaultErr && (
          <div className="mb-5 rounded-lg border border-red-500/40 bg-red-500/10 text-red-300 px-4 py-2 text-[12px] inline-flex items-start gap-2" data-testid="kindle-vault-error">
            <AlertTriangle size={13} className="mt-0.5 shrink-0" /> {vaultErr}
          </div>
        )}

        {loading && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-64 rounded-xl bg-zinc-950 border border-zinc-800 animate-pulse" />
            ))}
          </div>
        )}

        {/* ── CURATED BOOKS · founder-uploaded PDFs + Inquisition bounty titles ── */}
        {curated.length > 0 && (
          <div className="mb-10" data-testid="kindle-curated">
            <div className="flex items-baseline justify-between mb-3">
              <h3 className="font-display font-bold text-xl text-white tracking-tight">
                Founder's Banned Stack <span className="text-[10px] font-mono uppercase tracking-widest text-[#F5C518] ml-2">⛨ +50 SZNX on Inquisition titles</span>
              </h3>
              <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">{curated.length} books</span>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {curated.map((b) => {
                const isBusy = narrationBusy === b.id;
                const isPlaying = playingNarration === b.id;
                const isBounty = (b.category || "").toUpperCase() === "BOUNTY";
                return (
                  <div
                    key={b.id}
                    className={`rounded-xl border bg-gradient-to-br from-zinc-900/60 to-black overflow-hidden flex flex-col ${
                      isBounty ? "border-[#F5C518]/60 ring-1 ring-[#F5C518]/20" : "border-zinc-800"
                    }`}
                    data-testid={`kindle-curated-${b.id}`}
                  >
                    <div className="h-1" style={{ background: b.accent || "#F5C518" }} />
                    <div className="p-5 flex-1">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <div className="font-display font-bold text-base text-white leading-tight">{b.title}</div>
                        {isBounty && (
                          <span className="text-[8px] font-mono uppercase tracking-[0.28em] text-black bg-[#F5C518] px-1.5 py-0.5 rounded font-black shrink-0">
                            +{b.bounty_sznx || 50} SZNX
                          </span>
                        )}
                      </div>
                      <div className="text-[12px] text-zinc-400">{b.author}</div>
                      <div className="text-[10px] font-mono text-zinc-600 mt-0.5">{b.year} · {b.category}</div>
                      <p className="mt-3 text-[11px] text-zinc-500 leading-relaxed line-clamp-2">{b.ban_note}</p>
                      {b.excerpt && (
                        <blockquote className="mt-3 pl-3 border-l-2 text-[12px] text-zinc-300 italic leading-relaxed line-clamp-3" style={{ borderColor: b.accent || "#F5C518" }}>
                          "{b.excerpt}"
                        </blockquote>
                      )}
                    </div>
                    <div className="px-5 pb-4 space-y-2">
                      <a
                        href={b.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full h-11 rounded-lg font-mono uppercase tracking-widest text-[11px] font-black inline-flex items-center justify-center gap-2 text-black"
                        style={{ background: b.accent || "#F5C518" }}
                        data-testid={`kindle-read-${b.id}`}
                      >
                        <BookOpen size={13} /> {b.kind === "pdf" ? "Open PDF" : "Open Archive"}
                      </a>
                      <button
                        onClick={() => narrateItem({ id: b.id, name: b.title, overview: b.excerpt })}
                        disabled={isBusy}
                        className="w-full h-9 rounded-lg font-mono uppercase tracking-widest text-[10px] font-black inline-flex items-center justify-center gap-2 transition disabled:opacity-50 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-100"
                        data-testid={`kindle-curated-narrate-${b.id}`}
                      >
                        {isBusy ? (
                          <><Loader2 size={11} className="animate-spin" /> Synthesizing</>
                        ) : isPlaying ? (
                          <><Pause size={11} /> Pause</>
                        ) : (
                          <><Mic2 size={11} /> Narrate · {narrator?.name}</>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {!loading && !vaultErr && w2eLibraries.length === 0 && (
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-8 text-center" data-testid="kindle-empty">
            <Server size={32} className="mx-auto mb-3 text-zinc-600" />
            <div className="font-display font-bold text-lg text-white mb-1">No Watch-to-Earn libraries on the vault yet.</div>
            <div className="text-[12px] text-zinc-400 leading-relaxed max-w-xl mx-auto">
              Your Suzerain-Flixx server is online but doesn't have any library
              whose name contains one of: <span className="text-zinc-200 font-mono">banned, youtube, magazine, lost, hidden</span>.
              On your Sovereign Vault dashboard, create a library called
              <span className="text-[#F5C518]"> "Banned Books"</span> or
              <span className="text-[#F5C518]"> "Banned YouTube"</span> and point
              it at the matching SMB folder. It will appear here within seconds
              after a refresh.
            </div>
          </div>
        )}

        {w2eLibraries.map((lib) => (
          <div key={lib.id} className="mb-10 last:mb-0">
            <div className="flex items-baseline justify-between mb-3">
              <h3 className="font-display font-bold text-xl text-white tracking-tight">{lib.name}</h3>
              <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                {lib.total} title{lib.total === 1 ? "" : "s"} · {lib.type}
              </span>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {(lib.items || []).map((it) => {
                const isBusy = narrationBusy === it.id;
                const isPlaying = playingNarration === it.id;
                return (
                  <div
                    key={it.id}
                    className={`rounded-xl border bg-gradient-to-br from-zinc-900/60 to-black overflow-hidden flex flex-col ${
                      isPlaying ? "border-[#F5C518]" : "border-zinc-800"
                    }`}
                    data-testid={`kindle-item-${it.id}`}
                  >
                    <button
                      onClick={() => setActive(it)}
                      className="relative aspect-video bg-black overflow-hidden group"
                      data-testid={`kindle-watch-${it.id}`}
                    >
                      <img
                        src={`${BACKEND_URL}${it.poster}`}
                        alt={it.name}
                        loading="lazy"
                        className="absolute inset-0 w-full h-full object-cover"
                        onError={(e) => { e.currentTarget.style.display = "none"; }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                      <div className="absolute top-2 right-2 w-9 h-9 rounded-full bg-[#F5C518] text-black flex items-center justify-center opacity-90 group-hover:scale-110 transition">
                        <Play size={14} fill="currentColor" />
                      </div>
                    </button>
                    <div className="p-4 flex-1">
                      <div className="font-display font-bold text-base leading-tight text-white">{it.name}</div>
                      <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mt-1">
                        {it.type}{it.year ? ` · ${it.year}` : ""}{it.duration_seconds ? ` · ${Math.round(it.duration_seconds/60)}m` : ""}
                      </div>
                      {it.overview && (
                        <p className="mt-2 text-[12px] text-zinc-400 leading-relaxed line-clamp-3">{it.overview}</p>
                      )}
                    </div>
                    <div className="px-4 pb-4 space-y-2">
                      <button
                        onClick={() => narrateItem(it)}
                        disabled={isBusy}
                        className="w-full h-10 rounded-lg font-mono uppercase tracking-widest text-[11px] font-black inline-flex items-center justify-center gap-2 transition disabled:opacity-50 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-100"
                        data-testid={`kindle-narrate-${it.id}`}
                      >
                        {isBusy ? (
                          <><Loader2 size={12} className="animate-spin" /> Synthesizing</>
                        ) : isPlaying ? (
                          <><Pause size={12} /> Pause · {narrator?.name}</>
                        ) : (
                          <><Mic2 size={12} /> Narrate with {narrator?.name}</>
                        )}
                      </button>
                      {isPlaying && (
                        <div className="text-[9px] font-mono uppercase tracking-widest text-emerald-400 inline-flex items-center gap-1.5">
                          <Volume2 size={9} className="animate-pulse" /> Narrating in-app · +2 SZNX / 10 min
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        <div className="mt-8 text-center text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-600">
          <Shield size={11} className="inline mr-1 -mt-0.5" />
          All titles streamed in-app from the Suzerain vault · zero external redirects
        </div>
      </section>

      {active && (
        <VaultPlayer item={active} onClose={() => setActive(null)} />
      )}
    </div>
  );
}

function VaultPlayer({ item, onClose }) {
  const isVideo = ["movie", "episode", "video", "musicvideo"].includes((item.type || "").toLowerCase());
  const isAudio = ["audio", "song", "musicalbum", "audiobook"].includes((item.type || "").toLowerCase());
  const streamUrl = `${BACKEND_URL}${item.stream}`;

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      data-testid="kindle-player"
    >
      <div className="relative w-full max-w-5xl rounded-xl overflow-hidden border border-zinc-800 bg-black" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-3 border-b border-zinc-800 bg-zinc-950">
          <div>
            <div className="font-display font-bold text-base text-white">{item.name}</div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
              {item.type}{item.year ? ` · ${item.year}` : ""}{item.duration_seconds ? ` · ${Math.round(item.duration_seconds/60)}m` : ""}
            </div>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-white" data-testid="kindle-player-close">
            <X size={18} />
          </button>
        </div>

        {isVideo && (
          <video controls autoPlay playsInline className="w-full max-h-[75vh] bg-black" src={streamUrl} data-testid="kindle-player-video" />
        )}
        {isAudio && (
          <div className="p-10 flex flex-col items-center gap-4">
            <img src={`${BACKEND_URL}${item.poster}`} alt={item.name} className="w-48 h-48 rounded-xl object-cover" onError={(e) => { e.currentTarget.style.display = "none"; }} />
            <audio controls autoPlay src={streamUrl} className="w-full max-w-md" data-testid="kindle-player-audio" />
          </div>
        )}
        {!isVideo && !isAudio && (
          <div className="p-10 text-center">
            <a href={streamUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-[#F5C518] text-black font-mono uppercase tracking-widest text-[11px] font-black hover:bg-[#FFD83D]">
              <Play size={12} /> Open · {item.type}
            </a>
            <div className="mt-3 text-[10px] font-mono uppercase tracking-widest text-zinc-600">
              In-app reader pending · streams through sovereign tunnel
            </div>
          </div>
        )}

        {item.overview && (
          <div className="px-5 py-4 border-t border-zinc-800 text-[12px] text-zinc-400 leading-relaxed">
            {item.overview}
          </div>
        )}
      </div>
    </div>
  );
}
