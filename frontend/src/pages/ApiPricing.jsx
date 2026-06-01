import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, Loader2, AlertTriangle, Crown, Code2, Cpu, Mic2, BookOpen,
  Film, ArrowRightLeft, Coins, ExternalLink,
} from "lucide-react";

/**
 * /api-pricing — Public rate card for every metered Sovereign API surface.
 * Reads from GET /api/pricing.
 */
const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL ||
  (typeof window !== "undefined" ? window.location.origin : "");

const CATEGORY_ICON = {
  "Cerebro Council": Cpu,
  "Kindle": BookOpen,
  "Sovereign Vault": Film,
  "DEX": ArrowRightLeft,
};

const CATEGORY_ACCENT = {
  "Cerebro Council": "#F5C518",
  "Kindle": "#FCD34D",
  "Sovereign Vault": "#22D3EE",
  "DEX": "#22C55E",
};

export default function ApiPricing() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${BACKEND_URL}/api/pricing`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.detail || `HTTP ${r.status}`);
        setData(j);
      })
      .catch((e) => setErr(e.message || "Pricing unreachable"))
      .finally(() => setLoading(false));
  }, []);

  // Group plans by category
  const groups = (data?.plans || []).reduce((acc, p) => {
    (acc[p.category] = acc[p.category] || []).push(p);
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <div className="sticky top-0 z-30 backdrop-blur-xl bg-black/80 border-b border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 h-14 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-zinc-400 hover:text-white" data-testid="pricing-back">
            <ArrowLeft size={14} /> Hustler Haberdashery
          </Link>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">/api-pricing · Sovereign Rate Card</div>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500">USD · SZNX</div>
        </div>
      </div>

      {/* HERO */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-12 pb-8" data-testid="pricing-hero">
        <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] mb-2 flex items-center gap-2">
          <Crown size={11} /> Sovereign API · Industry-Aligned Rate Card
        </div>
        <h1 className="font-display font-black text-5xl sm:text-7xl tracking-tighter text-white">
          API <span className="text-[#F5C518]">Pricing</span>
        </h1>
        <p className="mt-3 text-base sm:text-lg text-zinc-400 max-w-2xl leading-relaxed">
          Public, machine-readable rate card for every metered surface — Cerebro Council
          (chat / vision / dispatch), Sovereign Vault streaming, Banned Book narration, and
          the SZN AMM router. Rates anchored to <span className="text-white">OpenAI · Anthropic · ElevenLabs · CloudFront</span>{" "}
          retail benchmarks.
          <span className="block mt-2 text-emerald-400 font-mono uppercase tracking-[0.2em] text-xs">
            ⛨ Founder + Sovereign-tier admins are <span className="text-white">always unmetered</span>. This card applies to external API consumers only.
          </span>
          {data?.sznx_discount_pct && (
            <span className="block mt-1 text-[#F5C518] font-mono uppercase tracking-[0.2em] text-xs">
              Pay in SZNX → save {data.sznx_discount_pct}% · settlement on Cronos mainnet
            </span>
          )}
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-[10px] font-mono uppercase tracking-widest text-zinc-500">
          <code className="px-3 h-7 inline-flex items-center rounded bg-zinc-900 border border-zinc-800 text-zinc-300">GET /api/pricing</code>
          <code className="px-3 h-7 inline-flex items-center rounded bg-zinc-900 border border-zinc-800 text-zinc-300">GET /api/pricing/{`{plan_id}`}</code>
          <code className="px-3 h-7 inline-flex items-center rounded bg-zinc-900 border border-zinc-800 text-zinc-300">GET /api/pricing/quote?plan=...&units=N</code>
        </div>
      </section>

      {loading && (
        <section className="mx-auto max-w-6xl px-4 sm:px-8 py-10 text-center">
          <Loader2 size={28} className="animate-spin text-[#F5C518] mx-auto" />
          <div className="mt-3 text-[11px] font-mono uppercase tracking-widest text-zinc-500">Loading rate card</div>
        </section>
      )}

      {err && (
        <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-6" data-testid="pricing-error">
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 text-red-300 px-4 py-2 text-[12px] inline-flex items-start gap-2">
            <AlertTriangle size={13} className="mt-0.5 shrink-0" /> {err}
          </div>
        </section>
      )}

      {/* PLAN GROUPS */}
      {Object.entries(groups).map(([cat, plans]) => {
        const Icon = CATEGORY_ICON[cat] || Coins;
        const accent = CATEGORY_ACCENT[cat] || "#F5C518";
        return (
          <section key={cat} className="mx-auto max-w-6xl px-4 sm:px-8 pb-10" data-testid={`pricing-cat-${cat.toLowerCase().replace(/\s+/g, "-")}`}>
            <div className="flex items-center gap-3 mb-4 border-b border-zinc-800 pb-3">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: `${accent}22`, color: accent }}>
                <Icon size={18} />
              </div>
              <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tighter text-white">{cat}</h2>
              <span className="ml-auto text-[10px] font-mono uppercase tracking-widest text-zinc-500">{plans.length} plan{plans.length === 1 ? "" : "s"}</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {plans.map((p) => (
                <div key={p.id} className="rounded-xl border border-zinc-800 bg-gradient-to-br from-zinc-950 to-black p-5" style={{ borderColor: `${accent}33` }} data-testid={`pricing-plan-${p.id}`}>
                  <div className="flex items-baseline justify-between mb-1">
                    <div className="font-display font-bold text-lg text-white leading-tight">{p.name}</div>
                    <code className="text-[9px] font-mono text-zinc-500 ml-2">{p.id}</code>
                  </div>
                  <p className="text-[12px] text-zinc-400 mt-1 leading-relaxed">{p.summary}</p>

                  <div className="mt-4 flex items-baseline gap-2 border-t border-zinc-900 pt-4">
                    <div className="font-display font-black text-3xl text-white">
                      ${p.usd_per_unit.toFixed(p.usd_per_unit < 1 ? 2 : 2)}
                    </div>
                    <div className="text-[11px] text-zinc-500">/ {p.unit}</div>
                  </div>
                  {p.sznx_per_unit > 0 && (
                    <div className="text-[10px] font-mono uppercase tracking-widest mt-1" style={{ color: accent }}>
                      or {p.sznx_per_unit} SZNX / {p.unit} · save 20%
                    </div>
                  )}
                  {p.usd_per_unit === 0 && (
                    <div className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 mt-1">
                      Free · public read
                    </div>
                  )}

                  <div className="mt-4 grid grid-cols-2 gap-2 text-[10px] font-mono uppercase tracking-widest">
                    <div className="rounded border border-zinc-800 px-2 py-1.5 bg-black/40">
                      <div className="text-zinc-600">Free Tier</div>
                      <div className="text-zinc-300 mt-0.5 normal-case font-sans tracking-normal text-[11px]">{p.free_tier}</div>
                    </div>
                    <div className="rounded border border-zinc-800 px-2 py-1.5 bg-black/40">
                      <div className="text-zinc-600">Rate Limit</div>
                      <div className="text-zinc-300 mt-0.5 normal-case font-sans tracking-normal text-[11px]">{p.rate_limit}</div>
                    </div>
                  </div>

                  {p.anchors && p.anchors.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-zinc-900">
                      <div className="text-[9px] font-mono uppercase tracking-widest text-zinc-600 mb-1">Industry Anchors</div>
                      <ul className="space-y-0.5 text-[10px] text-zinc-500 leading-relaxed">
                        {p.anchors.map((a, i) => (
                          <li key={i} className="flex gap-1.5">
                            <span style={{ color: accent }}>·</span>
                            <span>{a}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        );
      })}

      {/* DEVELOPER FOOTER */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-16" data-testid="pricing-developer">
        <div className="rounded-2xl border border-zinc-800 bg-gradient-to-br from-zinc-950 via-black to-zinc-950 p-6">
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518] mb-2 flex items-center gap-2">
            <Code2 size={11} /> Developers · How to Pay
          </div>
          <h3 className="font-display font-black text-2xl tracking-tight text-white">
            Settle in USD · or pay in SZNX for the 20% discount.
          </h3>
          <p className="mt-2 text-[12px] text-zinc-400 leading-relaxed max-w-3xl">
            Production keys ship with billing wired to either rail. USD settlement runs through Stripe (when configured);
            SZNX settlement clears directly on Cronos mainnet via the SZN AMM router. Free-tier access is anonymous and
            metered by client IP — no key required.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to="/admirals-bridge"
              className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-[#F5C518] hover:bg-[#FFD83D] text-black font-mono uppercase tracking-widest text-[11px] font-black"
              data-testid="pricing-bridge"
            >
              <Mic2 size={12} /> Bridge into SZNX
            </Link>
            <a
              href="/api/pricing"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 h-11 px-5 rounded-full border border-[#F5C518]/40 text-[#F5C518] hover:bg-[#F5C518]/10 font-mono uppercase tracking-widest text-[11px] font-black"
              data-testid="pricing-raw"
            >
              <Code2 size={12} /> Raw JSON <ExternalLink size={11} />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
