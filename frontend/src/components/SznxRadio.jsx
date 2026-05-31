import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Play, Pause, SkipForward, SkipBack, Loader2, Volume2, VolumeX,
  Radio, Shuffle, Repeat, AlertTriangle, Server,
} from "lucide-react";

/**
 * <SznxRadio /> — Sovereign music player.
 *
 *   Source : `/api/jellyfin/vault` filtered to libraries whose name
 *            contains "music" / "radio" / "audio" / "song" / "track".
 *   Output : Persistent floating mini-player at the bottom of Landing.
 *            Auto-advances through the queue · shuffle + repeat optional.
 *
 * Every play credits SZNX through the existing global Watch-to-Earn
 * timer that listens for <audio> playback. No third-party DSP cuts.
 */
const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL ||
  (typeof window !== "undefined" ? window.location.origin : "");

const MUSIC_FILTERS = ["music", "radio", "audio", "song", "track", "shugify", "sznx"];

const AUDIO_TYPES = ["audio", "song", "track", "musicalbum", "audiobook"];

export default function SznxRadio() {
  const [tracks, setTracks] = useState([]);
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [collapsed, setCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [progress, setProgress] = useState({ current: 0, duration: 0 });
  const audioRef = useRef(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const r = await fetch(`${BACKEND_URL}/api/jellyfin/vault?per_library=50`);
        const data = await r.json();
        if (!alive) return;
        if (!r.ok) throw new Error(data.detail || `HTTP ${r.status}`);
        const list = [];
        for (const lib of data.libraries || []) {
          const nm = (lib.name || "").toLowerCase();
          if (!MUSIC_FILTERS.some((f) => nm.includes(f))) continue;
          for (const it of lib.items || []) {
            const t = (it.type || "").toLowerCase();
            if (AUDIO_TYPES.includes(t) || /\.(mp3|m4a|flac|wav|ogg)$/i.test(it.name || "")) {
              list.push({ ...it, _libName: lib.name });
            }
          }
        }
        setTracks(list);
      } catch (e) {
        if (alive) setErr(e.message || "Music vault unreachable");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const current = tracks[idx];

  const play = () => {
    const a = audioRef.current;
    if (!a) return;
    a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  };
  const pause = () => {
    const a = audioRef.current;
    if (a) { a.pause(); setPlaying(false); }
  };

  const advance = (dir) => {
    if (!tracks.length) return;
    if (shuffle) {
      let next = idx;
      while (next === idx && tracks.length > 1) next = Math.floor(Math.random() * tracks.length);
      setIdx(next);
      return;
    }
    setIdx((i) => (i + dir + tracks.length) % tracks.length);
  };

  // Keep <audio> in sync with state
  useEffect(() => {
    const a = audioRef.current;
    if (!a || !current) return;
    a.src = `${BACKEND_URL}${current.stream}`;
    a.load();
    if (playing) a.play().catch(() => setPlaying(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, current?.id]);

  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    a.muted = muted;
  }, [muted]);

  const pct = progress.duration > 0 ? (progress.current / progress.duration) * 100 : 0;

  // Hide entirely if there's no music library on the vault. Also hide
  // when the vault call errored AND we have no tracks — we don't want
  // an alarming red banner on Landing for a perfectly normal "no Music
  // library exists yet" state.
  if (!loading && tracks.length === 0) return null;

  return (
    <div
      className={`fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[min(720px,calc(100%-2rem))] transition ${collapsed ? "translate-y-12 opacity-90" : ""}`}
      data-testid="sznx-radio"
    >
      <audio
        ref={audioRef}
        preload="metadata"
        onEnded={() => advance(1)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setProgress({ current: e.currentTarget.currentTime, duration: e.currentTarget.duration || 0 })}
      />
      <div className="rounded-2xl border border-[#F5C518]/40 bg-gradient-to-r from-zinc-950 via-black to-zinc-950 shadow-[0_0_60px_-20px_rgba(245,197,24,0.5)] backdrop-blur-xl">
        {/* Progress bar */}
        <div className="h-0.5 bg-zinc-900 overflow-hidden rounded-t-2xl">
          <div className="h-full bg-[#F5C518] transition-[width] duration-200" style={{ width: `${pct}%` }} />
        </div>

        <div className="grid grid-cols-[44px_1fr_auto] gap-3 items-center px-4 py-3">
          <div className="w-11 h-11 rounded-lg overflow-hidden bg-gradient-to-br from-[#F5C518] via-[#E50914] to-[#A855F7] flex items-center justify-center" aria-hidden="true">
            <Radio size={18} className="text-black" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="text-[10px] font-mono uppercase tracking-[0.28em] text-[#F5C518] font-bold">SZNX Radio</div>
              {loading && <Loader2 size={10} className="animate-spin text-zinc-500" />}
              {err && (
                <span className="inline-flex items-center gap-1 text-[9px] font-mono uppercase tracking-widest text-amber-400">
                  <AlertTriangle size={9} /> {err.slice(0, 40)}
                </span>
              )}
            </div>
            <div className="font-display font-bold text-sm text-white truncate" data-testid="sznx-radio-title">
              {current?.name || (loading ? "Loading sovereign rotation…" : "Music vault empty — add a Jellyfin library named 'Music'")}
            </div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 truncate">
              {current ? `${current._libName} · track ${idx + 1} of ${tracks.length}` : <span className="inline-flex items-center gap-1"><Server size={9} /> awaiting library</span>}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setShuffle((s) => !s)}
              className={`w-8 h-8 rounded-lg inline-flex items-center justify-center transition ${shuffle ? "bg-[#F5C518]/20 text-[#F5C518]" : "text-zinc-400 hover:text-white"}`}
              title="Shuffle"
              data-testid="sznx-radio-shuffle"
            >
              <Shuffle size={13} />
            </button>
            <button onClick={() => advance(-1)} disabled={!tracks.length} className="w-8 h-8 rounded-lg text-zinc-400 hover:text-white disabled:opacity-40" title="Previous" data-testid="sznx-radio-prev">
              <SkipBack size={14} />
            </button>
            <button
              onClick={() => (playing ? pause() : play())}
              disabled={!tracks.length}
              className="w-10 h-10 rounded-full bg-[#F5C518] hover:bg-[#FFD83D] text-black inline-flex items-center justify-center disabled:opacity-40"
              title={playing ? "Pause" : "Play"}
              data-testid="sznx-radio-toggle"
            >
              {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" className="ml-0.5" />}
            </button>
            <button onClick={() => advance(1)} disabled={!tracks.length} className="w-8 h-8 rounded-lg text-zinc-400 hover:text-white disabled:opacity-40" title="Next" data-testid="sznx-radio-next">
              <SkipForward size={14} />
            </button>
            <button
              onClick={() => setMuted((m) => !m)}
              className="w-8 h-8 rounded-lg text-zinc-400 hover:text-white inline-flex items-center justify-center"
              title={muted ? "Unmute" : "Mute"}
              data-testid="sznx-radio-mute"
            >
              {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            </button>
            <button
              onClick={() => setCollapsed((c) => !c)}
              className="w-8 h-8 rounded-lg text-zinc-500 hover:text-white text-[10px] font-mono uppercase tracking-widest font-bold"
              title={collapsed ? "Show" : "Hide"}
              data-testid="sznx-radio-toggle-collapse"
            >
              {collapsed ? "▴" : "▾"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
