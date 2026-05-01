import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { Radio } from "lucide-react";

/**
 * Global LIVE NOW ribbon — polls /api/broadcast/state every 20s. Renders nothing
 * when OFFLINE (zero layout shift), renders a red-pulse strip with a trial CTA
 * when the simulcast is hot. The only funnel: Claim SZN → /trial (which
 * attributes ?ref= if present in URL).
 */
export default function SimulcastRibbon() {
  const [state, setState] = useState(null);

  useEffect(() => {
    let alive = true;
    const pull = () =>
      api
        .get("/broadcast/state")
        .then((r) => {
          if (alive) setState(r.data);
        })
        .catch(() => {});
    pull();
    const t = setInterval(pull, 20000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  if (!state || state.status !== "LIVE") return null;
  const refFromUrl =
    new URLSearchParams(typeof window !== "undefined" ? window.location.search : "").get("ref") || "";

  return (
    <div
      className="w-full bg-gradient-to-r from-red-700 via-red-600 to-red-700 text-white border-b border-red-900/50"
      data-testid="simulcast-ribbon"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-10 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full rounded-full bg-white opacity-75 animate-ping" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white" />
          </span>
          <span className="text-[10px] font-mono uppercase tracking-[0.35em] shrink-0">Live Now</span>
          <Radio size={14} className="shrink-0" />
          <span className="text-sm font-bold truncate" data-testid="simulcast-title">
            {state.title || "Singularity · LIVE"}
          </span>
          <span className="hidden md:inline text-[11px] font-mono opacity-80 truncate">
            · {(state.platforms || []).join(" · ")}
          </span>
        </div>
        <Link
          to={refFromUrl ? `/trial?ref=${encodeURIComponent(refFromUrl)}` : "/trial"}
          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black text-white font-mono uppercase tracking-widest text-[10px] font-bold hover:bg-white hover:text-red-700 transition-colors"
          data-testid="simulcast-claim-cta"
        >
          Claim SZN →
        </Link>
      </div>
    </div>
  );
}
