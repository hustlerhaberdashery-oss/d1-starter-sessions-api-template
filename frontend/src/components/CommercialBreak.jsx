import React, { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { X, QrCode } from "lucide-react";

/**
 * <CommercialBreak /> — Sovereign interstitial overlay that runs between
 * segments on /cinema and any video surface that opts in.
 *
 * Usage:
 *   const [breakOn, setBreakOn] = useState(false);
 *   <CommercialBreak open={breakOn} onComplete={() => setBreakOn(false)} count={3} />
 *
 * Plays N short commercials sequentially (default 3). Each clip overlays
 * its rotating QR code in the top-right so any phone in the room can
 * scan and land on a sovereign destination (storefront, TikTok, etc.).
 * Skippable after the first 5 seconds of each spot.
 */
export default function CommercialBreak({ open, onComplete, count = 3, seed = 0 }) {
  const [queue, setQueue] = useState([]);
  const [idx, setIdx] = useState(0);
  const [canSkip, setCanSkip] = useState(false);
  const videoRef = useRef(null);
  const BACKEND = (process.env.REACT_APP_BACKEND_URL || "").replace(/\/$/, "");

  useEffect(() => {
    if (!open) return;
    setIdx(0);
    setCanSkip(false);
    api
      .get(`/commercials/queue?count=${count}&seed=${seed}`)
      .then((r) => setQueue(r.data.queue || []))
      .catch(() => {
        // If queue load fails, end the break immediately
        onComplete && onComplete();
      });
  }, [open, count, seed, onComplete]);

  // Enable skip after 5s of each spot
  useEffect(() => {
    if (!open || !queue.length) return;
    setCanSkip(false);
    const t = setTimeout(() => setCanSkip(true), 5000);
    return () => clearTimeout(t);
  }, [idx, open, queue.length]);

  const advance = () => {
    if (idx + 1 >= queue.length) {
      onComplete && onComplete();
    } else {
      setIdx((i) => i + 1);
    }
  };

  if (!open || !queue.length) return null;
  const current = queue[idx];
  if (!current) return null;

  const qrPng = `${BACKEND}${current.qr.png}`;

  return (
    <div
      className="fixed inset-0 z-[200] bg-black flex flex-col"
      data-testid="commercial-break"
    >
      {/* Header band */}
      <div className="flex items-center justify-between px-4 sm:px-8 h-12 border-b border-[#F5C518]/20 bg-black/90 backdrop-blur">
        <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">
          ▸ Sovereign Commercial · {idx + 1} / {queue.length}
        </div>
        <button
          onClick={advance}
          disabled={!canSkip}
          className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-[10px] font-mono uppercase tracking-widest transition-colors ${
            canSkip
              ? "bg-zinc-50 text-black hover:bg-[#F5C518]"
              : "bg-zinc-900 text-zinc-600 cursor-not-allowed"
          }`}
          data-testid="commercial-skip"
        >
          {canSkip ? "Skip ▸" : "Skip in 5s"}
        </button>
      </div>

      {/* Video stage */}
      <div className="relative flex-1 flex items-center justify-center bg-black overflow-hidden">
        <video
          ref={videoRef}
          src={current.video_url}
          poster={current.poster}
          autoPlay
          muted
          playsInline
          onEnded={advance}
          className="max-w-full max-h-full object-contain"
          data-testid="commercial-video"
        />

        {/* QR overlay top-right */}
        <div
          className="absolute top-4 right-4 sm:top-6 sm:right-6 rounded-xl bg-white p-2 sm:p-3 shadow-2xl border-2"
          style={{ borderColor: current.tint }}
          data-testid="commercial-qr"
        >
          <img
            src={qrPng}
            alt={`QR · ${current.qr.label}`}
            className="w-24 h-24 sm:w-32 sm:h-32 block"
          />
          <div className="mt-1.5 px-1 text-[8px] sm:text-[9px] font-mono uppercase tracking-widest text-black text-center leading-tight max-w-[8rem] sm:max-w-[10rem]">
            {current.qr.label}
          </div>
        </div>

        {/* Title overlay bottom */}
        <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-8 bg-gradient-to-t from-black via-black/80 to-transparent">
          <div
            className="text-[10px] font-mono uppercase tracking-[0.3em] mb-1"
            style={{ color: current.tint }}
          >
            {current.subtitle}
          </div>
          <div className="font-display font-black text-2xl sm:text-4xl text-white tracking-tighter mb-2 max-w-3xl">
            {current.title}
          </div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-zinc-300">
            <QrCode size={12} />
            Scan to enter: {current.qr.label}
          </div>
        </div>
      </div>
    </div>
  );
}
