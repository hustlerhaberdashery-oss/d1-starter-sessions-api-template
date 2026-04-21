import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Crown, Activity } from "lucide-react";

/**
 * LandingT1000Ribbon — "Liquid metal" ribbon on the landing hero.
 * Fetches the current leaderboard top + DFX reconciliation pulse.
 * - Leader handle morphs into the ribbon text
 * - Chrome sheen animates continuously
 * - AUM stability dot: green (RECONCILED) / amber (drifting past next_reconcile_at)
 */
export default function LandingT1000Ribbon() {
  const [leader, setLeader] = useState(null);
  const [reconciliation, setReconciliation] = useState(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const load = () => {
      api.get("/anorak/leaderboard").then((r) => {
        const rows = r.data?.leaderboard || [];
        setLeader(rows[0] || null);
      }).catch(() => {});
      api.get("/dfx/reconciliation").then((r) => setReconciliation(r.data)).catch(() => {});
    };
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const nextReconcile = reconciliation ? new Date(reconciliation.next_reconcile_at).getTime() : null;
  const secondsToReconcile = nextReconcile ? Math.max(0, Math.floor((nextReconcile - now) / 1000)) : null;
  const mm = secondsToReconcile !== null ? String(Math.floor(secondsToReconcile / 60)).padStart(2, "0") : "--";
  const ss = secondsToReconcile !== null ? String(secondsToReconcile % 60).padStart(2, "0") : "--";
  const stable = reconciliation?.status === "RECONCILED";

  return (
    <div
      className="relative w-full border-y border-white/5 bg-black overflow-hidden"
      data-testid="landing-t1000-ribbon"
    >
      {/* Chrome sweep */}
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute top-0 bottom-0 w-1/3 animate-[chromesweep_7s_linear_infinite]"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(156,194,216,0.08) 30%, rgba(255,255,255,0.14) 50%, rgba(156,194,216,0.08) 70%, transparent 100%)",
          }}
        />
      </div>
      <style>{`
        @keyframes chromesweep {
          0% { transform: translateX(-120%); }
          100% { transform: translateX(420%); }
        }
      `}</style>

      <div className="relative mx-auto max-w-[1440px] w-full px-4 sm:px-10 py-3 flex items-center gap-4 flex-wrap font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.3em]">
        {/* T-1000 identity + leader */}
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[#9CC2D8]">T-1000 // MIMETIC</span>
          <span className="text-white/30">›</span>
          <Crown size={12} className="text-[#F5C518] shrink-0" />
          {leader ? (
            <span className="text-white truncate" data-testid="ribbon-leader-handle">
              THRONE · <span className="text-[#F5C518]">{leader.handle}</span>
              <span className="text-white/50"> &nbsp;·&nbsp; {leader.total_szn} SZN &nbsp;·&nbsp; {leader.anorak_keys} KEYS</span>
            </span>
          ) : (
            <span className="text-white/60">HUNT OPEN · NO HOLDER</span>
          )}
        </div>

        {/* Divider */}
        <div className="h-3 w-px bg-white/20 hidden sm:block" />

        {/* AUM stability pulse */}
        <div className="flex items-center gap-2 ml-auto">
          <Activity size={12} className={stable ? "text-[#22C55E]" : "text-[#F5C518]"} />
          <span className={stable ? "text-[#22C55E]" : "text-[#F5C518]"} data-testid="ribbon-aum-status">
            AUM · {stable ? "RECONCILED" : "DRIFTING"}
          </span>
          <span className="text-white/50">$15.57B</span>
          <span className="text-white/30 hidden sm:inline">· BTC-L1 · 217,303</span>
          <span className="text-white/50 hidden sm:inline">· NEXT {mm}:{ss}</span>
          {/* pulse dot */}
          <span
            className="relative inline-block w-2 h-2 rounded-full"
            style={{ background: stable ? "#22C55E" : "#F5C518" }}
          >
            <span
              className="absolute inset-0 rounded-full animate-ping"
              style={{ background: stable ? "#22C55E" : "#F5C518", opacity: 0.6 }}
            />
          </span>
        </div>
      </div>
    </div>
  );
}
