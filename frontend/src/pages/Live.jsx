import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import SovereignSeal from "@/components/SovereignSeal";
import SimulcastRibbon from "@/components/SimulcastRibbon";
import { api } from "@/lib/api";
import { Radio, ExternalLink, Zap } from "lucide-react";

/**
 * /live · The Broadcast Hijack lobby.
 * Surfaces the live Restream simulcast (when LIVE) alongside the
 * 15-minute Singularity Hook QR that Restream overlays at the cut-to-black
 * moment. Every path leads to /trial → suzerain.online.
 */
export default function Live() {
  const [state, setState] = useState(null);
  useEffect(() => {
    const pull = () => api.get("/broadcast/state").then((r) => setState(r.data)).catch(() => {});
    pull();
    const t = setInterval(pull, 10000);
    return () => clearInterval(t);
  }, []);

  const isLive = state?.status === "LIVE";
  const qrUrl = `${process.env.REACT_APP_BACKEND_URL}/api/qr/singularity.png`;

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <SimulcastRibbon />
      <Navbar />
      <section className="mx-auto max-w-[1440px] px-4 sm:px-10 py-16">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-red-500/40 bg-red-500/10 mb-6">
          <Radio size={12} className="text-red-400" />
          <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-red-400">
            Broadcast Hijack · Simulcast Rail
          </span>
        </div>
        <h1 className="font-display font-black text-5xl md:text-6xl tracking-tighter text-white">
          The Event is the Stream.
        </h1>
        <p className="mt-4 text-zinc-400 max-w-2xl">
          When The Binge TV Awards, Chainflower, and Poet Saav cut to black at the fifteen-minute
          mark, the single QR below funnels the entire audience to the one URL the platform
          algorithms cannot touch.
        </p>

        <div className="mt-10 grid lg:grid-cols-2 gap-6">
          {/* Live stream panel */}
          <div className="rounded-2xl border border-white/10 bg-black overflow-hidden" data-testid="live-stream-panel">
            <div className="aspect-video bg-zinc-900 grid place-items-center relative">
              {isLive && state?.stream_url ? (
                <iframe
                  src={state.stream_url}
                  title={state.title || "Live"}
                  className="absolute inset-0 w-full h-full"
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <div className="text-center px-6">
                  <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500 mb-3">
                    Standing By
                  </div>
                  <div className="font-display font-bold text-2xl text-white mb-2">
                    {state?.title || "Singularity · Standby"}
                  </div>
                  <div className="text-sm text-zinc-500">
                    The simulcast will light this panel the instant Restream fires.
                  </div>
                </div>
              )}
            </div>
            <div className="p-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/5">
              <div className="flex items-center gap-3">
                <span
                  className={`h-2 w-2 rounded-full ${isLive ? "bg-red-500 animate-pulse" : "bg-zinc-600"}`}
                />
                <span className="text-[11px] font-mono uppercase tracking-widest text-zinc-400">
                  {isLive ? "Live · Simulcasting" : "Offline"}
                </span>
                <span className="text-[11px] font-mono text-zinc-500 hidden sm:inline">
                  · {(state?.platforms || []).join(" · ")}
                </span>
              </div>
              <Link
                to="/trial"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500 text-black font-mono uppercase tracking-widest text-[10px] font-bold hover:bg-emerald-400"
                data-testid="live-trial-cta"
              >
                Start Free Trial
              </Link>
            </div>
          </div>

          {/* QR hook panel */}
          <div
            className="rounded-2xl border border-white/10 bg-zinc-900/40 p-8 flex flex-col items-center text-center"
            data-testid="singularity-qr-panel"
          >
            <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518] mb-3">
              15-Minute Singularity Hook
            </div>
            <div className="font-display font-bold text-2xl text-white mb-1">
              Continue watching at suzerain.online
            </div>
            <div className="text-xs text-zinc-500 mb-6 max-w-xs">
              Drop this QR as a Restream overlay at the 15:00 cut-to-black mark. Every viewer
              pivots from YouTube/Twitch/X → one gateway you control.
            </div>
            <div className="rounded-xl bg-white p-4 mb-5">
              <img
                src={qrUrl}
                alt="Singularity Hook QR"
                className="h-48 w-48"
                data-testid="singularity-qr-image"
              />
            </div>
            <a
              href={qrUrl}
              download="singularity-hook.png"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/15 hover:border-white/40 text-white font-mono uppercase tracking-widest text-[10px]"
            >
              <Zap size={12} /> Download Overlay
            </a>
            <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-zinc-600 mt-5">
              Scans resolve to <span className="text-emerald-400">suzerain.online</span>
            </div>
          </div>
        </div>

        <div className="mt-10 rounded-xl border border-white/10 bg-zinc-900/30 p-6 flex items-start gap-4">
          <ExternalLink size={20} className="text-[#F5C518] shrink-0 mt-1" />
          <div>
            <div className="font-display font-bold text-base text-white">
              Roku Channel 858946 · Native Canvas
            </div>
            <div className="text-sm text-zinc-400 mt-1">
              Roku is the one algorithm the Suzerain owns. While the simulcast hijacks X / YouTube
              / Twitch, the Roku drop-zone receives the full uncut broadcast — cited in every
              cut-to-black card.
            </div>
          </div>
        </div>
      </section>
      <SovereignSeal />
    </div>
  );
}
