import React, { useRef, useState } from "react";
import { Play, Pause, ExternalLink, Award, Volume2, VolumeX, Maximize2 } from "lucide-react";

/**
 * <BingeTvAwardsHero /> — Inline player for the First Annual Binge TV
 * Awards Opening Video. Pulls from customer-assets (founder-owned upload)
 * so the awards show plays IN-APP without redirecting to VHX.
 */
const OPENING_VIDEO =
  "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/qvisk47e_The%20binge%20tv%20awards%20OPENING%20VIDEO.mp4";

const FULL_MASTERCUT_URL =
  "https://nfttv.vhx.tv/videos/the-first-annual-binge-stream-tv-awards-4k-01";

export default function BingeTvAwardsHero() {
  const ref = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);

  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) {
      v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const fs = () => {
    const v = ref.current;
    if (!v) return;
    (v.requestFullscreen || v.webkitRequestFullscreen)?.call(v);
  };

  return (
    <section
      className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-10"
      data-testid="binge-tv-awards-hero"
    >
      <div className="rounded-2xl overflow-hidden border border-[#F5C518]/40 bg-gradient-to-br from-black via-zinc-950 to-black shadow-[0_0_80px_-20px_rgba(245,197,24,0.4)]">
        <div className="grid lg:grid-cols-[1fr_360px]">
          {/* Player */}
          <div className="relative aspect-video bg-black">
            <video
              ref={ref}
              src={OPENING_VIDEO}
              muted
              playsInline
              preload="metadata"
              className="absolute inset-0 w-full h-full object-cover"
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onEnded={() => setPlaying(false)}
              data-testid="binge-tv-awards-video"
            />
            {!playing && (
              <button
                onClick={toggle}
                className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-black/70 via-black/20 to-black/40 transition hover:bg-black/30"
                data-testid="binge-tv-awards-play"
              >
                <div className="w-24 h-24 rounded-full bg-[#F5C518] text-black flex items-center justify-center shadow-2xl scale-100 hover:scale-110 transition">
                  <Play size={36} fill="currentColor" className="ml-1.5" />
                </div>
              </button>
            )}
            {/* Floating control bar */}
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
              <div className="inline-flex items-center gap-2 px-3 h-8 rounded-full bg-black/60 backdrop-blur border border-white/10 text-[10px] font-mono uppercase tracking-widest text-white">
                <span className="w-1.5 h-1.5 rounded-full bg-[#F5C518] animate-pulse" /> NFT.TV · First Annual
              </div>
              <div className="inline-flex items-center gap-1">
                <button onClick={toggle} className="w-9 h-9 rounded-full bg-black/60 backdrop-blur border border-white/10 hover:bg-white/10 text-white flex items-center justify-center" title={playing ? "Pause" : "Play"}>
                  {playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
                </button>
                <button onClick={toggleMute} className="w-9 h-9 rounded-full bg-black/60 backdrop-blur border border-white/10 hover:bg-white/10 text-white flex items-center justify-center" title={muted ? "Unmute" : "Mute"}>
                  {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                </button>
                <button onClick={fs} className="w-9 h-9 rounded-full bg-black/60 backdrop-blur border border-white/10 hover:bg-white/10 text-white flex items-center justify-center" title="Fullscreen">
                  <Maximize2 size={13} />
                </button>
              </div>
            </div>
          </div>
          {/* Sidebar copy */}
          <div className="p-7 sm:p-8 flex flex-col justify-center">
            <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] mb-2 flex items-center gap-2">
              <Award size={11} /> Binge TV Awards · 2026
            </div>
            <h2 className="font-display font-black text-3xl sm:text-4xl tracking-tighter text-white leading-[0.95]">
              The First Annual <span className="text-[#F5C518]">Binge TV Awards</span>
            </h2>
            <p className="mt-3 text-[13px] text-zinc-400 leading-relaxed">
              4K mastercut · Music · Power · Sovereignty. Co-produced by NFT.TV
              and the Hustler Haberdashery. Opening cinematic plays in-app
              above. Full ceremony streams off-platform.
            </p>
            <a
              href={FULL_MASTERCUT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full bg-[#F5C518] hover:bg-[#FFD83D] text-black font-mono uppercase tracking-widest text-[11px] font-black"
              data-testid="binge-tv-awards-full"
            >
              Watch Full Mastercut <ExternalLink size={12} />
            </a>
            <div className="mt-3 text-[10px] font-mono uppercase tracking-widest text-zinc-600">
              ⛨ Hosted on NFT.TV · Suzerain co-production
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
