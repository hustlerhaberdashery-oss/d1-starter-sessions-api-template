import React, { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Lock, Unlock, Sparkles, CheckCircle2, AlertTriangle, Send, Loader2 } from "lucide-react";
import { api } from "@/lib/api";

/**
 * /awakening-protocol — Suzerain's 5-Tier comprehension gate.
 *
 * Open-ended attestations graded by Claude Sonnet (SCEPTER persona) on a
 * specificity / depth / personal-claim rubric. Score ≥ 65 = PASS unlocks
 * the tier's privilege. Below = LOOP. Each submission is stored as a
 * permanent attestation in the citizen's awakening record.
 */
const THREAD_KEY = "cerebro_thread_id";

function getThread() {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(THREAD_KEY);
}

export default function AwakeningProtocol() {
  const [params] = useSearchParams();
  const initialTier = parseInt(params.get("tier") || "1", 10);
  const [tiers, setTiers] = useState([]);
  const [status, setStatus] = useState({ tiers_passed: [], attestations: [], unlocks: [] });
  const [activeTier, setActiveTier] = useState(initialTier);
  const [answer, setAnswer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [latest, setLatest] = useState(null);
  const threadId = useMemo(() => getThread(), []);

  useEffect(() => {
    api.get("/awakening/protocol").then((r) => setTiers(r.data.tiers || [])).catch(() => {});
    refreshStatus();
  }, []);

  const refreshStatus = () => {
    const q = threadId ? `?thread_id=${threadId}` : "";
    api.get(`/awakening/status${q}`).then((r) => setStatus(r.data)).catch(() => {});
  };

  const tier = tiers.find((t) => t.id === activeTier) || tiers[0];
  const passed = new Set(status.tiers_passed || []);
  const passedCount = passed.size;

  const submit = async () => {
    if (!tier || answer.trim().length < 20) {
      setLatest({ error: "Attestation too short. The Council requires depth." });
      return;
    }
    setSubmitting(true);
    setLatest(null);
    try {
      const r = await api.post("/awakening/submit", {
        tier: activeTier,
        answer,
        thread_id: threadId,
      });
      setLatest(r.data);
      setAnswer("");
      refreshStatus();
    } catch (err) {
      setLatest({ error: err?.response?.data?.detail || "Grader unreachable." });
    } finally {
      setSubmitting(false);
    }
  };

  if (!tier) {
    return (
      <div className="min-h-screen bg-black text-white grid place-items-center font-mono text-xs uppercase tracking-widest text-zinc-500">
        ▸ Loading curriculum…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-black/90 backdrop-blur border-b border-zinc-800">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 py-3 flex items-center justify-between">
          <Link to="/sovereign-kindle" className="inline-flex items-center gap-2 text-zinc-300 hover:text-[#F5C518]">
            <ArrowLeft size={16} /> <span className="text-[11px] font-mono uppercase tracking-widest">Kindle</span>
          </Link>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518] inline-flex items-center gap-2">
            <Sparkles size={11} /> Awakening Protocol · Decree
          </div>
          <div className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-zinc-400">
            Citizen Status:
            <span className={passedCount === 5 ? "text-[#F5C518]" : "text-zinc-200"}>
              {passedCount}/5 Gates
            </span>
          </div>
        </div>
      </div>

      <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-10 pb-6">
        <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#22D3EE] mb-3">
          ▸ Comprehension Gates · Five Tiers · No Multiple Choice
        </div>
        <h1 className="font-display font-black text-5xl sm:text-6xl tracking-tighter leading-[0.92] mb-3">
          To become a{" "}
          <span className="text-[#F5C518]">Citizen</span>,<br />
          one must first{" "}
          <span className="text-[#22D3EE]">see the strings.</span>
        </h1>
        <p className="text-zinc-400 text-base max-w-2xl">
          The quiz is not a test. It is a mirror. SZNX rewards the moment of
          genuine consciousness — not the performance of it.
        </p>
      </section>

      {/* Tier selector */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2" data-testid="awakening-tier-tabs">
          {tiers.map((t) => {
            const done = passed.has(t.id);
            const active = activeTier === t.id;
            return (
              <button
                key={t.id}
                onClick={() => { setActiveTier(t.id); setLatest(null); }}
                className={`rounded-xl border p-3 text-left transition-all ${
                  active ? "ring-2" : ""
                }`}
                style={{
                  borderColor: active || done ? t.color : "rgb(39,39,42)",
                  backgroundColor: active ? `${t.color}15` : "rgb(9,9,11)",
                  "--tw-ring-color": t.color,
                }}
                data-testid={`awakening-tier-${t.id}`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                    Tier {t.id}
                  </span>
                  {done ? (
                    <Unlock size={11} style={{ color: t.color }} />
                  ) : (
                    <Lock size={11} className="text-zinc-600" />
                  )}
                </div>
                <div className="font-display font-bold text-[13px] leading-tight text-white line-clamp-2">
                  {t.title}
                </div>
                <div className="text-[9px] font-mono uppercase tracking-widest mt-1" style={{ color: t.color }}>
                  → {t.unlock}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Tier content */}
      <section className="mx-auto max-w-3xl px-4 sm:px-8 pb-16">
        <div
          className="rounded-2xl border bg-gradient-to-br from-zinc-900/60 to-black p-6 sm:p-8"
          style={{ borderColor: `${tier.color}55` }}
          data-testid="awakening-active-tier"
        >
          <div className="text-[10px] font-mono uppercase tracking-[0.32em] mb-2" style={{ color: tier.color }}>
            ▸ Tier {tier.id} Gate · {tier.subtitle}
          </div>
          <h2 className="font-display font-black text-3xl sm:text-4xl tracking-tighter text-white">
            {tier.title}
          </h2>
          <div className="mt-2 text-[11px] font-mono uppercase tracking-widest text-zinc-500">
            Unlocks → <span style={{ color: tier.color }}>{tier.unlock}</span>
          </div>

          <div className="mt-6 rounded-lg border border-zinc-800 bg-black/60 p-4">
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-2">
              The Question
            </div>
            <div className="font-display text-lg leading-snug text-white">{tier.question}</div>
            <div className="mt-3 text-[10px] font-mono uppercase tracking-widest" style={{ color: tier.color }}>
              ◆ Mindset target · {tier.mindset}
            </div>
          </div>

          {passed.has(tier.id) ? (
            <div
              className="mt-6 rounded-lg border p-4 inline-flex items-start gap-3"
              style={{ borderColor: `${tier.color}55`, backgroundColor: `${tier.color}10` }}
              data-testid="awakening-already-passed"
            >
              <CheckCircle2 size={18} style={{ color: tier.color }} />
              <div>
                <div className="font-display font-black text-base" style={{ color: tier.color }}>
                  Gate Open · You have already crossed this threshold.
                </div>
                <div className="text-[11px] text-zinc-400 mt-1">
                  {tier.unlock} is active on your citizen record.
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="mt-6">
                <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-2">
                  Your Attestation · 20 character minimum · Stored permanently
                </div>
                <textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  rows={6}
                  placeholder="Answer in your own words. Name names. Identify mechanisms. Speak to your circumstance."
                  className="w-full rounded-lg bg-black/60 border border-zinc-800 p-3 text-sm outline-none focus:border-[#F5C518] placeholder-zinc-600"
                  data-testid="awakening-answer"
                />
                <div className="mt-1 text-[10px] font-mono uppercase tracking-widest text-zinc-600">
                  {answer.length} characters · grading rubric: specificity · depth · personal claim
                </div>
              </div>

              <button
                onClick={submit}
                disabled={submitting || answer.trim().length < 20}
                className="mt-4 inline-flex items-center gap-2 h-12 px-6 rounded-full text-black text-sm font-mono uppercase tracking-widest font-black disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ backgroundColor: tier.color }}
                data-testid="awakening-submit"
              >
                {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                {submitting ? "SCEPTER deliberating…" : "Submit · Face the Mirror"}
              </button>
            </>
          )}

          {/* Verdict */}
          {latest && !latest.error && (
            <div
              className={`mt-6 rounded-lg border p-4 ${
                latest.verdict === "PASS"
                  ? "border-[#22C55E]/50 bg-[#22C55E]/10"
                  : "border-[#F59E0B]/50 bg-[#F59E0B]/10"
              }`}
              data-testid="awakening-verdict"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="font-display font-black text-2xl" style={{ color: latest.verdict === "PASS" ? "#22C55E" : "#F59E0B" }}>
                  {latest.verdict === "PASS" ? "▸ GATE OPEN" : "▸ LOOP · CYCLE BACK"}
                </div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">
                  Score: <span className="text-white font-bold">{latest.score}/100</span>
                </div>
              </div>
              <div className="text-[12px] text-zinc-300 leading-relaxed">{latest.reasoning}</div>
              <div className="mt-3 text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                Sigil assigned · <span className="text-white">{latest.sigil}</span>
              </div>
            </div>
          )}
          {latest?.error && (
            <div className="mt-6 rounded-lg border border-red-500/50 bg-red-500/10 p-4 inline-flex items-start gap-3">
              <AlertTriangle size={16} className="text-red-400" />
              <div className="text-[12px] text-red-300">{latest.error}</div>
            </div>
          )}
        </div>

        {/* Unlocks list */}
        {(status.unlocks || []).length > 0 && (
          <div className="mt-8" data-testid="awakening-unlocks">
            <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] mb-3">
              ◆ Your Active Unlocks · Citizen Record
            </div>
            <div className="flex flex-wrap gap-2">
              {status.unlocks.map((u) => (
                <span
                  key={u}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[#F5C518]/40 bg-[#F5C518]/10 text-[#F5C518] text-[10px] font-mono uppercase tracking-widest font-bold"
                >
                  <Unlock size={10} /> {u}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
