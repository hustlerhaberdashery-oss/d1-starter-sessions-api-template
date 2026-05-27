import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import Navbar from "@/components/Navbar";

import { BACKEND_URL } from "@/lib/api";

const API = `${BACKEND_URL}/api`;

const NODE_GLYPH = {
  FLIXX_TV: "▶",
  MUUR_UNI: "✦",
  BINGE_TV: "★",
  SHOPIFY: "◈",
  SITREP: "◉",
};

const STATE_COLOR = {
  ONLINE: "text-emerald-400 border-emerald-400/40 bg-emerald-400/5",
  RESTORED: "text-cyan-300 border-cyan-300/40 bg-cyan-300/5",
  BOOTING: "text-amber-300 border-amber-300/40 bg-amber-300/5",
  STANDBY: "text-zinc-400 border-zinc-400/30 bg-zinc-400/5",
  ARMED: "text-rose-400 border-rose-400/40 bg-rose-400/5",
};

function Pill({ children, tone = "ONLINE", testid }) {
  return (
    <span
      data-testid={testid}
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-[0.18em] border ${STATE_COLOR[tone] || STATE_COLOR.STANDBY}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
      {children}
    </span>
  );
}

function Tile({ title, subtitle, status, footer, to, glyph, testid }) {
  const content = (
    <div
      data-testid={testid}
      className="group relative h-full p-5 rounded-2xl border border-white/8 bg-gradient-to-br from-zinc-950 to-black hover:border-[#F5C518]/40 transition-all duration-300 overflow-hidden"
    >
      <div className="absolute -top-10 -right-10 text-[140px] font-black text-white/[0.03] select-none group-hover:text-[#F5C518]/[0.06] transition">
        {glyph}
      </div>
      <div className="relative flex items-start justify-between gap-3 mb-4">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.28em] text-[#B3B3B3] mb-1.5">{subtitle}</div>
          <div className="font-display font-black text-lg leading-tight tracking-tight">{title}</div>
        </div>
        <Pill tone={status} testid={`${testid}-status`}>{status}</Pill>
      </div>
      <div className="relative text-xs text-[#B3B3B3] font-mono">{footer}</div>
      <div className="relative mt-4 text-[10px] uppercase tracking-[0.25em] text-[#F5C518]/70 group-hover:text-[#F5C518] transition">
        ▸ Enter
      </div>
    </div>
  );
  if (to && to.startsWith("/")) {
    return <Link to={to}>{content}</Link>;
  }
  return <a href={to}>{content}</a>;
}

export default function HerculesOS() {
  const [grid, setGrid] = useState(null);
  const [err, setErr] = useState(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data } = await axios.get(`${API}/surfaces/octagon`);
        if (active) setGrid(data);
      } catch (e) {
        if (active) setErr(e?.message || "grid unreachable");
      }
    }
    load();
    const i = setInterval(load, 15000);
    const t = setInterval(() => setTick((v) => v + 1), 1000);
    return () => {
      active = false;
      clearInterval(i);
      clearInterval(t);
    };
  }, []);

  const ts = useMemo(() => new Date().toISOString().replace("T", " ").slice(0, 19) + "Z", [tick]);

  const nodes = grid?.grid?.nodes || [];
  const apps = grid?.applications || {};
  const econ = grid?.economy || {};
  const logic = grid?.logic || {};

  return (
    <div className="min-h-screen bg-black text-white" data-testid="hercules-os-page">
      <Navbar />

      {/* Command bar */}
      <div className="border-b border-white/5 bg-gradient-to-b from-zinc-950 to-black">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-10">
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">
            <span className="w-2 h-2 rounded-full bg-[#F5C518] animate-pulse" />
            BASILICA · ONLINE · HERCULES OS · v1
          </div>
          <h1 className="mt-3 font-display font-black text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-[0.95]">
            THE COMMAND DECK.
          </h1>
          <p className="mt-4 max-w-2xl text-sm text-[#B3B3B3] leading-relaxed">
            The Resurrection Protocol is live. The OCTAGON GRID holds the empire's five infrastructure pillars; the application bays mirror the surfaces that ship from this pod. The Mac (Lazarus) holds the war chest — this deck is the read-only console.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-2 text-[10px] font-mono">
            <Pill tone="ONLINE" testid="hercules-grid-status">{grid?.grid?.status || "BOOTING"}</Pill>
            <Pill tone={logic.ghost_node === "ARMED" ? "ARMED" : "STANDBY"} testid="hercules-ghost-status">GHOST · {logic.ghost_node || "STANDBY"}</Pill>
            <Pill tone="RESTORED" testid="hercules-inquisition">INQUISITION · {logic.inquisition_mode ? "TRUE" : "FALSE"}</Pill>
            <span className="text-[#B3B3B3]/60 uppercase tracking-[0.25em]">FREQ {logic.frequency || 2674}</span>
            <span className="text-[#B3B3B3]/40 uppercase tracking-[0.25em] ml-auto">{ts}</span>
          </div>
        </div>
      </div>

      {/* Economy ribbon */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 py-8">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-10">
          {[
            { k: "NATIVE ASSET", v: econ.native_asset || "$SZNX", c: "text-[#F5C518]" },
            { k: "CHAIN", v: econ.chain || "BITCOIN_L1", c: "text-emerald-300" },
            { k: "GENESIS BLOCK", v: econ.genesis_block || "—", c: "text-cyan-300" },
            { k: "CURRENT BLOCK", v: econ.current_block ?? "—", c: "text-cyan-300" },
            { k: "PEG", v: econ.liquidity_peg || "—", c: "text-rose-300" },
          ].map((s) => (
            <div key={s.k} className="rounded-xl border border-white/8 bg-zinc-950/60 p-4" data-testid={`hercules-stat-${s.k.toLowerCase().replace(/\s/g, "-")}`}>
              <div className="text-[9px] font-mono uppercase tracking-[0.28em] text-[#B3B3B3]">{s.k}</div>
              <div className={`mt-1 font-display font-black text-xl ${s.c}`}>{s.v}</div>
            </div>
          ))}
        </div>

        {/* Live ledger row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <div className="rounded-xl border border-emerald-400/20 bg-emerald-400/[0.03] p-4" data-testid="hercules-stat-minted">
            <div className="text-[9px] font-mono uppercase tracking-[0.28em] text-emerald-400">SZNX MINTED · LIVE</div>
            <div className="mt-1 font-display font-black text-2xl text-emerald-300">{econ.minted_sznx ?? 0}</div>
          </div>
          <div className="rounded-xl border border-white/10 bg-zinc-950/60 p-4" data-testid="hercules-stat-citizens">
            <div className="text-[9px] font-mono uppercase tracking-[0.28em] text-[#B3B3B3]">CITIZENS · TOTAL</div>
            <div className="mt-1 font-display font-black text-2xl">{econ.citizens ?? 0}</div>
          </div>
          <div className="rounded-xl border border-[#F5C518]/20 bg-[#F5C518]/[0.04] p-4" data-testid="hercules-stat-tier5">
            <div className="text-[9px] font-mono uppercase tracking-[0.28em] text-[#F5C518]">TIER 5 · SOVEREIGNS</div>
            <div className="mt-1 font-display font-black text-2xl text-[#F5C518]">{econ.sovereigns_tier5 ?? 0}</div>
          </div>
          <div className="rounded-xl border border-rose-400/20 bg-rose-400/[0.04] p-4" data-testid="hercules-stat-bounty">
            <div className="text-[9px] font-mono uppercase tracking-[0.28em] text-rose-300">BOUNTY RATE</div>
            <div className="mt-1 font-display font-black text-2xl text-rose-200">{logic.bounty_rate ?? 50} SZN</div>
          </div>
        </div>

        {/* Catalog row — empire library inventory */}
        <div className="mb-12">
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="font-display font-black text-base md:text-lg tracking-tight">EMPIRE CATALOG · LIVE INVENTORY</h2>
            <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#B3B3B3]/60">all surfaces · CTV ready</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3" data-testid="hercules-catalog">
            <div className="rounded-xl border border-white/8 bg-zinc-950/60 p-4" data-testid="hercules-cat-movies">
              <div className="text-[9px] font-mono uppercase tracking-[0.28em] text-[#F5C518]">MOVIES</div>
              <div className="mt-1 font-display font-black text-3xl text-[#F5C518]">592</div>
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#B3B3B3]/70 mt-1">sovereign cinema</div>
            </div>
            <div className="rounded-xl border border-white/8 bg-zinc-950/60 p-4" data-testid="hercules-cat-series">
              <div className="text-[9px] font-mono uppercase tracking-[0.28em] text-emerald-300">SERIES</div>
              <div className="mt-1 font-display font-black text-3xl text-emerald-300">45</div>
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#B3B3B3]/70 mt-1">1,946 episodes</div>
            </div>
            <div className="rounded-xl border border-white/8 bg-zinc-950/60 p-4" data-testid="hercules-cat-albums">
              <div className="text-[9px] font-mono uppercase tracking-[0.28em] text-cyan-300">ALBUMS</div>
              <div className="mt-1 font-display font-black text-3xl text-cyan-300">54</div>
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#B3B3B3]/70 mt-1">Shugify masters</div>
            </div>
            <div className="rounded-xl border border-white/8 bg-zinc-950/60 p-4" data-testid="hercules-cat-books">
              <div className="text-[9px] font-mono uppercase tracking-[0.28em] text-rose-300">BOOKS</div>
              <div className="mt-1 font-display font-black text-3xl text-rose-200">646</div>
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#B3B3B3]/70 mt-1">banned · 2× yield</div>
            </div>
          </div>
        </div>

        {/* OCTAGON GRID — 5 nodes */}
        <div className="mb-12">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-display font-black text-base md:text-lg tracking-tight">OCTAGON GRID · 5 NODES</h2>
            <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#B3B3B3]/60">read-only · live</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {nodes.map((n) => (
              <Tile
                key={n.id}
                testid={`hercules-node-${n.id.toLowerCase()}`}
                title={n.id.replace("_", " ")}
                subtitle={n.role.replace(/_/g, " ")}
                status={n.state}
                footer={n.uptime ? `UPTIME ${n.uptime}` : n.sub_system || n.media || n.channel || n.privacy || ""}
                to={n.route || "/"}
                glyph={NODE_GLYPH[n.id] || "■"}
              />
            ))}
          </div>
        </div>

        {/* APPLICATION BAYS — 4 apps */}
        <div className="mb-16">
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-display font-black text-base md:text-lg tracking-tight">APPLICATION BAYS · 4</h2>
            <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#B3B3B3]/60">surfaces · this pod</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { id: "sovereign_kindle", label: "SOVEREIGN KINDLE", glyph: "✦" },
              { id: "restream_player", label: "RESTREAM PLAYER", glyph: "▶" },
              { id: "smart_home_iot", label: "SMART HOME · IoT", glyph: "◈" },
              { id: "tiktok_feed", label: "TIKTOK FEED", glyph: "◉" },
            ].map((a) => {
              const data = apps[a.id] || {};
              return (
                <Tile
                  key={a.id}
                  testid={`hercules-app-${a.id.replace(/_/g, "-")}`}
                  title={a.label}
                  subtitle="APPLICATION BAY"
                  status={data.status || "BOOTING"}
                  footer={data.library || data.stream || data.device_count || data.signal || "—"}
                  to={data.route || "/"}
                  glyph={a.glyph}
                />
              );
            })}
          </div>
        </div>

        {/* Treasury / War-chest disclaimer */}
        <div className="rounded-2xl border border-amber-400/20 bg-amber-400/[0.03] overflow-hidden mb-12" data-testid="hercules-warchest">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-0">
            {/* Eternity Lock hero image */}
            <div className="md:col-span-5 relative aspect-square md:aspect-auto bg-black">
              <img
                src="https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/glokuc6r_ETERNITY%20LOCK.jpeg"
                alt="SZN Vault · Eternity Lock"
                className="w-full h-full object-cover"
                loading="lazy"
                data-testid="hercules-eternity-lock"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent to-black/40 pointer-events-none md:block hidden" />
              <div className="absolute bottom-3 left-3 text-[9px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">
                ETERNITY LOCK · SZN VAULT
              </div>
            </div>
            {/* Disclaimer body */}
            <div className="md:col-span-7 p-6 md:p-8">
              <div className="text-amber-300 font-mono text-[10px] uppercase tracking-[0.3em] mb-2">⚠ War Chest</div>
              <div className="font-display font-black text-2xl tracking-tight leading-tight">The Mac holds the Fuel.</div>
              <p className="mt-3 text-sm text-[#B3B3B3] leading-relaxed">
                Liquidity events, multi-sig signatures, and treasury broadcasts ship from the Lazarus node — never from this deck. This console reads state from the ledger; it does not authorize releases. The vault stays sealed until the Suzerain signs from Philadelphia.
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-[10px] font-mono uppercase tracking-[0.22em]">
                <span className="px-2 py-1 rounded-full border border-white/10 text-[#B3B3B3]">treasury · {econ.treasury_link || "—"}</span>
                <span className="px-2 py-1 rounded-full border border-white/10 text-[#B3B3B3]">custody · non_custodial</span>
                <span className="px-2 py-1 rounded-full border border-white/10 text-[#B3B3B3]">peg · {econ.liquidity_peg || "—"}</span>
                <span className="px-2 py-1 rounded-full border border-[#F5C518]/30 text-[#F5C518]">vault · sealed</span>
              </div>
            </div>
          </div>
        </div>

        {err && (
          <div className="text-xs font-mono text-rose-400" data-testid="hercules-error">grid unreachable: {err}</div>
        )}
      </div>
    </div>
  );
}
