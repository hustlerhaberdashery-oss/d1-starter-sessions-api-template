import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { ShieldCheck, Bitcoin } from "lucide-react";

export default function BondStrip() {
  const [bond, setBond] = useState(null);
  useEffect(() => { api.get("/sovereign/bond").then(r => setBond(r.data)).catch(()=>{}); }, []);
  if (!bond) return null;
  const billions = (bond.guarantee_usd / 1e9).toFixed(2);
  return (
    <div className="rounded-xl border border-[#F5C518]/30 bg-gradient-to-r from-[#1A1607] via-[#0A0A0A] to-[#0A0A0A] px-5 py-4 flex flex-wrap items-center justify-between gap-4" data-testid="bond-strip">
      <div className="flex items-center gap-4">
        <div className="w-11 h-11 rounded-md bg-[#F5C518]/15 border border-[#F5C518]/40 grid place-items-center">
          <ShieldCheck size={20} className="text-[#F5C518]" />
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#F5C518] font-bold">{bond.title}</div>
          <div className="font-display font-black text-xl tracking-tight mt-0.5">${billions}B Bond <span className="text-[#B3B3B3] font-normal text-sm">underwritten by</span> {bond.underwriter}</div>
        </div>
      </div>
      <div className="flex items-center gap-3 text-[11px] font-mono text-[#B3B3B3]">
        <Bitcoin size={14} className="text-[#F7931A]" />
        <span><span className="text-white">{bond.btc_anchor_units.toLocaleString()}</span> BTC L1 Anchor</span>
        <span className="text-white/15">·</span>
        <span>Chain: {bond.anchor_chain}</span>
      </div>
    </div>
  );
}
