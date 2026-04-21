import React from "react";
import useConstitutionStream from "@/hooks/useConstitutionStream";
import { Activity, DollarSign, Users, Zap, Radio, Coins, TrendingUp } from "lucide-react";

/**
 * ConstitutionTicker — the Glass House live tape.
 * Mounts at the top of the Dashboard. Streams treasury USD, vassal count,
 * SZN circulating, chain verifications, and the Law I/II trigger state.
 * Pulses red when Law I has fired ($500+) · gold when Law II has fired ($10,001+).
 */
export default function ConstitutionTicker() {
  const s = useConstitutionStream({ intervalMs: 1500 });

  const lawFired = s.lawStatus === "LAW_I_ACTIVE" || s.lawStatus === "LAW_II_ACTIVE";
  const lawII = s.lawStatus === "LAW_II_ACTIVE";

  const containerTone = lawII
    ? "bg-[#F5C518]/15 border-[#F5C518]/60"
    : lawFired
    ? "bg-red-900/25 border-red-500/60"
    : "bg-black/50 border-white/10";

  const lawPill = lawII
    ? "bg-[#F5C518] text-black border-[#F5C518] animate-pulse"
    : lawFired
    ? "bg-red-500 text-white border-red-400 animate-pulse"
    : "bg-[#0A0A0A] text-[#B3B3B3] border-white/10";

  const lawLabel = lawII
    ? "LAW II · CROWN SECURED"
    : lawFired
    ? "LAW I · VASSAL CLEARED"
    : "SYSTEM NORMAL";

  return (
    <div
      className={`w-full border-b backdrop-blur-md transition-colors duration-500 ${containerTone}`}
      data-testid="constitution-ticker"
      aria-label="Sovereign Constitution live ticker"
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-10 py-2.5 flex items-center justify-between gap-4 flex-wrap">
        {/* LEFT · LIVE INDICATOR */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
          </span>
          <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-emerald-400 font-bold">
            Glass House · Live Feed
          </span>
        </div>

        {/* CENTER · THE TAPE */}
        <div className="flex items-center gap-5 sm:gap-8 flex-wrap" data-testid="constitution-ticker-tape">
          <Metric
            icon={<DollarSign size={13} />}
            label="Treasury"
            value={`$${s.treasury.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
            accent={lawFired ? "#F5C518" : "#22C55E"}
            flash={s.changed.treasury}
            testid="ticker-treasury"
          />
          <Metric
            icon={<Users size={13} />}
            label="Vassals"
            value={`${s.vassals.toLocaleString()}`}
            sub={`${s.vassalsActive24h} live · 24h`}
            accent="#29ABE2"
            flash={s.changed.vassals}
            testid="ticker-vassals"
          />
          <Metric
            icon={<Coins size={13} />}
            label="SZN Circ."
            value={s.sznxCirculating.toLocaleString()}
            accent="#CCFF00"
            testid="ticker-sznx"
          />
          <Metric
            icon={<TrendingUp size={13} />}
            label="Verifies"
            value={s.verifications.toLocaleString()}
            accent="#4D8BFF"
            flash={s.changed.verifications}
            testid="ticker-verifies"
          />
        </div>

        {/* RIGHT · LAW STATUS */}
        <div
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-mono uppercase tracking-widest font-bold border transition-colors ${lawPill}`}
          data-testid="ticker-law-status"
          title={`Law I fires ≥ $500 · Law II fires ≥ $10,001 · current: $${s.treasury.toFixed(2)}`}
        >
          {lawFired ? <Zap size={11} className={lawII ? "fill-black" : "fill-white"} /> : <Activity size={11} />}
          {lawLabel}
        </div>
      </div>

      {/* Second line · most recent verify (inflow) */}
      {s.lastVerify && (
        <div
          className="mx-auto max-w-[1440px] px-4 sm:px-10 pb-2 flex items-center gap-2 text-[10px] font-mono text-white/55 overflow-hidden"
          data-testid="ticker-last-verify"
        >
          <Radio size={10} className="text-emerald-400 animate-pulse" />
          <span className="uppercase tracking-widest text-emerald-400/80">Last Inflow</span>
          <span className="text-white/80">+${Number(s.lastVerify.amount_usdc).toFixed(2)} USDC</span>
          <span className="text-white/30">·</span>
          <a
            href={`https://basescan.org/tx/${s.lastVerify.tx_hash}`}
            target="_blank"
            rel="noreferrer"
            className="text-[#4D8BFF] hover:underline truncate"
          >
            {s.lastVerify.tx_hash.slice(0, 10)}…{s.lastVerify.tx_hash.slice(-6)}
          </a>
        </div>
      )}
    </div>
  );
}

function Metric({ icon, label, value, sub, accent = "#CCFF00", flash = false, testid }) {
  return (
    <div
      className={`flex items-center gap-2 transition-transform duration-300 ${flash ? "scale-[1.04]" : "scale-100"}`}
      data-testid={testid}
    >
      <span className="text-white/45">{icon}</span>
      <div className="leading-tight">
        <div className="text-[9px] font-mono uppercase tracking-[0.25em] text-white/45">{label}</div>
        <div
          className={`font-mono font-bold text-sm ${flash ? "animate-[pulse_0.6s_ease-in-out_1]" : ""}`}
          style={{ color: accent }}
        >
          {value}
          {sub && <span className="ml-2 text-[9px] text-white/40 font-normal">{sub}</span>}
        </div>
      </div>
    </div>
  );
}
