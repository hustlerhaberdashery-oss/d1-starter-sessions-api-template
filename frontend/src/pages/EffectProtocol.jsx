import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, RefreshCw, Radio, TrendingUp, AlertTriangle } from "lucide-react";
import { api } from "@/lib/api";

/**
 * /effect-protocol — read-only mirror of the SZN RWA / Effect Trading DEX.
 *
 * Polls /api/effect/state which proxies the Ghost Node. When the Ghost Node
 * is offline the backend returns a documented fallback so the page still
 * renders a clear "awaiting sync" state instead of an error.
 *
 * Swaps are NOT executed here — this is purely a read-only web mirror.
 * Trading happens on the mobile pod (Ghost Node-connected) or directly on-chain.
 */
export default function EffectProtocol() {
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const load = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const { data } = await api.get("/effect/state");
      setState(data);
    } catch (err) {
      setError(err?.response?.data?.detail || "Mirror unreachable");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 30000); // 30s poll
    return () => clearInterval(id);
  }, []);

  const isFallback = state?.source === "fallback";
  const pools = state?.pools || [];
  const trades = state?.recent_trades || [];

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <div className="sticky top-0 z-30 backdrop-blur-xl bg-black/80 border-b border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 h-14 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-zinc-400 hover:text-white"
            data-testid="effect-back"
          >
            <ArrowLeft size={14} />
            Hustler Haberdashery
          </Link>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#00F0FF]">
            /effect-protocol · read-only mirror
          </div>
          <button
            onClick={load}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full text-[10px] font-mono uppercase tracking-widest font-bold border border-zinc-700 hover:border-[#00F0FF] text-zinc-300 hover:text-[#00F0FF] disabled:opacity-40"
            data-testid="effect-refresh"
          >
            <RefreshCw size={12} className={refreshing ? "animate-spin" : ""} />
            Sync
          </button>
        </div>
      </div>

      <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-10 pb-6" data-testid="effect-hero">
        <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#00F0FF] mb-2 flex items-center gap-2">
          <Radio size={12} className="animate-pulse" />
          {isFallback ? "Awaiting Ghost Node" : "Ghost Node · Live"}
        </div>
        <h1 className="font-display font-black text-4xl sm:text-5xl tracking-tighter text-white">
          Effect Trading Protocol
        </h1>
        <p className="mt-2 text-sm text-zinc-500 max-w-2xl">
          SZN RWA DEX · read-only mirror of pool state and recent fills. Execution lives
          on the Ghost Node and on-chain — this web pod does not custody or sign.
        </p>
      </section>

      {loading && (
        <div className="mx-auto max-w-6xl px-4 sm:px-8 text-sm text-zinc-500 font-mono" data-testid="effect-loading">
          Polling Ghost Node…
        </div>
      )}

      {error && (
        <div className="mx-auto max-w-6xl px-4 sm:px-8" data-testid="effect-error">
          <div className="rounded-xl border border-red-500/40 bg-red-500/5 p-5 text-sm text-red-300 font-mono">
            {error}
          </div>
        </div>
      )}

      {!loading && isFallback && (
        <div className="mx-auto max-w-6xl px-4 sm:px-8 mb-6" data-testid="effect-fallback-banner">
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 flex items-start gap-3">
            <AlertTriangle size={16} className="text-amber-400 flex-shrink-0 mt-0.5" />
            <div className="text-xs font-mono text-amber-300/90 leading-relaxed">
              {state?.notes || "Ghost Node not reachable. Configure ORACLE_BASE on the backend to enable live mirroring."}
            </div>
          </div>
        </div>
      )}

      {!loading && (
        <>
          <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-10" data-testid="effect-pools">
            <div className="flex items-baseline justify-between mb-3 border-b border-zinc-800 pb-2">
              <h2 className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-400">
                Pools · SZN RWA
              </h2>
              <span className="text-[10px] font-mono text-zinc-500">
                {state?.as_of ? new Date(state.as_of).toLocaleTimeString() : "—"}
              </span>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              {pools.map((p) => (
                <div
                  key={p.pair}
                  className="rounded-xl border border-zinc-800 bg-gradient-to-br from-zinc-900/40 to-black p-4"
                  data-testid="effect-pool-card"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-display font-black text-lg tracking-tighter text-white">
                      {p.pair}
                    </div>
                    <span className="text-[9px] font-mono uppercase tracking-widest text-zinc-500">
                      {p.chain}
                    </span>
                  </div>
                  <div className="text-2xl font-mono font-bold text-[#00F0FF]">
                    {p.price ? `$${Number(p.price).toLocaleString(undefined, { maximumFractionDigits: 6 })}` : "—"}
                  </div>
                  <div className="text-[10px] font-mono text-zinc-500 mt-1">
                    TVL ${Number(p.tvl_usd || 0).toLocaleString()}
                  </div>
                </div>
              ))}
              {pools.length === 0 && (
                <div className="col-span-3 text-center text-zinc-500 text-xs font-mono py-8">
                  No pools reported.
                </div>
              )}
            </div>
          </section>

          <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-16" data-testid="effect-trades">
            <div className="flex items-baseline justify-between mb-3 border-b border-zinc-800 pb-2">
              <h2 className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-400 flex items-center gap-2">
                <TrendingUp size={12} />
                Recent Fills
              </h2>
              <span className="text-[10px] font-mono text-zinc-500">Last 20</span>
            </div>
            <div className="rounded-xl border border-zinc-800 divide-y divide-zinc-900">
              {trades.length === 0 && (
                <div className="px-4 py-8 text-center text-zinc-500 text-xs font-mono">
                  No fills yet · Ghost Node has not published trades.
                </div>
              )}
              {trades.map((t, i) => (
                <div
                  key={t.id || i}
                  className="px-4 py-3 flex items-center justify-between gap-4"
                  data-testid="effect-trade-row"
                >
                  <div className="font-mono text-[11px] text-zinc-400">
                    {t.pair || "—"} · {t.side || "swap"}
                  </div>
                  <div className="font-mono text-sm text-[#00F0FF] font-bold">
                    {Number(t.amount || 0).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
