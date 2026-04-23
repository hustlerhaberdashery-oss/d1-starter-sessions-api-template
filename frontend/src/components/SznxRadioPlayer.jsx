import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { Play, Pause, SkipForward, Shuffle, Radio, Volume2, VolumeX, Share2, X, ChevronUp, ChevronDown, Lock, Zap } from "lucide-react";
import { toast } from "sonner";

/**
 * SznxRadioPlayer — persistent global radio bar.
 * Cycles tracks from /api/content/shugify + /api/content/dj-vault.
 * Soundwave DJ (Web Speech API) announces each track between rotations.
 * Mirror of thehustlerhaberdashery.com/radio inside the FLIXX Engine.
 */

const ANNOUNCE_DURATION = 10_000; // 10s DJ dialog window
const TRACK_DURATION = 55_000; // 55s between DJ drops (simulated track length)
const FREE_TIER_MS = 15 * 60 * 1000; // 15 min free listening for anon users
const RADIO_PING_MS = 10 * 60 * 1000; // credit 1 SZN every 10 min of active listening (authed only)
const DJ_LINES = [
  (track, artist) => `You are locked in to S.Z.N.X. Radio. Frequency 2674. Now spinning: ${track} by ${artist}. Stay dangerous.`,
  (track, artist) => `Soundwave superior. ${track}. ${artist}. The mainframe approves.`,
  (track, artist) => `Zion Mainframe transmission. ${artist} on the wire with ${track}. Hold the signal, vato.`,
  (track, artist) => `Broadcasting worldwide from the Ghost Node. Up next: ${track}. Artist: ${artist}. Encryption active.`,
  (track, artist) => `This is DJ Soundwave. Pirate frequency locked. ${track} by ${artist}. No strings attached.`,
];

export default function SznxRadioPlayer() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAuthed = !!user && user !== false;
  const [visible, setVisible] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [tracks, setTracks] = useState([]);
  const [queue, setQueue] = useState([]);
  const [idx, setIdx] = useState(0);
  const [listeners, setListeners] = useState(2674);
  const [startedAt, setStartedAt] = useState(null);
  const [activeMs, setActiveMs] = useState(0); // cumulative ACTIVE listening time
  const [sznxMeter, setSznxMeter] = useState(0);
  const [jammed, setJammed] = useState(false);
  const [sznCreditedTotal, setSznCreditedTotal] = useState(0);
  const timeoutRef = useRef(null);
  const audioRef = useRef(null);
  const lastPingAtRef = useRef(0);

  // Load tracks
  useEffect(() => {
    Promise.all([api.get("/content/shugify"), api.get("/content/dj-vault")])
      .then(([s, d]) => {
        const shug = (s.data?.tracks || []).map((t) => ({
          id: t.id, title: t.title, artist: t.artist,
          audio_url: t.audio_url, link: t.link, src: "shugify",
        }));
        const mixes = (d.data?.mixes || []).map((m) => ({
          id: m.id, title: m.title, artist: "DJ Soundwave",
          audio_url: m.audio_url, link: m.link, src: "dj-vault",
        }));
        const all = [...shug, ...mixes];
        setTracks(all);
        setQueue(shuffle(all));
      }).catch(() => {});
  }, []);

  // Listener ticker (clamped ≥ 2600 so we never undershoot the launch number)
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      setListeners((n) => Math.max(2600, n + Math.floor(Math.random() * 5) - 1));
    }, 3000 + Math.random() * 3000);
    return () => clearInterval(t);
  }, [playing]);

  // SZNX pay meter (1 SZN / 10 min of ACTIVE listening — paused time doesn't accrue)
  // For authed users, also credit real SZN via /sznx/radio-ping every RADIO_PING_MS.
  // For anon users, trigger the 15-min Jammer.
  useEffect(() => {
    if (!playing || !startedAt) return;
    const t = setInterval(async () => {
      const delta = Date.now() - startedAt;
      const totalMs = activeMs + delta;
      const mins = totalMs / 60_000;
      setSznxMeter(mins / 10);
      // Jammer check — anon users only
      if (!isAuthed && totalMs >= FREE_TIER_MS && !jammed) {
        setJammed(true);
        setPlaying(false);
        if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
        clearTimeout(timeoutRef.current);
        return;
      }
      // Credit check — authed only, debounced
      if (isAuthed && totalMs - lastPingAtRef.current >= RADIO_PING_MS) {
        lastPingAtRef.current = totalMs;
        const track = queue[idx % Math.max(1, queue.length)];
        try {
          const { data } = await api.post("/sznx/radio-ping", {
            track_id: track?.id,
            track_title: track?.title,
            track_artist: track?.artist,
          });
          if (data.credited > 0) {
            setSznCreditedTotal((n) => n + data.credited);
            window.dispatchEvent(new Event("sznx:ticker"));
            toast.success(`+${data.credited} SZN credited · Listen-to-Earn`);
          } else if (data.reason === "DAILY_CAP_REACHED") {
            toast("Daily cap reached · come back tomorrow, mzito", { icon: "✓" });
          }
        } catch (e) {
          // 429 cooldown is expected on race conditions — stay silent
          const status = e?.response?.status;
          if (status && status !== 429) {
            // swallow; radio-ping failures shouldn't interrupt playback
          }
        }
      }
    }, 1000);
    return () => clearInterval(t);
  }, [playing, startedAt, activeMs, isAuthed, jammed, queue, idx]);

  const speak = useCallback((text) => {
    if (muted) return;
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.pitch = 0.1;
      u.rate = 0.85;
      u.volume = 0.9;
      const voices = window.speechSynthesis.getVoices();
      const pick =
        voices.find((v) => /google us english/i.test(v.name)) ||
        voices.find((v) => /google/i.test(v.name) && v.lang?.startsWith("en")) ||
        voices.find((v) => v.lang?.startsWith("en")) ||
        voices[0];
      if (pick) u.voice = pick;
      window.speechSynthesis.speak(u);
    } catch {}
  }, [muted]);

  const announceAndAdvance = useCallback(() => {
    if (!queue.length) return;
    const track = queue[idx % queue.length];
    const line = DJ_LINES[Math.floor(Math.random() * DJ_LINES.length)];
    speak(line(track.title, track.artist));
    // Schedule next advance
    clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setIdx((i) => i + 1);
    }, ANNOUNCE_DURATION + TRACK_DURATION);
  }, [queue, idx, speak]);

  // When playing or index changes, trigger announcement + real-audio playback if available
  useEffect(() => {
    if (!playing) return;
    const track = queue[idx % Math.max(1, queue.length)];
    // Real audio first — if the track has an MP3/stream URL, play it and skip the fake timer
    if (track?.audio_url && audioRef.current) {
      try {
        audioRef.current.src = track.audio_url;
        audioRef.current.muted = muted;
        audioRef.current.play().catch(() => {});
      } catch {}
      // Light DJ intro, then real audio carries the session
      if (!muted) speak(`Now spinning: ${track.title}, by ${track.artist}. Frequency 2674.`);
      return () => {};
    }
    // Otherwise, speech-synthesis DJ announcements (no audio_url attached yet)
    announceAndAdvance();
    return () => clearTimeout(timeoutRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, idx, queue.length]);

  const current = queue[idx % Math.max(1, queue.length)] || null;
  const upNext = useMemo(() => {
    if (!queue.length) return [];
    return Array.from({ length: 5 }, (_, i) => queue[(idx + i + 1) % queue.length]);
  }, [queue, idx]);

  const broadcast = () => {
    setVisible(true);
    setPlaying(true);
    setStartedAt(Date.now());
    toast.success("SZNX Radio · BROADCASTING WORLDWIDE");
  };

  const togglePlay = () => {
    if (!playing) {
      // resume: reset the current window's clock
      setStartedAt(Date.now());
      setPlaying(true);
      if (audioRef.current && audioRef.current.src) audioRef.current.play().catch(() => {});
    } else {
      // pause: fold this window into cumulative active time
      if (startedAt) setActiveMs((ms) => ms + (Date.now() - startedAt));
      setStartedAt(null);
      setPlaying(false);
      if (audioRef.current) audioRef.current.pause();
      if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
      clearTimeout(timeoutRef.current);
    }
  };

  const skip = () => {
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
    if (audioRef.current) { audioRef.current.pause(); audioRef.current.currentTime = 0; }
    clearTimeout(timeoutRef.current);
    setIdx((i) => i + 1);
  };

  const reshuffle = () => {
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
    clearTimeout(timeoutRef.current);
    setQueue(shuffle(tracks));
    setIdx(0);
    toast("Rotation reshuffled", { icon: "⇌" });
  };

  const share = async () => {
    const url = `${window.location.origin}/?radio=live`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "SZNX Radio · Frequency 2674", text: `Locked in to SZNX Radio · ${current?.title || "live signal"}`, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Stream link copied");
      }
    } catch {}
  };

  const close = () => {
    setPlaying(false);
    setVisible(false);
    setStartedAt(null);
    setActiveMs(0);
    setSznxMeter(0);
    setJammed(false);
    setSznCreditedTotal(0);
    lastPingAtRef.current = 0;
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
    clearTimeout(timeoutRef.current);
  };

  const upgradeCta = () => {
    navigate(isAuthed ? "/plans" : "/register");
  };

  if (!visible) {
    return (
      <button
        onClick={broadcast}
        className="fixed bottom-20 right-4 z-[80] flex items-center gap-2 rounded-full bg-[#22C55E] hover:bg-[#22C55E]/90 text-black px-4 py-2.5 font-mono text-[10px] uppercase tracking-widest shadow-xl shadow-[#22C55E]/30"
        data-testid="sznx-radio-launcher"
      >
        <Radio size={14} />
        <span>▶ Broadcast SZNX</span>
      </button>
    );
  }

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-[80] border-t border-[#22C55E]/25 bg-black/95 backdrop-blur-md overflow-hidden"
      data-testid="sznx-radio-player"
    >
      {/* Real audio element — plays when current track has an audio_url */}
      <audio
        ref={audioRef}
        preload="none"
        onEnded={() => setIdx((i) => i + 1)}
        data-testid="sznx-radio-audio"
      />

      {/* Collapsed shoulder */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-10 py-3 flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-md grid place-items-center bg-[#22C55E]/15 border border-[#22C55E]/40 shrink-0">
            <Radio size={16} className={playing ? "text-[#22C55E] animate-pulse" : "text-[#22C55E]/60"} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-[#22C55E] font-bold">
              <span className={`w-1.5 h-1.5 rounded-full ${playing ? "bg-[#E50914] animate-ping" : "bg-white/30"}`} />
              SZNX Radio · Freq 2674 {playing ? "· LIVE" : "· PAUSED"}
            </div>
            <div className="flex items-center gap-2 mt-0.5 min-w-0" data-testid="sznx-radio-now-playing">
              <span className="font-display font-bold text-sm truncate text-white">
                {current?.title || "Searching the signal…"}
              </span>
              <span className="text-xs text-[#B3B3B3] truncate">· {current?.artist || "—"}</span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={togglePlay}
            className="w-10 h-10 rounded-full bg-white hover:bg-white/90 text-black grid place-items-center"
            data-testid="sznx-radio-play"
            title={playing ? "Pause" : "Play"}
          >
            {playing ? <Pause size={16} fill="black" /> : <Play size={16} fill="black" />}
          </button>
          <button onClick={skip} className="w-9 h-9 rounded-md hover:bg-white/10 text-white grid place-items-center" data-testid="sznx-radio-skip" title="Next track">
            <SkipForward size={16} />
          </button>
          <button onClick={reshuffle} className="w-9 h-9 rounded-md hover:bg-white/10 text-white grid place-items-center" data-testid="sznx-radio-shuffle" title="Reshuffle rotation">
            <Shuffle size={16} />
          </button>
          <button onClick={() => { setMuted((m) => { const next = !m; if (audioRef.current) audioRef.current.muted = next; return next; }); }} className="w-9 h-9 rounded-md hover:bg-white/10 text-white grid place-items-center" data-testid="sznx-radio-mute" title={muted ? "Unmute DJ" : "Mute DJ"}>
            {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          {current?.link && !current?.audio_url && (
            <a
              href={current.link}
              target="_blank"
              rel="noreferrer"
              className="hidden md:inline-flex items-center gap-1.5 h-9 px-3 rounded-md bg-[#22C55E]/15 border border-[#22C55E]/40 hover:bg-[#22C55E]/25 text-[#22C55E] font-mono text-[10px] uppercase tracking-widest"
              data-testid="sznx-radio-distro-link"
              title="Listen on Spotify / Apple / Tidal (distro link)"
            >
              <Radio size={12} /> Listen · Distro
            </a>
          )}
          <button onClick={share} className="w-9 h-9 rounded-md hover:bg-white/10 text-white grid place-items-center" data-testid="sznx-radio-share" title="Share stream">
            <Share2 size={16} />
          </button>
          <button onClick={() => setCollapsed((c) => !c)} className="w-9 h-9 rounded-md hover:bg-white/10 text-white/60 grid place-items-center" title={collapsed ? "Expand" : "Collapse"}>
            {collapsed ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          <button onClick={close} className="w-9 h-9 rounded-md hover:bg-white/10 text-white/60 grid place-items-center" data-testid="sznx-radio-close" title="Close">
            <X size={16} />
          </button>
        </div>

        {/* Meters */}
        <div className="hidden md:flex items-center gap-4 text-[10px] uppercase tracking-widest font-mono">
          <div className="flex flex-col items-end" data-testid="sznx-radio-listeners">
            <span className="text-[#B3B3B3]">Listeners</span>
            <span className="text-white tabular-nums">{listeners.toLocaleString()}</span>
          </div>
          <div className="flex flex-col items-end" data-testid="sznx-radio-meter">
            <span className="text-[#B3B3B3]">SZNX Meter</span>
            <span className="text-[#22C55E] tabular-nums">+{sznxMeter.toFixed(4)}</span>
          </div>
          {isAuthed && sznCreditedTotal > 0 && (
            <div className="flex flex-col items-end" data-testid="sznx-radio-credited">
              <span className="text-[#B3B3B3]">Credited</span>
              <span className="text-[#F5C518] tabular-nums">+{sznCreditedTotal} SZN</span>
            </div>
          )}
          {!isAuthed && (
            <div className="flex flex-col items-end" data-testid="sznx-radio-free-timer">
              <span className="text-[#B3B3B3]">Free Window</span>
              <span className="text-[#E50914] tabular-nums">
                {Math.max(0, Math.floor((FREE_TIER_MS - (activeMs + (startedAt ? Date.now() - startedAt : 0))) / 1000))}s
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Rotation preview */}
      {!collapsed && upNext.length > 0 && (
        <div className="border-t border-white/5 bg-black/60">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-10 py-2 flex items-center gap-3 overflow-x-auto" data-testid="sznx-radio-rotation">
            <span className="text-[9px] uppercase tracking-widest font-mono text-[#B3B3B3] shrink-0">Up Next ·</span>
            {upNext.map((t, i) => (
              <div key={`${t.id}-${i}`} className="shrink-0 text-[11px] font-mono whitespace-nowrap text-white/70">
                <span className="text-[#22C55E] mr-1">{i + 1}.</span>
                {t.title}
                <span className="text-white/40"> · {t.artist}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Signal Jammer — anon users after 15 min */}
      {jammed && (
        <div
          className="absolute inset-0 bg-black/92 backdrop-blur-sm grid place-items-center p-4"
          data-testid="sznx-signal-lock"
        >
          <div className="rounded-xl border border-[#E50914]/50 bg-gradient-to-b from-[#2a0708] to-[#050505] p-8 max-w-md w-full text-center">
            <Lock className="w-10 h-10 text-[#E50914] mx-auto mb-4 animate-pulse" />
            <div className="text-[10px] uppercase tracking-[0.3em] text-[#E50914] font-bold">SIGNAL SEVERED</div>
            <h3 className="font-display font-black text-xl tracking-tighter mt-2">Free Window · Expired</h3>
            <p className="text-xs text-[#B3B3B3] mt-3 leading-relaxed font-mono">
              15:00 of unencrypted broadcast consumed. The full frequency requires clearance — and pays you SZN while you listen.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2 text-[10px] font-mono">
              <div className="rounded border border-white/10 bg-black/40 p-2">
                <span className="text-white/50 block">Free Tier</span>
                <span className="text-white">15 min · no credits</span>
              </div>
              <div className="rounded border border-[#22C55E]/40 bg-[#22C55E]/10 p-2">
                <span className="text-[#22C55E] block">Sovereign</span>
                <span className="text-white">Unlimited · +SZN</span>
              </div>
            </div>
            <button
              onClick={upgradeCta}
              className="mt-5 w-full h-11 rounded-md bg-[#E50914] hover:bg-[#E50914]/90 text-white font-mono uppercase tracking-widest text-[11px] flex items-center justify-center gap-2"
              data-testid="sznx-signal-upgrade"
            >
              <Zap size={14} /> {isAuthed ? "Upgrade Tier" : "Sign Up · Restore Signal"}
            </button>
            <button
              onClick={close}
              className="mt-2 w-full h-9 rounded-md hover:bg-white/5 text-white/50 text-[10px] font-mono uppercase tracking-widest"
              data-testid="sznx-signal-dismiss"
            >
              Close Broadcast
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
