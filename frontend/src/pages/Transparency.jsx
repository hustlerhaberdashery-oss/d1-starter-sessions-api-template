import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ConstitutionTicker from "@/components/ConstitutionTicker";
import useConstitutionStream from "@/hooks/useConstitutionStream";
import SovereignSeal from "@/components/SovereignSeal";
import SimulcastRibbon from "@/components/SimulcastRibbon";
import { api } from "@/lib/api";
import {
  ArrowUpRight,
  ShieldCheck,
  Lock,
  Eye,
  Radio,
  ExternalLink,
  Scale,
  Users,
  Megaphone,
  Banknote,
} from "lucide-react";

/**
 * Public Transparency Page — the Glass House.
 * No auth required. Reuses the live Constitution Ticker + surfaces the last 5
 * verified Base L2 inflows (anonymized). The sovereign counter-weight to CEX
 * black-box operations.
 */
export default function Transparency() {
  const s = useConstitutionStream({ intervalMs: 2000 });
  const list = (useLastVerifies(s.tick) || []).slice(0, 5);
  const decrees = useRecentDecrees();
  const wise = useWiseStatus();

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100 font-sans selection:bg-emerald-900">
      <SimulcastRibbon />
      {/* Sticky live ticker */}
      <div className="sticky top-0 z-50">
        <ConstitutionTicker />
      </div>

      {/* Hero */}
      <section className="max-w-4xl mx-auto px-6 pt-20 pb-12 text-center" data-testid="transparency-hero">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/5 mb-6">
          <Eye size={12} className="text-emerald-400" />
          <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-emerald-400">
            Public · No Auth · On-Chain
          </span>
        </div>
        <h1 className="font-display font-black text-5xl md:text-7xl tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white to-zinc-600 mb-5">
          RADICAL<br />TRANSPARENCY
        </h1>
        <p className="text-lg text-zinc-400 max-w-2xl mx-auto">
          We are not Binance. We do not operate in a Black Box.
          <span className="block mt-2 text-emerald-400 font-mono text-base">
            Every cent. Every vassal. Every token. Verified on Base.
          </span>
        </p>
        <div className="mt-6 text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500">
          Doctrine · {s?.isLoading ? "Tuning…" : "GLASS_HOUSE_NOT_BLACK_BOX"}
        </div>
      </section>

      {/* Wise Fiat Rail Status Strip */}
      <section className="max-w-4xl mx-auto px-6 pb-8" data-testid="transparency-wise-strip">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-5">
          <h3 className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-400 flex items-center gap-2">
            <Banknote size={12} /> Wise · Fiat Correspondent Rail
          </h3>
          <div
            className={`flex items-center gap-2 text-[11px] font-mono uppercase tracking-widest ${
              wise?.status === "OPERATIONAL" ? "text-emerald-400" : "text-amber-400"
            }`}
            data-testid="wise-rail-status"
          >
            <span className="relative flex h-2 w-2">
              <span
                className={`absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping ${
                  wise?.status === "OPERATIONAL" ? "bg-emerald-400" : "bg-amber-400"
                }`}
              />
              <span
                className={`relative inline-flex rounded-full h-2 w-2 ${
                  wise?.status === "OPERATIONAL" ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
            </span>
            {wise?.status || "STANDBY"}
          </div>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4" data-testid="wise-rail-card">
            <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500 mb-1">Rail</div>
            <div className="font-display font-bold text-base text-white">{wise?.rail || "Wise · Correspondent Account"}</div>
            <div className="text-[11px] font-mono text-zinc-500 mt-1">
              ···· {wise?.correspondent_tail4 || "—"}
            </div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4" data-testid="wise-first-drop-card">
            <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500 mb-1">First Settled</div>
            <div className="font-display font-black text-2xl text-emerald-400">
              ${Number(wise?.first_drop_usd || 10).toFixed(2)}
            </div>
            <div className="text-[11px] font-mono text-zinc-500 mt-1">USD · cleared into treasury</div>
          </div>
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4" data-testid="wise-signature-card">
            <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500 mb-1">Signature</div>
            <div className="font-mono text-[12px] text-zinc-200 break-all leading-relaxed">
              {wise?.signature || "DFX × SZNX/2674"}
            </div>
            <div className="text-[10px] font-mono text-zinc-500 mt-1">
              {wise?.last_event_at ? (
                <>Last event · <RelTime iso={wise.last_event_at} /></>
              ) : (
                <>Awaiting first ledger event</>
              )}
            </div>
          </div>
        </div>
      </section>


      {/* Live Ledger · last 5 anonymized inflows */}
      <section className="max-w-4xl mx-auto px-6 pb-12" data-testid="transparency-ledger">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-5">
          <h3 className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-400">
            Latest On-Chain Inflows
          </h3>
          <div className="flex items-center gap-2 text-emerald-400 text-[11px] font-mono uppercase tracking-widest">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            Live
          </div>
        </div>

        {list.length === 0 ? (
          <div
            className="rounded-xl border border-zinc-800 bg-zinc-900/30 p-10 text-center"
            data-testid="transparency-empty"
          >
            <Radio size={28} className="mx-auto text-zinc-600 mb-3" />
            <div className="font-display font-bold text-lg text-white mb-1">No inflows yet</div>
            <p className="text-zinc-400 text-sm max-w-md mx-auto">
              The Treasury is awaiting its first Base L2 USDC verification. When a Vassal clears
              the checkout, it will appear here in real time.
            </p>
          </div>
        ) : (
          <div className="grid gap-3">
            {list.map((v) => (
              <a
                key={v.tx_hash}
                href={`https://basescan.org/tx/${v.tx_hash}`}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center justify-between p-4 bg-zinc-900/50 border border-zinc-800 rounded-lg hover:border-emerald-500/50 transition-all"
                data-testid={`transparency-verify-${v.tx_hash.slice(2, 10)}`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-10 w-10 rounded-full bg-emerald-900/20 grid place-items-center text-emerald-400 shrink-0">
                    <ArrowUpRight size={18} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-white">Incoming Payment</div>
                    <div className="text-[11px] text-zinc-500 font-mono truncate">
                      {v.from_short} · Base Mainnet · Block #{v.block_number}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0 ml-3">
                  <div className="font-bold text-white text-lg">
                    + ${Number(v.amount_usdc).toFixed(2)} USDC
                  </div>
                  <div className="text-[10px] text-zinc-500 font-mono flex items-center gap-1 justify-end">
                    <RelTime iso={v.timestamp} /> <ExternalLink size={10} />
                  </div>
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

      {/* Sovereign Decrees · last 5 public broadcasts */}
      {decrees.length > 0 && (
        <section className="max-w-4xl mx-auto px-6 pb-12" data-testid="transparency-decrees">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-5">
            <h3 className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-400 flex items-center gap-2">
              <Megaphone size={12} /> Recent Sovereign Decrees
            </h3>
            <a
              href="https://bsky.app/profile/suzerainty98.bsky.social"
              target="_blank"
              rel="noreferrer"
              className="text-[11px] font-mono uppercase tracking-widest text-[#4D8BFF] hover:text-[#7BA8FF] inline-flex items-center gap-1.5"
            >
              @suzerainty98 <ExternalLink size={10} />
            </a>
          </div>
          <div className="grid gap-3">
            {decrees.slice(0, 5).map((d) => (
              <a
                key={d.id}
                href={d.bluesky_web_url || "https://bsky.app/profile/suzerainty98.bsky.social"}
                target="_blank"
                rel="noreferrer"
                className="group flex items-start justify-between gap-4 p-4 bg-zinc-900/50 border border-zinc-800 rounded-lg hover:border-[#4D8BFF]/50 transition-all"
                data-testid={`transparency-decree-${d.id.slice(0, 8)}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    {d.urgent && <span className="text-red-400 text-sm">🚨</span>}
                    <span className="font-display font-bold text-base text-white truncate">
                      {d.title}
                    </span>
                    {d.via === "LIVE_ORACLE_AUTO" && (
                      <span className="text-[9px] font-mono uppercase tracking-widest px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30">
                        Auto
                      </span>
                    )}
                  </div>
                  <div className="text-[12px] text-zinc-400 line-clamp-2">{d.body}</div>
                  <div className="text-[10px] text-zinc-500 font-mono mt-2">
                    <RelTime iso={d.created_at} /> · Bluesky
                  </div>
                </div>
                <ExternalLink size={14} className="text-zinc-600 group-hover:text-[#4D8BFF] transition-colors shrink-0 mt-1" />
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Binance vs Sovereign · doctrine comparison */}
      <section className="max-w-4xl mx-auto px-6 pb-12" data-testid="transparency-doctrine">
        <h3 className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-400 mb-5 border-b border-zinc-800 pb-3">
          Protocol Architecture
        </h3>
        <div className="overflow-hidden rounded-xl border border-zinc-800">
          <table className="w-full text-sm">
            <thead className="bg-zinc-900/60 text-[10px] font-mono uppercase tracking-widest text-zinc-500">
              <tr>
                <th className="text-left px-4 py-3">Metric</th>
                <th className="text-left px-4 py-3">Binance Model · CEX</th>
                <th className="text-left px-4 py-3 text-emerald-400">Hustler Model · Sovereign</th>
              </tr>
            </thead>
            <tbody className="text-zinc-300">
              {[
                ["Custody", "They hold your keys.", "You hold your keys."],
                ["Data", "Black Box (manipulated).", "On-Chain (verifiable)."],
                ["Revenue", "Hidden fees.", "Transparent stream."],
                ["Latency", "60-second obfuscation.", "~1.5s live tape."],
                ["Reserve Proof", "Off-chain spreadsheet.", "BaseScan link · one tap away."],
              ].map(([m, cex, hh]) => (
                <tr key={m} className="border-t border-zinc-800/80 hover:bg-zinc-900/30">
                  <td className="px-4 py-3 font-semibold">{m}</td>
                  <td className="px-4 py-3 text-zinc-400 font-mono text-[13px]">{cex}</td>
                  <td className="px-4 py-3 text-emerald-300/90 font-mono text-[13px]">{hh}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Doctrine pillars */}
      <section className="max-w-4xl mx-auto px-6 pb-16 grid md:grid-cols-3 gap-4" data-testid="transparency-pillars">
        <Pillar
          icon={<ShieldCheck size={28} />}
          title="Self-Custody"
          body="We never touch your keys. Every payment settles directly wallet-to-treasury via ERC-20 transfer. Zero middlemen, zero permission."
        />
        <Pillar
          icon={<Lock size={28} />}
          title="Proof of Reserves"
          body="Solvency is mathematically provable. The ticker above reads aggregated sums directly from verified Base-L2 transfer logs."
        />
        <Pillar
          icon={<Scale size={28} />}
          title="Law I / Law II"
          body="Automated constitutional triggers. $500 clears Law I; $10,001 enforces Law II. No board votes, no discretion — the math decides."
        />
      </section>

      {/* CTA */}
      <section className="max-w-4xl mx-auto px-6 pb-24 text-center" data-testid="transparency-cta">
        <div className="rounded-2xl border border-zinc-800 bg-gradient-to-b from-zinc-900/60 to-black p-10">
          <Users size={28} className="mx-auto text-emerald-400 mb-4" />
          <h2 className="font-display font-black text-2xl tracking-tighter text-white">
            Don't trust us. Watch the ledger.
          </h2>
          <p className="text-zinc-400 mt-2 max-w-xl mx-auto text-sm">
            Every vassal operates under the same Glass House. Stake your SZN knowing the books
            cannot be cooked — they are cryptographically tethered to Base Mainnet.
          </p>
          <div className="mt-6 flex gap-3 justify-center flex-wrap">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-black font-mono uppercase tracking-widest text-[11px] font-bold"
              data-testid="transparency-register-cta"
            >
              Become a Vassal
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md border border-white/15 hover:border-white/40 text-white font-mono uppercase tracking-widest text-[11px]"
            >
              Back to Landing
            </Link>
          </div>
        </div>
      </section>

      <SovereignSeal />
    </div>
  );
}

function Pillar({ icon, title, body }) {
  return (
    <div className="p-6 border border-zinc-800 rounded-xl bg-zinc-900/20 hover:border-emerald-500/30 transition">
      <div className="text-white mb-4">{icon}</div>
      <h3 className="font-display font-bold text-lg mb-2">{title}</h3>
      <p className="text-zinc-400 text-sm leading-relaxed">{body}</p>
    </div>
  );
}

function RelTime({ iso }) {
  if (!iso) return <span>—</span>;
  const diff = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return <span>{Math.floor(diff)}s ago</span>;
  if (diff < 3600) return <span>{Math.floor(diff / 60)}m ago</span>;
  if (diff < 86400) return <span>{Math.floor(diff / 3600)}h ago</span>;
  return <span>{Math.floor(diff / 86400)}d ago</span>;
}

// --- internal fetcher for last_verifies (derived from the same stats call) ---
function useLastVerifies(tick) {
  const [verifies, setVerifies] = useState([]);
  useEffect(() => {
    let cancelled = false;
    api
      .get("/constitution/stats")
      .then((r) => {
        if (!cancelled) setVerifies(r.data.last_verifies || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [tick]);
  return verifies;
}

function useRecentDecrees() {
  const [decrees, setDecrees] = useState([]);
  useEffect(() => {
    let cancelled = false;
    const fetchOnce = () =>
      api
        .get("/decree/recent")
        .then((r) => {
          if (!cancelled) {
            // Only surface decrees that actually made it to Bluesky
            const live = (r.data.decrees || []).filter((d) => d.bluesky_ok);
            setDecrees(live);
          }
        })
        .catch(() => {});
    fetchOnce();
    const t = setInterval(fetchOnce, 30000); // 30s refresh
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, []);
  return decrees;
}

function useWiseStatus() {
  const [wise, setWise] = useState(null);
  useEffect(() => {
    let cancelled = false;
    const fetchOnce = () =>
      api
        .get("/wise/status")
        .then((r) => {
          if (!cancelled) setWise(r.data);
        })
        .catch(() => {});
    fetchOnce();
    const t = setInterval(fetchOnce, 30000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, []);
  return wise;
}
