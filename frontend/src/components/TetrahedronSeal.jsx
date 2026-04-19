import React from "react";

/**
 * 3D spinning gold tetrahedron (pure CSS · no three.js).
 * Anchored to the $15.57B war chest.
 */
export default function TetrahedronSeal() {
  return (
    <div className="relative rounded-xl border border-[#F5C518]/30 bg-gradient-to-br from-[#1A1607] via-[#0A0A0A] to-black p-5 min-h-[260px] flex flex-col" data-testid="tetrahedron-seal">
      <div className="text-[10px] uppercase tracking-[0.3em] text-[#F5C518] font-bold">Tetrahedron Seal</div>
      <div className="mt-1 font-display font-bold text-base">$15.57B War Chest</div>

      <div className="relative flex-1 grid place-items-center my-4">
        <div className="tetra-stage">
          <div className="tetra">
            <div className="face f1"/>
            <div className="face f2"/>
            <div className="face f3"/>
            <div className="face f4"/>
          </div>
        </div>
      </div>

      <div className="text-center text-[10px] font-mono text-[#B3B3B3] tracking-widest uppercase">
        Anchor · SZN-2674-858946
      </div>
    </div>
  );
}
