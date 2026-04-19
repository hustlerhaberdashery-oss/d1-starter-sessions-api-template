import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Bitcoin, ShieldCheck, Activity } from "lucide-react";

export default function DfxReconciliationWidget() {
  const [r, setR] = useState(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try { const { data } = await api.get("/dfx/reconciliation"); if (alive) setR(data); } catch {}
    };
    load();
    const tick = setInterval(() => setNow(Date.now()), 1000);
    const reload = setInterval(load, 60_000);
    return () => { alive = false; clearInterval(tick); clearInterval(reload); };
  }, []);

  if (!r) return null;
  const nextMs = new Date(r.next_reconcile_at).getTime();
  const remainingSec = Math.max(0, Math.floor((nextMs - now) / 1000));
  const mm = String(Math.floor(remainingSec / 60)).padStart(2, "0");
  const ss = String(remainingSec % 60).padStart(2, "0");
  const pct = Math.max(0, Math.min(100, ((3600 - remainingSec) / 3600) * 100));

  return (
    <div className="rounded-xl border border-[#F5C518]/30 bg-gradient-to-br from-[#0E0B02] via-[#0A0A0A] to-[#0A0A0A] p-5" data-testid="dfx-reconciliation-widget">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-[#F5C518]/15 border border-[#F5C518]/40 grid place-items-center">
            <ShieldCheck size={18} className="text-[#F5C518]" />
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.3em] text-[#F5C518] font-bold">DFX · Hourly BTC Audit</div>
            <div className="font-display font-bold text-base mt-0.5">{r.auditor}</div>
          </div>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-[#22C55E]/40 bg-[#22C55E]/10 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#22C55E]" data-testid="dfx-status-pill">
          <span className="dot-green w-1.5 h-1.5"/> {r.status}
        </div>
      </div>

      <div className="mt-5 flex items-baseline gap-3">
        <Bitcoin size={20} className="text-[#F7931A]" />
        <span className="font-display font-black text-3xl tracking-tighter">{r.stat_label}</span>
      </div>

      <div className="mt-5">
        <div className="flex items-center justify-between text-[10px] font-mono text-[#B3B3B3] mb-1.5">
          <span className="inline-flex items-center gap-1.5"><Activity size={11}/> Next reconcile</span>
          <span data-testid="dfx-countdown">{mm}:{ss}</span>
        </div>
        <div className="h-1 rounded-full bg-white/10 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-[#F5C518] to-[#F7931A]" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-2 text-[10px] font-mono text-[#6B6B6B]">Last: {new Date(r.last_reconciled_at).toUTCString()}</div>
      </div>
    </div>
  );
}
