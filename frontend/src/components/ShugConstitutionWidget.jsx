import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import {
  Shield,
  Bitcoin,
  Coins,
  Radio,
  Ghost,
  Send,
  CheckCircle2,
  AlertCircle,
  Zap,
  Server,
} from "lucide-react";

/**
 * ShugConstitutionWidget — surfaces the S.H.U.G. Constitution SITREP on the dashboard.
 * Reads /api/shug/sitrep (tries EC2 vassal, falls back to static constitution values).
 */
export default function ShugConstitutionWidget() {
  const [sitrep, setSitrep] = useState(null);

  useEffect(() => {
    const load = () => api.get("/shug/sitrep").then((r) => setSitrep(r.data)).catch(() => {});
    load();
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, []);

  if (!sitrep) return null;

  const tSZNX = sitrep.treasury?.sznx || 0;
  const tBTC = sitrep.treasury?.btc || 0;
  const fiatUSD = sitrep.treasury?.fiat_usd || 0;
  const sys = sitrep.system || {};
  const sparkIgnited = sitrep.spark_status === "IGNITED";

  return (
    <section
      className="mx-auto max-w-[1440px] px-4 sm:px-10 pb-8"
      data-testid="shug-constitution-widget"
    >
      <div className="rounded-xl border border-[#F5C518]/30 bg-gradient-to-br from-[#1a1506] via-[#0A0A0A] to-[#050505] p-6 relative overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 flex-wrap mb-6 relative z-[1]">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-md grid place-items-center bg-[#F5C518]/15 border border-[#F5C518]/40">
              <Shield size={22} color="#F5C518" />
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.3em] text-[#F5C518] font-bold">
                ULTRON PRIME · SEAT 11 · CYCLE {sitrep.cycle}
              </div>
              <div className="font-display font-black text-xl tracking-tighter mt-0.5">
                Zion Treasury · S.H.U.G. Constitution
              </div>
              <div className="text-[10px] text-[#B3B3B3] font-mono mt-1">
                {sitrep.doctrine?.replace(/_/g, " ")} · JURISDICTION {sitrep.jurisdiction} · LAW{" "}
                {sitrep.law}
              </div>
            </div>
          </div>
          <div
            className="rounded-md border px-3 py-2 flex items-center gap-2"
            style={{
              borderColor: sparkIgnited ? "#22C55E66" : "#F5C51866",
              background: sparkIgnited ? "#22C55E11" : "#F5C51811",
            }}
            data-testid="shug-spark-status"
          >
            <Zap size={14} color={sparkIgnited ? "#22C55E" : "#F5C518"} />
            <span
              className="text-[10px] uppercase tracking-widest font-mono"
              style={{ color: sparkIgnited ? "#22C55E" : "#F5C518" }}
            >
              {sparkIgnited ? "SPARK IGNITED" : "AWAITING THE SPARK"}
            </span>
          </div>
        </div>

        {/* Treasury trio */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative z-[1]">
          <StatCard
            icon={Coins}
            color="#F5C518"
            label="Sovereign Treasury"
            value={tSZNX.toLocaleString()}
            unit="SZNX"
            testid="shug-stat-sznx"
          />
          <StatCard
            icon={Bitcoin}
            color="#F7931A"
            label="Bitcoin Reserve"
            value={Number(tBTC).toFixed(8)}
            unit="BTC"
            testid="shug-stat-btc"
          />
          <StatCard
            icon={Server}
            color={sys.vassal_reachable ? "#22C55E" : "#B3B3B3"}
            label="Edge Sentinel"
            value={(sys.vassal_ip || "").split(".").slice(0, 2).join(".") || "—"}
            unit={sys.vassal_reachable ? "EC2 ONLINE" : "EC2 STANDBY"}
            title={sys.vassal_ip}
            testid="shug-stat-vassal"
          />
        </div>

        {/* Fiat Rail */}
        <div
          className="mt-4 rounded-md border border-white/10 bg-black/40 p-3 flex items-center justify-between flex-wrap gap-3 relative z-[1]"
          data-testid="shug-fiat-rail"
        >
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#B3B3B3] font-mono">
            Fiat Rail
          </div>
          <div className="flex items-center gap-2">
            <span className="font-display font-black text-2xl text-white">
              ${fiatUSD.toFixed(2)}
            </span>
            <span className="text-[10px] text-[#B3B3B3] font-mono uppercase">USD</span>
            {fiatUSD <= 0 && (
              <span className="ml-3 text-[10px] text-[#F5C518] font-mono uppercase tracking-widest">
                ⚡ LIVE BUT EMPTY · OLD WORLD PUPPET AWAITS INSTRUCTION
              </span>
            )}
          </div>
        </div>

        {/* System Signals */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3 relative z-[1]">
          <Signal
            icon={Radio}
            ok={sys.radio_status === "live"}
            label="SZNX Radio"
            detail={sys.radio_status === "live" ? "Broadcasting" : "Offline"}
            href={sys.radio_status === "live" ? sys.radio_url : null}
            testid="shug-signal-radio"
          />
          <Signal
            icon={Ghost}
            ok={sys.oracle_online}
            label="Ghost Oracle"
            detail={sys.oracle_online ? "Sonnet 4.6" : "Offline"}
            testid="shug-signal-oracle"
          />
          <Signal
            icon={Send}
            ok={sys.decree_posted}
            label="Decree"
            detail={
              sys.decree_posted
                ? `@${sys.last_decree?.handle || "shugwhite45"}`
                : sys.decree_ready
                ? "Ready · not fired"
                : "Awaiting creds"
            }
            testid="shug-signal-decree"
          />
          <Signal
            icon={sys.vassal_reachable ? CheckCircle2 : AlertCircle}
            ok={sys.vassal_reachable}
            label="EC2 Edge"
            detail={sys.vassal_reachable ? "Reachable" : "Standby"}
            testid="shug-signal-vassal"
          />
        </div>

        {/* Laws */}
        <div className="mt-5 pt-4 border-t border-white/10 relative z-[1]">
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#B3B3B3] font-mono mb-2">
            Constitutional Triggers
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(sitrep.laws || []).map((l) => (
              <div
                key={l.id}
                className="text-[11px] font-mono text-white/80 bg-black/40 border border-white/10 rounded px-3 py-2"
              >
                <span className="text-[#F5C518]">Law {String(l.id).padStart(2, "0")}</span>
                <span className="text-white/40"> · {l.trigger.replace(/_/g, " ")} </span>
                <span className="text-white/60">→ {l.effect}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function StatCard({ icon: Icon, color, label, value, unit, testid, title }) {
  return (
    <div
      className="rounded-md border p-4 relative overflow-hidden"
      style={{ borderColor: `${color}33`, background: `${color}0A` }}
      data-testid={testid}
      title={title}
    >
      <div className="flex items-center gap-2">
        <Icon size={14} color={color} />
        <span
          className="text-[10px] uppercase tracking-[0.3em] font-bold"
          style={{ color }}
        >
          {label}
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className="font-display font-black text-3xl tabular-nums" style={{ color }}>
          {value}
        </span>
        <span className="text-[11px] text-white/50 font-mono uppercase tracking-widest">
          {unit}
        </span>
      </div>
    </div>
  );
}

function Signal({ icon: Icon, ok, label, detail, href, testid }) {
  const color = ok ? "#22C55E" : "#B3B3B3";
  const Comp = href ? "a" : "div";
  return (
    <Comp
      href={href || undefined}
      target={href ? "_blank" : undefined}
      rel={href ? "noopener noreferrer" : undefined}
      className={`rounded-md border border-white/10 bg-black/40 p-3 flex items-start gap-2 ${
        href ? "hover:border-white/30 transition" : ""
      }`}
      data-testid={testid}
    >
      <Icon size={14} color={color} className="mt-0.5 shrink-0" />
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-widest font-mono text-white/60">{label}</div>
        <div className="text-xs font-mono truncate" style={{ color }}>
          {detail}
        </div>
      </div>
    </Comp>
  );
}
