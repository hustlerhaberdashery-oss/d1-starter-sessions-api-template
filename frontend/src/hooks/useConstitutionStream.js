import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";

/**
 * useConstitutionStream — poll-based "live socket" into the sovereign ledger.
 *
 * - 1-second polling (configurable).
 * - Pauses when `document.hidden` so idle tabs don't burn server cycles.
 * - Exposes prev/next tick so consumers can flash on change.
 * - Zero external deps (no SWR, no socket server) — true Glass House.
 */
export default function useConstitutionStream({ intervalMs = 1500 } = {}) {
  const [data, setData] = useState(null);
  const [prev, setPrev] = useState(null);
  const [error, setError] = useState(null);
  const mounted = useRef(true);
  const timer = useRef(null);

  useEffect(() => {
    mounted.current = true;

    const tick = async () => {
      if (document.hidden) return; // conserve cycles when tab not visible
      try {
        const { data: fresh } = await api.get("/constitution/stats");
        if (!mounted.current) return;
        setData((current) => {
          setPrev(current);
          return fresh;
        });
        setError(null);
      } catch (e) {
        if (mounted.current) setError(e);
      }
    };

    tick(); // immediate first fetch
    timer.current = setInterval(tick, intervalMs);

    const onVis = () => {
      if (!document.hidden) tick();
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      mounted.current = false;
      if (timer.current) clearInterval(timer.current);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [intervalMs]);

  return {
    treasury: data?.treasury_usd ?? 0,
    treasurySznx: data?.treasury_sznx ?? 0,
    sznxCirculating: data?.sznx_circulating ?? 0,
    vassals: data?.vassals ?? 0,
    vassalsActive24h: data?.vassals_active_24h ?? 0,
    verifications: data?.chain_verifications ?? 0,
    lawStatus: data?.lawStatus ?? "DORMANT",
    lastVerify: data?.last_verify ?? null,
    tick: data?.tick ?? 0,
    prevTick: prev?.tick ?? 0,
    isLoading: !data && !error,
    isError: !!error,
    // diff helpers for flash animations
    changed: {
      treasury: prev?.treasury_usd !== data?.treasury_usd,
      vassals: prev?.vassals !== data?.vassals,
      verifications: prev?.chain_verifications !== data?.chain_verifications,
      lawStatus: prev?.lawStatus !== data?.lawStatus,
    },
  };
}
