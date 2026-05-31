import React, { useEffect, useState } from "react";
import { Loader2, ArrowUpRight, ArrowDownRight, ExternalLink, RefreshCw } from "lucide-react";

/**
 * <RecentTrades /> — live trades table for the SZNX/WCRO pool on Cronos.
 *
 *   Data source: DexScreener public API
 *      https://api.dexscreener.com/latest/dex/pairs/cronos/{POOL}
 *      https://api.dexscreener.com/latest/dex/tokens/{SZNX}
 *
 *   We poll every 30s. No auth required.
 */
const SZN_POOL = "0xe2461b2Fd7a97c3947FE395Ebf2483Cf8B0027AF";
const SZN_TOKEN = "0x1d6C0448F3d9fE9B070eE9bfF3Ee0eebbfADEFF7";

function fmtAge(ts) {
  if (!ts) return "—";
  const s = Math.max(1, Math.floor((Date.now() - ts) / 1000));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

function fmtUsd(n) {
  if (n == null) return "—";
  const v = Number(n);
  if (!isFinite(v)) return "—";
  if (v >= 1_000_000) return `$${(v / 1_000_000).toFixed(2)}M`;
  if (v >= 1_000) return `$${(v / 1_000).toFixed(2)}K`;
  if (v >= 1) return `$${v.toFixed(2)}`;
  return `$${v.toFixed(4)}`;
}

export default function RecentTrades() {
  const [pair, setPair] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setErr("");
    try {
      const r = await fetch(`https://api.dexscreener.com/latest/dex/pairs/cronos/${SZN_POOL}`);
      const data = await r.json();
      const p = (data && data.pair) || (data && data.pairs && data.pairs[0]);
      if (!p) {
        // Pool not indexed yet — fall back to the token endpoint
        const tr = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${SZN_TOKEN}`);
        const td = await tr.json();
        const fallback = td && td.pairs && td.pairs[0];
        if (!fallback) throw new Error("SZNX pair not indexed on DexScreener yet");
        setPair(fallback);
      } else {
        setPair(p);
      }
    } catch (e) {
      setErr(e.message || "Failed to load trades");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const id = setInterval(load, 30_000);
    return () => clearInterval(id);
  }, []);

  const txns = pair?.txns || {};
  const buy24 = txns.h24?.buys || 0;
  const sell24 = txns.h24?.sells || 0;
  const total24 = buy24 + sell24;
  const buyPct = total24 ? Math.round((buy24 / total24) * 100) : 50;

  const price = pair?.priceUsd ? Number(pair.priceUsd) : null;
  const fdv = pair?.fdv || pair?.marketCap || null;
  const vol24 = pair?.volume?.h24 ?? null;
  const liq = pair?.liquidity?.usd ?? null;
  const change24 = pair?.priceChange?.h24 ?? null;

  return (
    <section className="rounded-xl border border-zinc-800 bg-gradient-to-br from-zinc-950 to-black overflow-hidden" data-testid="recent-trades">
      <div className="flex items-center justify-between px-5 py-3 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518] font-bold">⇄ Live · SZNX/WCRO · Cronos</div>
          {pair && (
            <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
              {pair.dexId} · pair {pair.pairAddress?.slice(0, 6)}…{pair.pairAddress?.slice(-4)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {pair?.url && (
            <a
              href={pair.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-widest text-zinc-400 hover:text-white"
              data-testid="recent-trades-dexscreener"
            >
              DexScreener <ExternalLink size={10} />
            </a>
          )}
          <button
            onClick={load}
            disabled={loading}
            className="text-zinc-500 hover:text-white disabled:opacity-50"
            data-testid="recent-trades-refresh"
          >
            {loading ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
          </button>
        </div>
      </div>

      {err && (
        <div className="px-5 py-6 text-[12px] text-amber-300" data-testid="recent-trades-error">
          {err}
          <div className="mt-1 text-[10px] font-mono uppercase tracking-widest text-zinc-600">
            (Pair populates as soon as it's indexed by DexScreener · usually within minutes of first swap.)
          </div>
        </div>
      )}

      {!err && pair && (
        <div className="grid sm:grid-cols-4 gap-0 border-b border-zinc-800">
          <Stat label="Price" value={price != null ? fmtUsd(price) : "—"} accent="#F5C518" />
          <Stat label="24h Vol" value={fmtUsd(vol24)} accent="#22D3EE" />
          <Stat label="Liquidity" value={fmtUsd(liq)} accent="#A855F7" />
          <Stat
            label="24h Change"
            value={change24 != null ? `${change24 > 0 ? "+" : ""}${Number(change24).toFixed(2)}%` : "—"}
            accent={change24 != null && Number(change24) >= 0 ? "#22C55E" : "#EF4444"}
          />
        </div>
      )}

      {!err && pair && (
        <div className="px-5 py-3 border-b border-zinc-800">
          <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-1.5">24h Tx Flow · {total24} swaps</div>
          <div className="h-2 rounded-full bg-zinc-900 overflow-hidden flex">
            <div className="h-full bg-emerald-500" style={{ width: `${buyPct}%` }} />
            <div className="h-full bg-red-500" style={{ width: `${100 - buyPct}%` }} />
          </div>
          <div className="flex justify-between text-[10px] font-mono uppercase tracking-widest mt-1.5">
            <span className="text-emerald-400">{buy24} buys</span>
            <span className="text-zinc-500">{fdv ? `FDV ${fmtUsd(fdv)}` : ""}</span>
            <span className="text-red-400">{sell24} sells</span>
          </div>
        </div>
      )}

      <div className="px-5 py-4">
        <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-2">Trade Activity Rollup</div>
        <table className="w-full text-[12px]">
          <thead>
            <tr className="text-[9px] font-mono uppercase tracking-widest text-zinc-600 border-b border-zinc-900">
              <th className="text-left py-1.5">Window</th>
              <th className="text-right py-1.5">Buys</th>
              <th className="text-right py-1.5">Sells</th>
              <th className="text-right py-1.5">Vol</th>
              <th className="text-right py-1.5">Δ Price</th>
            </tr>
          </thead>
          <tbody className="font-mono text-zinc-300">
            {[
              { key: "m5",  label: "5m"  },
              { key: "h1",  label: "1h"  },
              { key: "h6",  label: "6h"  },
              { key: "h24", label: "24h" },
            ].map((w) => {
              const t = pair?.txns?.[w.key] || {};
              const v = pair?.volume?.[w.key];
              const c = pair?.priceChange?.[w.key];
              const cNum = c != null ? Number(c) : null;
              return (
                <tr key={w.key} className="border-b border-zinc-900 last:border-0">
                  <td className="py-1.5 text-zinc-500">{w.label}</td>
                  <td className="py-1.5 text-right text-emerald-400">
                    <span className="inline-flex items-center gap-0.5"><ArrowUpRight size={10} />{t.buys ?? 0}</span>
                  </td>
                  <td className="py-1.5 text-right text-red-400">
                    <span className="inline-flex items-center gap-0.5"><ArrowDownRight size={10} />{t.sells ?? 0}</span>
                  </td>
                  <td className="py-1.5 text-right">{fmtUsd(v)}</td>
                  <td className={`py-1.5 text-right ${cNum != null && cNum >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                    {cNum != null ? `${cNum > 0 ? "+" : ""}${cNum.toFixed(2)}%` : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="mt-3 text-[10px] font-mono uppercase tracking-widest text-zinc-600">
          ⛨ Source: DexScreener · auto-refresh 30s · pool {SZN_POOL.slice(0, 8)}…{SZN_POOL.slice(-4)} · age {fmtAge(pair?.pairCreatedAt)}
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value, accent }) {
  return (
    <div className="px-5 py-3 border-r border-zinc-800 last:border-r-0">
      <div className="text-[9px] font-mono uppercase tracking-widest text-zinc-500">{label}</div>
      <div className="font-display font-black text-xl mt-0.5" style={{ color: accent }}>{value}</div>
    </div>
  );
}
