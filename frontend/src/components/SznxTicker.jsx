import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function SznxTicker() {
  const [data, setData] = useState({ balance: 0, daily_earned: 0, daily_cap: 20 });

  const load = async () => {
    try { const { data } = await api.get("/sznx/balance"); setData(data); } catch {}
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
    <div className="flex items-center gap-3 px-3 py-1.5 rounded-md border border-[#29ABE2]/40 bg-[#29ABE2]/10" data-testid="sznx-ticker">
      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#29ABE2]">SZN</span>
      <span className="font-semibold text-sm text-[#29ABE2]" data-testid="sznx-balance">{data.balance}</span>
      <div className="h-2 w-16 bg-white/10 rounded-full overflow-hidden">
        <div className="h-full bg-[#22C55E]" style={{ width: `${pct}%` }} />
      </div>
      <span className="text-[10px] text-[#B3B3B3]" data-testid="sznx-daily">{data.daily_earned}/{data.daily_cap}</span>
    </div>
  );
}
