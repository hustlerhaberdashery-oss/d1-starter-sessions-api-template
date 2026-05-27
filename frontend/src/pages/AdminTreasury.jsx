import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, RefreshCw, ShieldAlert, Wallet, ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { api } from "@/lib/api";

/**
 * /admin/treasury — Wise sovereign treasury dashboard
 *
 * Admin-gated. Polls /api/wise/profiles · /balances · /activities · /treasury/summary.
 * Receives webhook-driven inflows automatically via the backend (no client work needed).
 */
export default function AdminTreasury() {
  const [authError, setAuthError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [balances, setBalances] = useState([]);
  const [activities, setActivities] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    setRefreshing(true);
    setAuthError(null);
    try {
      const [p, b, a, s] = await Promise.all([
        api.get("/wise/profiles"),
        api.get("/wise/balances"),
        api.get("/wise/activities?limit=50"),
        api.get("/wise/treasury/summary"),
      ]);
      setProfiles(p.data?.profiles || []);
      setBalances(b.data?.balances || []);
      setActivities(a.data?.activities || []);
      setSummary(s.data);
    } catch (err) {
      const status = err?.response?.status;
      const detail = err?.response?.data?.detail;
      if (status === 401 || status === 403) {
        setAuthError(detail || "Admin sign-in required.");
      } else {
        setAuthError(detail || "Wise upstream error · token may be invalid.");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const totalByCurrency = useMemo(() => {
    const m = {};
    for (const b of balances) {
      const c = b.currency || "?";
      m[c] = (m[c] || 0) + Number(b.amount || 0);
    }
    return m;
  }, [balances]);

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      {/* Header */}
      <div className="sticky top-0 z-30 backdrop-blur-xl bg-black/80 border-b border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 h-14 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-zinc-400 hover:text-white"
            data-testid="treasury-back"
          >
            <ArrowLeft size={14} />
            Hustler Haberdashery
          </Link>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">
            /admin/treasury · Sovereign Rail
          </div>
          <button
            onClick={load}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full text-[10px] font-mono uppercase tracking-widest font-bold border border-zinc-700 hover:border-[#F5C518] text-zinc-300 hover:text-[#F5C518] disabled:opacity-40"
            data-testid="treasury-refresh"
          >
            <RefreshCw size={12} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-10 pb-6" data-testid="treasury-hero">
        <div className="relative rounded-2xl overflow-hidden border border-white/8 bg-gradient-to-br from-zinc-950 to-black">
          {/* Suzerain map · admin chrome */}
          <div
            className="absolute inset-0 opacity-[0.18] pointer-events-none"
            data-testid="treasury-suzerain-chrome"
            style={{
              backgroundImage: "url('https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/b68d153m_SHUG%20SZN%20SUZERAIN%20100.jpeg')",
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/65 to-black/30 pointer-events-none" />
          <div className="relative p-8 md:p-10">
            <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-emerald-400 mb-2">
              Wise · Service Account · Live · Sovereign Cartography
            </div>
            <h1 className="font-display font-black text-4xl sm:text-5xl tracking-tighter text-white">
              Treasury
            </h1>
            <p className="mt-2 text-sm text-zinc-300 max-w-xl">
              Live fiat rail across {profiles.length} sovereign profile{profiles.length === 1 ? "" : "s"}.
              Webhook auto-ingest mirrors USD inflows into the SZNX ledger.
            </p>
          </div>
        </div>
      </section>

      {loading && (
        <div className="mx-auto max-w-6xl px-4 sm:px-8 text-sm text-zinc-500 font-mono" data-testid="treasury-loading">
          Polling Wise upstream…
        </div>
      )}

      {authError && (
        <div className="mx-auto max-w-6xl px-4 sm:px-8 mt-2" data-testid="treasury-auth-error">
          <div className="rounded-xl border border-red-500/40 bg-red-500/5 p-5 flex items-start gap-3">
            <ShieldAlert size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <div className="text-red-300 font-bold text-sm">Access blocked</div>
              <div className="text-xs text-red-300/70 mt-1 font-mono">{authError}</div>
              <Link
                to="/login"
                className="inline-block mt-3 text-[10px] font-mono uppercase tracking-widest text-[#F5C518] hover:underline"
              >
                Sign in as admin →
              </Link>
            </div>
          </div>
        </div>
      )}

      {!authError && !loading && (
        <>
          {/* Top metric row */}
          <section className="mx-auto max-w-6xl px-4 sm:px-8 py-8 grid sm:grid-cols-3 gap-4" data-testid="treasury-metrics">
            <Metric
              label="USD Aggregate"
              value={`$${(summary?.total_usd ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
              accent="#F5C518"
              icon={<Wallet size={18} />}
            />
            <Metric
              label="Currencies"
              value={Object.keys(totalByCurrency).length}
              accent="#22C55E"
              icon={<ArrowDownLeft size={18} />}
            />
            <Metric
              label="Profiles"
              value={profiles.length}
              accent="#4D8BFF"
              icon={<ArrowUpRight size={18} />}
            />
          </section>

          {/* Balances table */}
          <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-10" data-testid="treasury-balances">
            <div className="flex items-baseline justify-between mb-3 border-b border-zinc-800 pb-2">
              <h2 className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-400">
                Balances · By Currency
              </h2>
              <span className="text-[10px] font-mono text-zinc-500">
                Live · Wise v4 standard balances
              </span>
            </div>
            <div className="overflow-hidden rounded-xl border border-zinc-800">
              <table className="w-full text-sm">
                <thead className="bg-zinc-900/60 text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                  <tr>
                    <th className="text-left px-4 py-2.5">Profile</th>
                    <th className="text-left px-4 py-2.5">Currency</th>
                    <th className="text-right px-4 py-2.5">Amount</th>
                  </tr>
                </thead>
                <tbody className="text-zinc-300">
                  {balances.map((b) => (
                    <tr
                      key={b.id || `${b.profile_id}-${b.currency}`}
                      className="border-t border-zinc-800/80 hover:bg-zinc-900/30"
                      data-testid={`treasury-balance-row`}
                    >
                      <td className="px-4 py-2.5 font-mono text-[12px] text-zinc-400">
                        {b.profile_type} · {b.profile_id}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[12px] text-zinc-200">{b.currency}</td>
                      <td className="px-4 py-2.5 text-right font-mono text-[13px] font-bold text-[#F5C518]">
                        {Number(b.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}
                  {balances.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-4 py-6 text-center text-zinc-500 font-mono text-xs">
                        No balances returned · token may lack scope.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Activities */}
          <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-16" data-testid="treasury-activities">
            <div className="flex items-baseline justify-between mb-3 border-b border-zinc-800 pb-2">
              <h2 className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-400">
                Activity Stream · Last 50
              </h2>
              <span className="text-[10px] font-mono text-zinc-500">Sorted newest first</span>
            </div>
            <div className="rounded-xl border border-zinc-800 divide-y divide-zinc-900">
              {activities.length === 0 && (
                <div className="px-4 py-8 text-center text-zinc-500 text-xs font-mono">
                  No recent activity.
                </div>
              )}
              {activities.map((a) => (
                <div
                  key={a.id || a.created_at}
                  className="px-4 py-3 flex items-start justify-between gap-4"
                  data-testid="treasury-activity-row"
                >
                  <div className="min-w-0">
                    <div className="text-sm text-zinc-200 truncate">{a.title || a.type || "Activity"}</div>
                    {a.subtitle && (
                      <div className="text-[11px] text-zinc-500 font-mono mt-0.5 truncate">{a.subtitle}</div>
                    )}
                    <div className="text-[10px] font-mono text-zinc-600 mt-1">
                      {a.created_at} · {a.status || "—"}
                    </div>
                  </div>
                  {a.amount && (
                    <div className="text-right shrink-0">
                      <div className="font-mono font-bold text-[#F5C518] text-sm">
                        {Number(a.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </div>
                      <div className="text-[10px] font-mono text-zinc-500">{a.currency}</div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function Metric({ label, value, accent, icon }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-gradient-to-br from-zinc-900/40 to-black p-5">
      <div className="flex items-center gap-2 mb-2" style={{ color: accent }}>
        {icon}
        <span className="text-[10px] font-mono uppercase tracking-[0.28em]">{label}</span>
      </div>
      <div className="font-display font-black text-3xl text-white tracking-tighter">{value}</div>
    </div>
  );
}
