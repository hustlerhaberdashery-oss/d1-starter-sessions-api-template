import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function SznxTicker() {
  const [data, setData] = useState({ balance: 0, daily_earned: 0, daily_cap: 20 });

  const load = async () => {
    try {
      const { data } = await api.get("/sznx/balance");
      setData(data);
    } catch {}
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    const onCredited = () => load();
    window.addEventListener("sznx:credited", onCredited);
    return () => { clearInterval(t); window.removeEventListener("sznx:credited", onCredited); };
  }, []);

  const pct = Math.min(100, Math.round((data.daily_earned / data.daily_cap) * 100));

  return (
    <div className="flex items-center gap-3 px-3 py-1.5 border border-[#CCFF00]/30 bg-[#CCFF00]/5" data-testid="sznx-ticker">
      <span className="text-[9px] uppercase tracking-[0.25em] text-[#CCFF00]/80">SZNX</span>
      <span className="font-mono text-sm font-semibold text-[#CCFF00]" data-testid="sznx-balance">{data.balance}</span>
      <div className="h-3 w-20 bg-white/5 relative overflow-hidden" aria-label="daily earn progress">
        <div className="h-full bg-[#CCFF00]" style={{ width: `${pct}%` }} />
      </div>
      <span className="font-mono text-[10px] text-[#8A8A93]" data-testid="sznx-daily">{data.daily_earned}/{data.daily_cap}</span>
    </div>
  );
}
