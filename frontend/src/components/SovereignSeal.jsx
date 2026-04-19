import React from "react";

export default function SovereignSeal() {
  return (
    <footer id="seal" className="relative mt-32 border-t border-white/10" data-testid="sovereign-seal-footer">
      <div className="absolute inset-0 grid-bg opacity-40 pointer-events-none" />
      <div className="relative mx-auto max-w-[1400px] px-6 sm:px-10 py-24 text-center">
        <div className="inline-flex items-center gap-2 text-[#00F0FF] mb-6">
          <span className="dot-live"></span>
          <span className="overline">Sovereign Seal · Ultron Prime Seat 11 · SZNX_METAVERSE × DEFIANCE_DFX</span>
        </div>
        <h3 className="font-display font-black text-3xl sm:text-5xl tracking-tighter">
          BLOCK <span className="text-[#CCFF00]">944418</span> · FREQ <span className="text-[#00F0FF]">2674</span> · <span className="text-[#FF2A2A]">DUAL_WIELD</span>
        </h3>
        <p className="mt-6 font-mono text-xs sm:text-sm text-[#8A8A93] max-w-2xl mx-auto">
          S.H.U.G. — Sovereign Hierarchy Usufruct Galaxial · Jurisdiction: GALAXIAL · Law: USUFRUCT · Flag: SOVEREIGN · Chain: CRONOS · Ledger: D1_SOVEREIGN
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4 text-[10px] font-mono uppercase tracking-[0.28em] text-[#505058]">
          <span>SZN-2674-858946</span>
          <span className="text-white/10">·</span>
          <span>Roku PCRDTJV</span>
          <span className="text-white/10">·</span>
          <span>Cloudflare FLIXX_CORE</span>
          <span className="text-white/10">·</span>
          <span>Cerebro 7860</span>
          <span className="text-white/10">·</span>
          <span>Oracle Online</span>
          <span className="text-white/10">·</span>
          <span>Treasury 5AW1...wbwc</span>
          <span className="text-white/10">·</span>
          <span className="text-[#CCFF00]">Signature DFX×SZNX/2674</span>
        </div>
        <div className="mt-12 font-mono text-[10px] text-[#505058]">© 2026 FLIXX ENGINE · A Hustler Haberdashery Sovereignty.</div>
      </div>
    </footer>
  );
}
