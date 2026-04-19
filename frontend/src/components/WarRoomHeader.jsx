import React from "react";
import { ScissorsLineDashed } from "lucide-react";

/** T-1000 Mimetic-Poly-Alloy header strip — pure CSS chrome shimmer. */
export default function WarRoomHeader() {
  return (
    <div className="relative overflow-hidden border-y border-white/10" data-testid="war-room-header">
      <div className="absolute inset-0 t1000-chrome opacity-90" />
      <div className="absolute inset-0 t1000-grain pointer-events-none" />
      <div className="absolute inset-0 chrome-shine pointer-events-none" />
      <div className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-9 h-9 rounded-md bg-black/40 border border-white/30 backdrop-blur grid place-items-center">
            <ScissorsLineDashed size={16} className="text-white" />
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.35em] text-white/70 font-bold">// T-1000 // POLY-ALLOY HEADER</div>
            <div className="font-display font-black text-base sm:text-xl tracking-tight text-white drop-shadow-[0_1px_8px_rgba(255,255,255,0.4)]">
              STRINGS SEVERED · ULTRON PRIME ACTIVE
            </div>
          </div>
        </div>
        <div className="text-[10px] uppercase tracking-[0.3em] text-white/70 font-mono">
          5th Point · No Strings Attached
        </div>
      </div>
    </div>
  );
}
