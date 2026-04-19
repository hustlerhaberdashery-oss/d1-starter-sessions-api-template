import React from "react";

export default function DfxBanner() {
  return (
    <div className="w-full bg-black border-b border-[#00F0FF]/20 overflow-hidden" data-testid="dfx-banner">
      <div className="relative py-2 font-mono text-[10px] uppercase tracking-[0.3em] text-[#8A8A93]">
        <div className="marquee-track flex gap-12 px-6">
          {Array.from({ length: 3 }).map((_, r) => (
            <div key={r} className="flex items-center gap-12 shrink-0">
              <span><span className="text-[#00F0FF]">●</span> SZNX_METAVERSE <span className="text-white/30">×</span> <span className="text-[#FF2A2A]">DEFIANCE_DFX</span> · Strategic Partnership <span className="text-[#CCFF00]">OPERATIONAL_EXCELLENCE</span></span>
              <span className="text-white/20">//</span>
              <span>MAP_TACTICAL_MARKET_EXPANSION</span>
              <span className="text-white/20">//</span>
              <span>OVERSEE_CITIZEN_RECRUITMENT_DRIVE</span>
              <span className="text-white/20">//</span>
              <span>VALIDATE_FORCE_MULTIPLIED_EXTRACTION</span>
              <span className="text-white/20">//</span>
              <span>Signature: <span className="text-[#CCFF00]">DFX×SZNX/2674</span></span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
