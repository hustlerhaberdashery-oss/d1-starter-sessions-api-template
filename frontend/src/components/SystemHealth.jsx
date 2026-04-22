import React, { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { Activity, CircleAlert } from "lucide-react";

/**
 * SystemHealth — compact federation uptime strip.
 * Polls /api/system/health every 10s. Each bureau gets a colored dot
 * (green = ok, red = down, amber = probing). Hover a dot to see its detail
 * and probe latency. Radical transparency extended to the infra itself.
 */
const BUREAU_ORDER = ["monolith", "vigil", "finance", "social", "constitution", "oracle", "decree"];
const BUREAU_LABELS = {
  monolith: "Switchboard",
  vigil: "Vigil",
  finance: "Finance",
  social: "Social",
  constitution: "Constitution",
  oracle: "Oracle",
  decree: "Decree",
};

export default function SystemHealth({ interval = 10000 }) {
  const [data, setData] = useState(null);
  const [probing, setProbing] = useState(false);
  const timer = useRef(null);

  const tick = async () => {
    setProbing(true);
    try {
      const { data: fresh } = await api.get("/system/health");
      setData(fresh);
    } catch {
      setData({ federation_ok: false, bureaus: {} });
    } finally {
      setProbing(false);
    }
  };

  useEffect(() => {
    tick();
    timer.current = setInterval(tick, interval);
    const onVis = () => { if (!document.hidden) tick(); };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      if (timer.current) clearInterval(timer.current);
      document.removeEventListener("visibilitychange", onVis);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interval]);

  if (!data) return null;

  const bureaus = data.bureaus || {};
  const allOk = data.federation_ok;
  const downCount = BUREAU_ORDER.filter((b) => bureaus[b] && !bureaus[b].ok).length;

  return (
    <section
      className="mx-auto max-w-[1440px] px-4 sm:px-10 pt-4 pb-2"
      data-testid="system-health"
    >
      <div
        className={`rounded-lg border px-4 py-2.5 flex items-center justify-between flex-wrap gap-3 transition-colors ${
          allOk
            ? "border-emerald-500/25 bg-emerald-950/15"
            : "border-red-500/40 bg-red-950/25"
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0">
            {allOk ? (
              <Activity size={12} className="text-emerald-400" />
            ) : (
              <CircleAlert size={12} className="text-red-400 animate-pulse" />
            )}
            <span
              className={`text-[10px] font-mono uppercase tracking-[0.3em] font-bold ${
                allOk ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {allOk ? "Federation · All Systems Nominal" : `Federation · ${downCount} Bureau${downCount !== 1 ? "s" : ""} Down`}
            </span>
          </div>

          {/* Bureau dot strip */}
          <div className="flex items-center gap-2 flex-wrap" data-testid="system-health-dots">
            {BUREAU_ORDER.map((key) => {
              const b = bureaus[key];
              const ok = b?.ok;
              const label = BUREAU_LABELS[key] || key;
              const tip = b
                ? ok
                  ? `${label} · ${b.ms}ms · ${b.note || "ok"}`
                  : `${label} · DOWN · ${b.detail || "unknown fault"}`
                : `${label} · probing…`;
              return (
                <div
                  key={key}
                  title={tip}
                  data-testid={`health-${key}`}
                  className="flex items-center gap-1.5 text-[10px] font-mono text-white/70 hover:text-white cursor-default"
                >
                  <span
                    className={`relative flex h-2 w-2 rounded-full ${
                      ok
                        ? "bg-emerald-500 shadow-[0_0_6px_#10B981]"
                        : b
                        ? "bg-red-500 shadow-[0_0_6px_#EF4444]"
                        : "bg-amber-400 shadow-[0_0_6px_#FACC15] animate-pulse"
                    }`}
                  >
                    {ok && (
                      <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 animate-ping" />
                    )}
                  </span>
                  <span className={`${ok ? "" : b ? "text-red-300" : "text-amber-300"}`}>
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="text-[9px] font-mono uppercase tracking-widest text-white/40 shrink-0">
          {probing ? "probing…" : `${data.probe_ms ?? 0}ms · 10s poll`}
        </div>
      </div>
    </section>
  );
}
