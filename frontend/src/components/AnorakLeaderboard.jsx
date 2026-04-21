import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Trophy, Key } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function AnorakLeaderboard() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]);

  useEffect(() => {
    const load = () => api.get("/anorak/leaderboard").then((r) => setRows(r.data.leaderboard || [])).catch(() => {});
    load();
    const t = setInterval(load, 30000);
    const h = () => load();
    window.addEventListener("anorak:refresh", h);
    return () => {
      clearInterval(t);
      window.removeEventListener("anorak:refresh", h);
    };
  }, []);

  if (!rows.length) return null;

  return (
    <div
      className="rounded-xl border border-[#F5C518]/30 bg-gradient-to-b from-[#0f0c00] to-[#0A0A0A] p-5"
      data-testid="anorak-leaderboard"
    >
      <div className="flex items-center gap-2 mb-4">
        <Trophy size={16} className="text-[#F5C518]" />
        <div className="text-[10px] uppercase tracking-[0.3em] text-[#F5C518] font-bold">
          Sovereign Leaderboard · Top Gunters
        </div>
      </div>
      <div className="space-y-1.5">
        {rows.slice(0, 10).map((r, i) => {
          const mine = r.user_id === user?.id;
          return (
            <div
              key={r.user_id}
              className={`flex items-center justify-between py-2 px-3 rounded-md text-sm ${
                mine ? "bg-[#F5C518]/10 border border-[#F5C518]/30" : "hover:bg-white/5"
              }`}
              data-testid={`leaderboard-row-${i}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`font-display font-black text-sm w-7 text-center ${
                    i === 0 ? "text-[#F5C518]" : i === 1 ? "text-white/80" : i === 2 ? "text-[#B87333]" : "text-white/40"
                  }`}
                >
                  {i + 1}
                </span>
                <span className="font-mono text-xs truncate" style={{ color: mine ? "#F5C518" : "white" }}>
                  {r.handle}
                  {mine && <span className="ml-1 text-[9px] uppercase tracking-widest">· you</span>}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-0.5" title={`${r.anorak_keys} keys`}>
                  {r.anorak_keys > 0 && <Key size={10} className="text-[#22C55E]" />}
                  <span className="font-mono text-[10px] text-[#B3B3B3]">{r.anorak_keys}</span>
                </div>
                <span className="font-mono text-[11px] text-[#22C55E] tabular-nums">{r.total_szn} SZN</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
