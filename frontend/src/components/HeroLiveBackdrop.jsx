import React, { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";

/**
 * HeroLiveBackdrop · ALWAYS streaming.
 * Replaces the static hero poster with a muted-looping HLS feed pulled from the
 * FLIXX Sovereign FAST channel. Falls back to the poster image only if the
 * stream URL fails to attach (rare). Auto-restarts on stream end so the hero is
 * never dark.
 *
 * Suzerain decree: "Streams should be running at All times."
 */
export default function HeroLiveBackdrop({ fallback }) {
  const videoRef = useRef(null);
  const [streamUrl, setStreamUrl] = useState(null);
  const [failed, setFailed] = useState(false);

  // Resolve the FLIXX Sovereign stream URL from /api/content/iptv on mount.
  useEffect(() => {
    let alive = true;
    api
      .get("/content/iptv")
      .then((r) => {
        if (!alive) return;
        const channels = r.data?.channels || [];
        // Prefer FLIXX Sovereign · fall back to Red Bull TV (high-uptime HLS).
        const sov = channels.find((c) => c.id === "ch-flixx");
        const fallbackChan = channels.find((c) => c.id === "ch-redbull") || channels[0];
        setStreamUrl((sov?.stream) || (fallbackChan?.stream) || null);
      })
      .catch(() => setFailed(true));
    return () => {
      alive = false;
    };
  }, []);

  // Attach the HLS stream once the URL resolves.
  useEffect(() => {
    if (!streamUrl) return;
    const video = videoRef.current;
    if (!video) return;

    let hls = null;
    let cancelled = false;

    const attachNative = () => {
      video.src = streamUrl;
      video.play().catch(() => {});
    };

    const attachHls = async () => {
      // Native HLS (Safari, iOS) — no polyfill needed.
      if (video.canPlayType("application/vnd.apple.mpegurl")) {
        attachNative();
        return;
      }
      // Polyfill via hls.js for Chrome / Firefox / Edge.
      try {
        const mod = await import("hls.js");
        if (cancelled) return;
        const Hls = mod.default || mod;
        if (Hls.isSupported()) {
          hls = new Hls({ enableWorker: true, lowLatencyMode: false });
          hls.loadSource(streamUrl);
          hls.attachMedia(video);
          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            video.play().catch(() => {});
          });
          hls.on(Hls.Events.ERROR, (_evt, data) => {
            if (data?.fatal) {
              // Try to recover once, then surrender to the poster fallback.
              try { hls.recoverMediaError(); } catch { setFailed(true); }
            }
          });
        } else {
          attachNative();
        }
      } catch {
        attachNative();
      }
    };

    attachHls();

    return () => {
      cancelled = true;
      if (hls) {
        try { hls.destroy(); } catch { /* noop */ }
      }
    };
  }, [streamUrl]);

  if (failed || !streamUrl) {
    return (
      <img
        src={fallback}
        alt=""
        className="absolute inset-0 w-full h-full object-cover"
        data-testid="hero-backdrop-fallback"
      />
    );
  }

  return (
    <>
      <video
        ref={videoRef}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        className="absolute inset-0 w-full h-full object-cover"
        poster={fallback}
        data-testid="hero-backdrop-live"
      />
      <div className="absolute top-6 right-6 z-10 inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur border border-red-500/50">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75 animate-ping" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500" />
        </span>
        <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-red-400">
          Live · Sovereign
        </span>
      </div>
    </>
  );
}
