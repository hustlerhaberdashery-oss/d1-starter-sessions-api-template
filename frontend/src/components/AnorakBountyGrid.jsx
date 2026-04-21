import React, { useEffect, useState } from "react";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Lock, CheckCircle2, Key, Skull, Eye, Flame, Send, Tv } from "lucide-react";
import GhostOracleModal from "./GhostOracleModal";

const KEY_COLOR = {
  COPPER: "#B87333",
  JADE: "#22C55E",
  CRYSTAL: "#29ABE2",
};

const BOUNTY_ICON = {
  NINETEEN_EIGHTY_FOUR: Eye,
  LEDGER_OF_KALDUN: CheckCircle2,
  FAHRENHEIT_451: Flame,
  THEY_LIVE: Skull,
  MERCURY_DECREE: Send,
  DIVERGENT: Key,
};

export const ANORAK_EVENT = "anorak:refresh";

export default function AnorakBountyGrid() {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(null);
  const [oracle, setOracle] = useState(false);

  const load = async () => {
    try {
      const { data } = await api.get("/anorak/bounties");
      setData(data);
    } catch (e) {
      // 401 = not authed, stays null
    }
  };

  useEffect(() => {
    load();
    const h = () => load();
    window.addEventListener(ANORAK_EVENT, h);
    return () => window.removeEventListener(ANORAK_EVENT, h);
  }, []);

  const claim = async (b) => {
    setBusy(b.id);
    try {
      const { data: res } = await api.post("/anorak/claim", { bounty_id: b.id });
      toast.success(`${b.key} KEY CLAIMED · +${res.reward_szn} SZN · Unlocked: ${res.unlock}`);
      await load();
      window.dispatchEvent(new Event("sznx:ticker"));
    } catch (e) {
      toast.error(formatApiError(e?.response?.data?.detail));
    } finally {
      setBusy(null);
    }
  };

  if (!data) return null;

  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-10 pb-8" data-testid="anorak-bounty-grid">
      {/* Header + Key inventory */}
      <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
        <div>
          <div className="text-[11px] uppercase tracking-[0.3em] text-[#F5C518] font-bold">
            Anorak Protocol · Gamified Sovereignty
          </div>
          <h3 className="font-display font-black text-2xl tracking-tighter mt-1">
            Dystopian Bounty Grid
          </h3>
          <p className="text-xs text-[#B3B3B3] mt-1">
            Six bounties. Three keys. One Crystal seat at the end of the Hunt.
          </p>
        </div>
        <div className="flex items-center gap-2" data-testid="anorak-key-inventory">
          {["COPPER", "JADE", "CRYSTAL"].map((k) => (
            <div
              key={k}
              className="rounded-md border px-3 py-2 flex items-center gap-2"
              style={{
                borderColor: `${KEY_COLOR[k]}66`,
                background: `${KEY_COLOR[k]}11`,
              }}
              data-testid={`anorak-key-chip-${k.toLowerCase()}`}
            >
              <Key size={14} color={KEY_COLOR[k]} />
              <span className="text-[10px] uppercase tracking-widest font-mono" style={{ color: KEY_COLOR[k] }}>
                {k}
              </span>
              <span className="font-display font-black text-lg" style={{ color: KEY_COLOR[k] }}>
                {data.key_counts?.[k] || 0}
              </span>
            </div>
          ))}
          <div className="rounded-md border border-white/15 bg-white/5 px-3 py-2">
            <div className="text-[10px] uppercase tracking-widest text-[#B3B3B3] font-mono">Bounty SZN</div>
            <div className="font-display font-black text-lg text-white">{data.bounty_szn_earned || 0}</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.bounties.map((b) => {
          const Icon = BOUNTY_ICON[b.id] || Key;
          const pct = Math.min(100, Math.round((b.progress / b.target) * 100));
          const kc = KEY_COLOR[b.key] || "#B3B3B3";
          const isRiddle = b.type === "RIDDLE";
          return (
            <div
              key={b.id}
              className="relative rounded-xl border p-5 overflow-hidden transition-all"
              style={{
                borderColor: b.claimed ? `${kc}66` : "rgba(255,255,255,0.1)",
                background: b.claimed
                  ? `linear-gradient(135deg, ${kc}15 0%, #141414 80%)`
                  : "#141414",
              }}
              data-testid={`anorak-bounty-${b.id}`}
            >
              {/* glow when claimable */}
              {b.claimable && !b.claimed && (
                <div className="absolute inset-0 pointer-events-none" style={{ boxShadow: `inset 0 0 40px ${kc}44` }} />
              )}
              <div className="flex items-start justify-between relative z-[1]">
                <div
                  className="w-11 h-11 rounded-md grid place-items-center"
                  style={{ background: `${kc}22`, border: `1px solid ${kc}55` }}
                >
                  <Icon size={18} color={kc} />
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span
                    className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded border"
                    style={{ borderColor: `${kc}55`, color: kc }}
                  >
                    {b.key} · +{b.reward_szn} SZN
                  </span>
                  {b.claimed && (
                    <span className="flex items-center gap-1 text-[10px] font-mono uppercase tracking-widest text-white/70">
                      <CheckCircle2 size={10} color={kc} /> Claimed
                    </span>
                  )}
                  {b.locked && (
                    <span className="flex items-center gap-1 text-[10px] font-mono uppercase tracking-widest text-white/50">
                      <Lock size={10} /> Locked
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-5 relative z-[1]">
                <div className="font-display font-bold text-lg leading-tight">{b.title}</div>
                <p className="text-xs text-[#B3B3B3] mt-2 leading-relaxed">{b.tagline}</p>
              </div>
              {/* Progress bar */}
              <div className="mt-4 relative z-[1]">
                <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                  <div
                    className="h-full transition-all duration-500"
                    style={{ width: `${pct}%`, background: kc }}
                  />
                </div>
                <div className="mt-1.5 flex justify-between text-[10px] font-mono text-[#B3B3B3]">
                  <span>{b.progress}/{b.target} · {isRiddle ? "Oracle" : b.trigger.replace(/_/g, " ").toLowerCase()}</span>
                  <span style={{ color: kc }}>{b.reward_unlock}</span>
                </div>
              </div>
              {/* Action */}
              <div className="mt-4 relative z-[1]">
                {b.claimed ? (
                  <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-white/60 text-center py-2">
                    · Sealed to Ledger ·
                  </div>
                ) : isRiddle ? (
                  <Button
                    onClick={() => setOracle(true)}
                    disabled={b.locked}
                    className="w-full h-10 rounded-md font-mono uppercase tracking-widest text-[11px]"
                    style={{
                      background: b.locked ? "rgba(255,255,255,0.05)" : kc,
                      color: b.locked ? "#666" : "#000",
                    }}
                    data-testid={`anorak-consult-oracle-${b.id}`}
                  >
                    {b.locked ? `Need ${b.missing_keys?.join(" + ")}` : "Consult the Oracle"}
                  </Button>
                ) : b.claimable ? (
                  <Button
                    onClick={() => claim(b)}
                    disabled={busy === b.id}
                    className="w-full h-10 rounded-md font-mono uppercase tracking-widest text-[11px]"
                    style={{ background: kc, color: "#000" }}
                    data-testid={`anorak-claim-${b.id}`}
                  >
                    {busy === b.id ? "Sealing…" : `Claim ${b.key} Key`}
                  </Button>
                ) : (
                  <div className="text-[11px] font-mono uppercase tracking-[0.2em] text-white/40 text-center py-2">
                    {b.hint}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {oracle && (
        <GhostOracleModal
          onClose={() => setOracle(false)}
          onSolved={async () => {
            setOracle(false);
            await load();
            window.dispatchEvent(new Event("sznx:ticker"));
          }}
        />
      )}
    </section>
  );
}
