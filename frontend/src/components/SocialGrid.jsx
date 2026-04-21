import React, { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { Heart, Volume2, VolumeX, Play, Pause, Radio, Zap } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

/**
 * SocialGrid — vertical TikTok-style feed mounted on the Dashboard.
 * Each LIKE credits 1 SZN via /api/social/like (shares the I2E 5/day bucket).
 * Keyboard: ↑/↓ advance, M mute, L like. Scroll-snap on mobile.
 */
export default function SocialGrid() {
  const { user } = useAuth();
  const [feed, setFeed] = useState([]);
  const [idx, setIdx] = useState(0);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [liked, setLiked] = useState({}); // { [content_id]: true }
  const videoRefs = useRef({});

  useEffect(() => {
    api.get("/social/feed").then((r) => setFeed(r.data.feed || [])).catch(() => {});
  }, []);

  // Play only the active video, pause the rest
  useEffect(() => {
    Object.entries(videoRefs.current).forEach(([key, el]) => {
      if (!el) return;
      if (Number(key) === idx && !paused) {
        el.play().catch(() => {});
      } else {
        el.pause();
      }
    });
  }, [idx, paused, feed]);

  const clamp = (n) => Math.max(0, Math.min(feed.length - 1, n));

  const like = async (video) => {
    if (!user) {
      toast.error("Sign in to mine SZN from likes");
      return;
    }
    if (liked[video.id]) return;
    setLiked((l) => ({ ...l, [video.id]: true }));
    try {
      const { data } = await api.post("/social/like", { content_id: video.id });
      if (data.status === "MINED") {
        toast.success("+1 SZN · mined from Social Grid");
        window.dispatchEvent(new Event("sznx:refresh"));
      } else if (data.status === "ALREADY_MINED") {
        // silent
      } else if (data.status === "CAP_REACHED") {
        toast.message("I2E cap reached · like recorded, no credit");
      }
    } catch {
      setLiked((l) => {
        const next = { ...l };
        delete next[video.id];
        return next;
      });
      toast.error("Could not mine this like");
    }
  };

  // Keyboard
  useEffect(() => {
    const handler = (e) => {
      if (document.activeElement && ["INPUT", "TEXTAREA"].includes(document.activeElement.tagName)) return;
      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        setIdx((i) => clamp(i + 1));
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        setIdx((i) => clamp(i - 1));
      } else if (e.key === "m" || e.key === "M") {
        setMuted((m) => !m);
      } else if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      } else if ((e.key === "l" || e.key === "L") && feed[idx]) {
        like(feed[idx]);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, feed, liked, user]);

  if (!feed.length) {
    return (
      <section className="mx-auto max-w-[1440px] px-4 sm:px-10 pb-8" data-testid="social-grid">
        <div className="text-[10px] uppercase tracking-[0.3em] text-[#0052FF] font-bold mb-2">
          Social Grid · Ghost-Writer Feed
        </div>
        <div className="rounded-xl border border-white/10 bg-[#0A0A0A] p-10 text-center text-white/40 font-mono text-xs">
          Tuning into the signal…
        </div>
      </section>
    );
  }

  const v = feed[idx];

  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-10 pb-10" data-testid="social-grid">
      <div className="flex items-end justify-between flex-wrap gap-4 mb-3">
        <div>
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#0052FF] font-bold">
            Social Grid · Ghost-Writer Feed
          </div>
          <p className="text-xs text-[#B3B3B3] mt-1 max-w-xl">
            Vertical stack, sovereign rotation. Tap the heart to mine <span className="text-[#22C55E] font-bold">+1 SZN</span> per like — caps at the 5/day I2E ceiling.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-[#22C55E]">
          <Radio size={12} className="animate-pulse" /> Signal Strong · {feed.length} clips
        </div>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,360px)_1fr] gap-6">
        {/* PHONE-FRAME FEED */}
        <div className="relative mx-auto w-full max-w-[360px] aspect-[9/16] rounded-2xl overflow-hidden border border-white/10 bg-black shadow-[0_0_48px_rgba(0,82,255,0.15)]">
          {feed.map((vid, i) => (
            <div
              key={vid.id}
              className={`absolute inset-0 transition-opacity duration-300 ${i === idx ? "opacity-100 z-10" : "opacity-0 z-0"}`}
              data-testid={`social-clip-${vid.id}`}
            >
              <video
                ref={(el) => (videoRefs.current[i] = el)}
                src={vid.url}
                poster={vid.poster}
                loop
                playsInline
                muted={muted}
                className="w-full h-full object-cover"
                onClick={() => setPaused((p) => !p)}
              />
              {/* Overlay gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent pointer-events-none" />
              {/* Creator + caption */}
              <div className="absolute bottom-0 left-0 right-16 p-4">
                <div className="font-display font-black text-white text-base">{vid.creator}</div>
                <div className="text-[11px] text-white/85 mt-1 leading-snug line-clamp-3">{vid.caption}</div>
                <div className="mt-2 flex items-center gap-2 text-[9px] font-mono uppercase tracking-widest text-[#CCFF00]">
                  <Zap size={10} /> {vid.mined_sznx} SZN mined · {vid.likes || 0} likes
                </div>
              </div>
              {/* Right-rail actions */}
              <div className="absolute bottom-4 right-3 flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); like(vid); }}
                  className={`w-11 h-11 rounded-full grid place-items-center backdrop-blur transition ${
                    liked[vid.id] ? "bg-[#E50914] text-white" : "bg-black/50 text-white/90 hover:bg-black/70 border border-white/20"
                  }`}
                  aria-label={liked[vid.id] ? "Already mined · liked" : "Like and mine 1 SZN"}
                  data-testid={`social-like-${vid.id}`}
                >
                  <Heart size={18} className={liked[vid.id] ? "fill-white" : ""} />
                </button>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setMuted((m) => !m); }}
                  className="w-11 h-11 rounded-full grid place-items-center bg-black/50 text-white/90 hover:bg-black/70 border border-white/20 backdrop-blur"
                  aria-label={muted ? "Unmute" : "Mute"}
                  data-testid="social-mute"
                >
                  {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                </button>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setPaused((p) => !p); }}
                  className="w-11 h-11 rounded-full grid place-items-center bg-black/50 text-white/90 hover:bg-black/70 border border-white/20 backdrop-blur"
                  aria-label={paused ? "Play" : "Pause"}
                  data-testid="social-playpause"
                >
                  {paused ? <Play size={18} /> : <Pause size={18} />}
                </button>
              </div>
              {/* Progress dots */}
              <div className="absolute top-3 left-3 right-3 flex gap-1">
                {feed.map((_, j) => (
                  <div
                    key={j}
                    className={`flex-1 h-0.5 rounded-full ${j === idx ? "bg-[#CCFF00]" : "bg-white/25"}`}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* UP-NEXT STRIP */}
        <div className="hidden lg:flex flex-col gap-2 min-w-0" data-testid="social-rotation">
          <div className="text-[10px] uppercase tracking-[0.3em] text-white/40 font-mono mb-1">Up Next</div>
          {feed.map((vid, i) => (
            <button
              key={vid.id}
              type="button"
              onClick={() => setIdx(i)}
              className={`flex items-center gap-3 p-2 rounded-lg border text-left transition ${
                i === idx
                  ? "border-[#0052FF]/60 bg-[#0052FF]/10"
                  : "border-white/10 hover:border-white/25 bg-[#0A0A0A]"
              }`}
              data-testid={`social-rotation-${vid.id}`}
            >
              <div className="relative w-16 h-24 rounded overflow-hidden bg-black shrink-0">
                <img src={vid.poster} alt={vid.creator} className="w-full h-full object-cover" loading="lazy" />
                {i === idx && (
                  <div className="absolute inset-0 bg-[#0052FF]/30 grid place-items-center">
                    <Radio size={14} className="text-white animate-pulse" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-display font-bold text-xs truncate">{vid.creator}</div>
                <div className="text-[10px] text-white/60 line-clamp-2 mt-0.5">{vid.caption}</div>
                <div className="mt-1 flex items-center gap-2 text-[9px] font-mono uppercase tracking-widest text-[#CCFF00]">
                  <Zap size={9} /> {vid.mined_sznx} SZN · {vid.likes || 0} ❤
                </div>
              </div>
            </button>
          ))}
          <div className="mt-2 text-[9px] font-mono uppercase tracking-widest text-white/30">
            ↑/↓ advance · L like · M mute · Space play/pause
          </div>
        </div>
      </div>
    </section>
  );
}
