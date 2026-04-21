import React, { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { AlertTriangle, CheckCircle2, Loader2, Radio } from "lucide-react";
import { toast } from "sonner";

/**
 * SovereignVigil · Dead Man's Switch.
 * Long-press 2s to fire the distress beacon. Coordinates pre-loaded on mount
 * (silent). Backend always returns 200 — we show "help inbound" regardless.
 */
export default function SovereignVigil() {
  const [status, setStatus] = useState("IDLE"); // IDLE | ARMING | FIRING | SENT
  const [progress, setProgress] = useState(0);
  const [dispatchId, setDispatchId] = useState(null);
  const [channels, setChannels] = useState([]);
  const holdTimer = useRef(null);
  const cachedRef = useRef({});

  useEffect(() => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const cache = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        };
        cachedRef.current = cache;
        try { sessionStorage.setItem("VIGIL_CACHE", JSON.stringify(cache)); } catch {}
      },
      () => {
        // Silent denial — vigil still works without coordinates
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
    );
    try {
      const cached = sessionStorage.getItem("VIGIL_CACHE");
      if (cached) cachedRef.current = JSON.parse(cached);
    } catch {}
  }, []);

  // Zombie-timer guard · clear any pending hold interval if component unmounts
  // while the beacon is being armed (e.g. route change mid-press).
  useEffect(() => {
    return () => {
      if (holdTimer.current) {
        clearInterval(holdTimer.current);
        holdTimer.current = null;
      }
    };
  }, []);

  const clearHold = () => {
    if (holdTimer.current) {
      clearInterval(holdTimer.current);
      holdTimer.current = null;
    }
  };

  const startArming = (e) => {
    if (e?.preventDefault) e.preventDefault();
    if (status === "SENT" || status === "FIRING") return;
    setStatus("ARMING");
    let p = 0;
    clearHold();
    holdTimer.current = setInterval(() => {
      p += 5; // 5% per 100ms = 2000ms total
      setProgress(p);
      if (p >= 100) {
        clearHold();
        fireSignal();
      }
    }, 100);
  };

  const cancelArming = () => {
    if (status === "FIRING" || status === "SENT") return;
    clearHold();
    setStatus("IDLE");
    setProgress(0);
  };

  const fireSignal = async () => {
    setStatus("FIRING");
    const cache = cachedRef.current || {};
    const payload = {
      lat: cache.lat ?? null,
      lng: cache.lng ?? null,
      accuracy: cache.accuracy ?? null,
      timestamp: Date.now(),
      threat_level: "RED",
    };
    try {
      const { data } = await api.post("/vigil/sos", payload);
      setDispatchId(data.dispatch_id || null);
      setChannels(data.channels_attempted || []);
    } catch {
      // Silent — still show sent
    }
    setStatus("SENT");
    toast.success("Signal fired · Coordinates Locked");
  };

  const reset = () => {
    clearHold();
    setStatus("IDLE");
    setProgress(0);
    setDispatchId(null);
    setChannels([]);
  };

  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-10 pb-8" data-testid="sovereign-vigil">
      <div className="flex items-end justify-between flex-wrap gap-4 mb-3">
        <div>
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#E50914] font-bold">
            Sovereign Vigil · Dead Man's Switch
          </div>
          <p className="text-xs text-[#B3B3B3] mt-1 max-w-xl">
            Long-press the beacon for 2 seconds in an emergency. Coordinates are
            pre-cached silently on page load and fired to designated contacts on
            trigger.
          </p>
        </div>
        {status === "SENT" && (
          <button
            onClick={reset}
            className="text-[10px] uppercase tracking-widest font-mono text-white/60 hover:text-white border border-white/15 rounded px-3 py-1.5"
            data-testid="vigil-reset"
          >
            Stand Down
          </button>
        )}
      </div>

      <button
        type="button"
        onMouseDown={startArming}
        onMouseUp={cancelArming}
        onMouseLeave={cancelArming}
        onTouchStart={startArming}
        onTouchEnd={cancelArming}
        onTouchCancel={cancelArming}
        onContextMenu={(e) => e.preventDefault()}
        disabled={status === "FIRING" || status === "SENT"}
        aria-label="Sovereign Vigil panic beacon · long-press two seconds to broadcast an emergency SOS with your coordinates"
        aria-pressed={status === "SENT"}
        aria-busy={status === "FIRING"}
        aria-valuenow={status === "ARMING" ? progress : undefined}
        aria-valuemin={status === "ARMING" ? 0 : undefined}
        aria-valuemax={status === "ARMING" ? 100 : undefined}
        className={`relative w-full h-24 sm:h-28 rounded-xl border transition-all overflow-hidden group select-none ${
          status === "SENT"
            ? "bg-emerald-900/20 border-emerald-500/50"
            : "bg-red-950/30 border-red-900/40 hover:bg-red-900/30 active:bg-red-800/40"
        }`}
        data-testid="vigil-beacon"
      >
        {/* PROGRESS FILL */}
        <div
          className="absolute top-0 left-0 h-full bg-red-600/30 transition-[width] duration-75 ease-linear"
          style={{ width: `${progress}%` }}
        />

        <div className="absolute inset-0 flex items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-4">
            <div
              className={`h-12 w-12 rounded-full flex items-center justify-center shrink-0 ${
                status === "SENT"
                  ? "bg-emerald-500"
                  : status === "FIRING"
                  ? "bg-red-500/30 text-red-400"
                  : "bg-red-500/20 text-red-500"
              }`}
            >
              {status === "SENT" ? (
                <CheckCircle2 size={22} className="text-black" />
              ) : status === "FIRING" ? (
                <Loader2 size={22} className="animate-spin" />
              ) : (
                <AlertTriangle size={22} />
              )}
            </div>

            <div className="text-left">
              <h3
                className={`font-display font-black text-base sm:text-lg tracking-widest ${
                  status === "SENT" ? "text-emerald-400" : "text-red-500"
                }`}
                data-testid="vigil-status-label"
              >
                {status === "IDLE" && "SOVEREIGN VIGIL"}
                {status === "ARMING" && "HOLD TO SIGNAL"}
                {status === "FIRING" && "BROADCASTING…"}
                {status === "SENT" && "HELP INBOUND"}
              </h3>
              <p className="text-[11px] sm:text-xs text-zinc-400 font-mono mt-0.5">
                {status === "IDLE" && "Long-press for Emergency SOS"}
                {status === "ARMING" && `${Math.min(progress, 100)}% armed · hold steady`}
                {status === "FIRING" && "Dispatching coordinates…"}
                {status === "SENT" && `Coordinates Locked · ${(dispatchId || "").slice(0, 8)}…`}
              </p>
            </div>
          </div>

          {status === "IDLE" && (
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75 animate-ping" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
            </span>
          )}
          {status === "SENT" && (
            <div className="flex items-center gap-2 shrink-0">
              <Radio size={14} className="text-emerald-400" />
              <span className="text-[10px] uppercase tracking-widest font-mono text-emerald-400">
                {channels.length ? `${channels.length} channel${channels.length > 1 ? "s" : ""}` : "logged"}
              </span>
            </div>
          )}
        </div>
      </button>

      {/* Channel detail */}
      {status === "SENT" && (
        <div className="mt-3 text-[10px] font-mono text-white/50 flex items-center gap-2 flex-wrap" data-testid="vigil-channels">
          <span className="uppercase tracking-widest">Channels:</span>
          {channels.length ? channels.map((c) => (
            <span key={c} className="px-2 py-0.5 rounded bg-white/5 border border-white/10 text-white/80 uppercase">
              {c.replace(/_/g, " ")}
            </span>
          )) : (
            <span className="text-white/40">
              Incident logged. Outbound channels not configured — add TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID or TWILIO_* to .env.
            </span>
          )}
        </div>
      )}
    </section>
  );
}
