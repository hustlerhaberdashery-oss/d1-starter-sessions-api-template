import React from "react";
import { Music, Star } from "lucide-react";

/**
 * <BrongAhafoBlock /> — Spotify embed for the Brong Ahafo Badness album.
 * Magnum opus single-row feature. Plays inside the empire via Spotify's
 * official iframe (no CORS issues, no extra auth).
 */
export default function BrongAhafoBlock() {
  return (
    <section
      id="brong-ahafo"
      className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-12"
      data-testid="brong-ahafo-block"
    >
      <div className="flex items-end justify-between flex-wrap gap-3 mb-5">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#22D3EE] mb-2 inline-flex items-center gap-2">
            <Music size={12} />
            Shugify · Featured Album · Spotify
          </div>
          <h2 className="font-display font-black text-4xl sm:text-5xl tracking-tighter leading-[0.95] text-white">
            Brong Ahafo{" "}
            <span className="text-[#F5C518]">Badness</span>
          </h2>
          <p className="mt-3 text-zinc-400 text-sm max-w-xl">
            The complete sovereign album. Streamed direct from Spotify — every
            play feeds the empire's catalog royalties on the Shugify Masters
            RWA basket.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-[#F5C518]">
          <Star size={11} fill="currentColor" /> Multi-Platinum
        </div>
      </div>

      <div className="rounded-xl overflow-hidden border border-zinc-800 bg-black">
        <iframe
          data-testid="brong-ahafo-spotify"
          title="Brong Ahafo Badness · Spotify"
          style={{ borderRadius: "12px", display: "block" }}
          src="https://open.spotify.com/embed/album/67oad4NIEIIZ2WtsRxbRN4?utm_source=generator&theme=0"
          width="100%"
          height="352"
          frameBorder="0"
          allowFullScreen
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
        />
      </div>

      <div className="mt-3 text-[10px] font-mono uppercase tracking-widest text-zinc-600">
        ▸ Spotify-native player · Shugify Masters basket eligible
      </div>
    </section>
  );
}
