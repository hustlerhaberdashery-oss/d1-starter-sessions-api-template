import React, { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Trophy, Key, Award, Activity } from "lucide-react";

/**
 * /admin/anorak-debug · Live state of the Gamefi mechanic.
 * Admin-only. Surfaces:
 *   - The current vassal's bounty roster, progress %, claimable state, locks
 *   - The Keys held (COPPER / JADE / CRYSTAL)
 *   - Last 20 anorak_events written to MongoDB
 *   - One-click "force-fire test event" so the Suzerain can validate the loop
 *     without manually triggering a Shopify purchase / watch milestone.
 */
export default function AdminAnorakDebug() {
  const [bounties, setBounties] = useState(null);
  const [events, setEvents] = useState([]);
  const [eventType, setEventType] = useState("watch_threshold_met");
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    try {
      const b = await api.get("/anorak/bounties");
      setBounties(b.data);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Bounty load failed");
    }
    try {
      const ev = await api.get("/anorak/debug/events");
      setEvents(ev.data.events || []);
    } catch {
      /* endpoint may not be wired — non-fatal */
    }
  };

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 12000);
    return () => clearInterval(t);
  }, []);

  const fireEvent = async () => {
    setBusy(true);
    try {
      await api.post("/anorak/event", { type: eventType, payload: { source: "admin_debug" } });
      toast.success(`Event fired · ${eventType}`);
      refresh();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Event fire failed");
    } finally {
      setBusy(false);
    }
  };

  const claim = async (bountyId) => {
    setBusy(true);
    try {
      const r = await api.post("/anorak/claim", { bounty_id: bountyId });
      toast.success(`Claimed · +${r.data?.reward_szn || "?"} SZN`);
      refresh();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Claim failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <Navbar />
      <section className="mx-auto max-w-5xl px-6 py-16" data-testid="admin-anorak-debug">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-purple-500/40 bg-purple-500/5 mb-5">
          <Activity size={12} className="text-purple-400" />
          <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-purple-400">
            Anorak Protocol · Live Debug
          </span>
        </div>
        <h1 className="font-display font-black text-4xl tracking-tighter text-white">Gamefi · Bounty State</h1>
        <p className="mt-3 text-zinc-400 text-sm max-w-2xl">
          Every bounty, every key, every progress counter live from MongoDB. Fire test events
          to validate the loop without waiting for real-world triggers.
        </p>

        {/* Summary cards */}
        {bounties && (
          <div className="mt-8 grid sm:grid-cols-3 gap-3">
            <SummaryCard
              icon={<Trophy size={16} />}
              label="Claims"
              value={bounties.claims}
              hint="Total bounties resolved"
            />
            <SummaryCard
              icon={<Award size={16} />}
              label="SZN Earned"
              value={`+${bounties.bounty_szn_earned}`}
              hint="From bounty claims"
              accent="text-emerald-400"
            />
            <SummaryCard
              icon={<Key size={16} />}
              label="Keys Held"
              value={bounties.keys?.join(" · ") || "—"}
              hint={`COPPER ${bounties.key_counts?.COPPER || 0} · JADE ${bounties.key_counts?.JADE || 0} · CRYSTAL ${bounties.key_counts?.CRYSTAL || 0}`}
            />
          </div>
        )}

        {/* Bounty roster */}
        <div className="mt-8 rounded-xl border border-white/10 overflow-hidden">
          <div className="px-4 py-3 bg-zinc-900/40 text-[10px] font-mono uppercase tracking-widest text-zinc-500">
            Bounty Roster
          </div>
          <div className="divide-y divide-white/5">
            {(bounties?.bounties || []).map((b) => (
              <div key={b.id} className="px-4 py-3 flex items-center justify-between gap-4" data-testid={`anorak-bounty-${b.id}`}>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="font-display font-bold text-base text-white truncate">{b.title || b.id}</div>
                    {b.locked && (
                      <span className="text-[9px] font-mono uppercase tracking-widest text-amber-400 border border-amber-500/40 px-1.5 py-0.5 rounded">
                        Locked · need {b.missing_keys?.join(", ")}
                      </span>
                    )}
                    {b.claimed && (
                      <span className="text-[9px] font-mono uppercase tracking-widest text-emerald-400 border border-emerald-500/40 px-1.5 py-0.5 rounded">
                        Claimed
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-mono text-zinc-500">
                    progress {b.progress}/{b.target} · reward +{b.reward_szn} SZN · grants {b.grants_key || "—"}
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full transition-all ${b.claimed ? "bg-emerald-500" : b.locked ? "bg-amber-500" : "bg-purple-500"}`}
                      style={{ width: `${Math.min(100, (b.progress / Math.max(1, b.target)) * 100)}%` }}
                    />
                  </div>
                </div>
                <Button
                  size="sm"
                  disabled={busy || !b.claimable}
                  onClick={() => claim(b.id)}
                  className="shrink-0 bg-purple-500 hover:bg-purple-400 text-black font-mono uppercase tracking-widest text-[10px] font-bold disabled:opacity-30"
                  data-testid={`anorak-claim-${b.id}`}
                >
                  {b.claimed ? "Done" : b.claimable ? "Claim" : "Pending"}
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* Event firehose */}
        <div className="mt-6 rounded-xl border border-white/10 bg-zinc-900/30 p-4">
          <div className="font-display font-bold text-base mb-2">Fire Test Event</div>
          <div className="flex flex-wrap gap-2">
            <select
              value={eventType}
              onChange={(e) => setEventType(e.target.value)}
              className="bg-black/40 border border-white/10 rounded px-3 py-1.5 text-sm font-mono"
              data-testid="anorak-event-type"
            >
              <option value="watch_threshold_met">watch_threshold_met</option>
              <option value="shopify_purchase">shopify_purchase</option>
              <option value="share_signal">share_signal</option>
              <option value="referral_landing">referral_landing</option>
              <option value="treasury_inflow">treasury_inflow</option>
            </select>
            <Button
              onClick={fireEvent}
              disabled={busy}
              className="bg-emerald-500 hover:bg-emerald-400 text-black font-mono uppercase tracking-widest text-[10px] font-bold"
              data-testid="anorak-fire-event-btn"
            >
              Fire
            </Button>
          </div>
          {events.length > 0 && (
            <div className="mt-4 max-h-60 overflow-y-auto space-y-1.5">
              {events.slice(0, 20).map((e, i) => (
                <div key={i} className="text-[11px] font-mono flex justify-between p-2 rounded bg-black/40 border border-white/5">
                  <span className="text-zinc-300">{e.type}</span>
                  <span className="text-zinc-500">{e.at}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function SummaryCard({ icon, label, value, hint, accent = "text-white" }) {
  return (
    <div className="rounded-xl border border-white/10 bg-zinc-900/30 p-4">
      <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-zinc-500">
        {icon} {label}
      </div>
      <div className={`font-display font-black text-3xl mt-1 ${accent}`}>{value}</div>
      <div className="text-[10px] font-mono text-zinc-500 mt-1">{hint}</div>
    </div>
  );
}
