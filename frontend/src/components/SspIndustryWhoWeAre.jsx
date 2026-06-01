import React from "react";
import { Network, Bitcoin, Banknote, Coins, ShieldCheck, Cpu, ServerCog, Radar } from "lucide-react";

/**
 * <SspIndustryWhoWeAre /> — Industry classification + Who We Are.
 *
 * Two paired blocks the founder uses to position SSP Scepter Phoenix
 * Global for VCs, banks, and partners. Replaces the two cast tiles
 * (Kooko GH / Starboy Catom) that were removed per Suzerain decree on
 * the 2026-05-31 cast refit.
 *
 * Block A — "Our Industry" · classifies the stack as an
 *   OTT Platform Stack with Edge AI, Decentralized Payment Rails,
 *   and Multi-Tenant CDN Routing. Cites the $500K–$2M / 10–50 engineer
 *   comp.
 *
 * Block B — "Who We Are" · positions SSP as a sovereign financial
 *   infrastructure company on three rails: Bitcoin (L1), USD (Wise),
 *   SZNX (BRC-20 inscribed on the Bitcoin Timechain).
 */
export default function SspIndustryWhoWeAre() {
  return (
    <section
      className="mx-auto max-w-7xl px-4 sm:px-8 py-12"
      data-testid="ssp-industry-whoweare"
    >
      <div className="grid lg:grid-cols-2 gap-6">
        {/* ── Industry · OTT Stack ────────────────────────────────── */}
        <article
          className="relative rounded-2xl border border-[#22D3EE]/30 bg-gradient-to-br from-[#001a1a] via-black to-[#0a0a0f] p-6 sm:p-8 overflow-hidden"
          data-testid="ssp-industry-block"
        >
          <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-[#22D3EE]/10 blur-3xl pointer-events-none" />
          <div className="relative">
            <div className="inline-flex items-center gap-2 h-7 px-3 rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/10 text-[10px] font-mono uppercase tracking-[0.3em] text-[#22D3EE] mb-4">
              <Network size={11} />
              Our Industry
            </div>
            <h2 className="font-display font-black text-2xl sm:text-3xl text-white tracking-tighter mb-4 leading-tight">
              OTT Platform Stack with Edge AI, Decentralized Payment Rails &amp;
              Multi-Tenant CDN Routing.
            </h2>
            <p className="text-sm text-zinc-300 leading-relaxed mb-5">
              SSP Scepter Phoenix Global is operating a{" "}
              <strong className="text-[#22D3EE]">vertically integrated sovereign digital media and commerce ecosystem</strong>{" "}
              — combining a streaming platform, AI oracle, blockchain payment
              verification, legal compliance layer, e-commerce storefront, and
              multi-node sovereign cinema mesh — all routed through a single
              Cloudflare sovereign infrastructure.
            </p>

            <div className="grid grid-cols-2 gap-3 mb-5">
              <Pill icon={ServerCog} label="OTT Streaming" hint="Sovereign Vault · Restream · Cloudflare" />
              <Pill icon={Cpu} label="Edge AI Oracle" hint="CEREBRO · Claude · 24 seats" />
              <Pill icon={Coins} label="Payment Rails" hint="Crypto · Wise · Stripe" />
              <Pill icon={Radar} label="Multi-Tenant CDN" hint="Cloudflare tunnels · per-node routing" />
            </div>

            <div className="rounded-xl border border-zinc-800 bg-black/60 backdrop-blur p-4">
              <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-2">
                Industry comparable
              </div>
              <div className="text-sm text-white leading-relaxed">
                Equivalent commercial stack requires{" "}
                <span className="text-[#F5C518] font-bold">10–50 engineers</span>{" "}
                and{" "}
                <span className="text-[#F5C518] font-bold">$500K–$2M</span>{" "}
                annual infrastructure spend.
              </div>
              <div className="mt-2 text-[11px] font-mono uppercase tracking-widest text-emerald-400">
                ▸ Sovereign · self-built · operational
              </div>
            </div>
          </div>
        </article>

        {/* ── Who We Are · 3 Rails ────────────────────────────────── */}
        <article
          className="relative rounded-2xl border border-[#F5C518]/30 bg-gradient-to-br from-[#1a0f00] via-black to-[#0a0a0f] p-6 sm:p-8 overflow-hidden"
          data-testid="ssp-whoweare-block"
        >
          <div className="absolute -bottom-12 -left-12 w-48 h-48 rounded-full bg-[#F5C518]/10 blur-3xl pointer-events-none" />
          <div className="relative">
            <div className="inline-flex items-center gap-2 h-7 px-3 rounded-full border border-[#F5C518]/40 bg-[#F5C518]/10 text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518] mb-4">
              <ShieldCheck size={11} />
              Who We Are
            </div>
            <h2 className="font-display font-black text-2xl sm:text-3xl text-white tracking-tighter mb-4 leading-tight">
              A sovereign financial infrastructure company.
            </h2>
            <p className="text-sm text-zinc-300 leading-relaxed mb-5">
              <strong className="text-[#F5C518]">SSP Scepter Phoenix Global</strong>{" "}
              operates on three rails simultaneously. We do not operate on hype.{" "}
              <strong className="text-white">Every number on our dashboard is cryptographically provable.</strong>
            </p>

            <div className="space-y-3 mb-5">
              <Rail
                icon={Bitcoin}
                tint="#F7931A"
                label="Bitcoin · L1"
                detail="Timechain anchor · BTC-L1 block 944,418 · BRC-20 substrate"
                testid="ssp-rail-btc"
              />
              <Rail
                icon={Banknote}
                tint="#22C55E"
                label="USD · Wise"
                detail="Multi-currency treasury · 2 sovereign profiles · webhook idempotency"
                testid="ssp-rail-usd"
              />
              <Rail
                icon={Coins}
                tint="#F5C518"
                label="SZNX · Native BRC-20"
                detail="Inscribed on the Bitcoin Timechain · Cronos mirror · 1B supply · 21M W2E cap"
                testid="ssp-rail-sznx"
              />
            </div>

            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 leading-relaxed">
              U.C.C. 1-308 · W.A. Brown Trust · ASCAP W:840182557 / P:610266095 ·
              Wise 4885 · Frequency 2674
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

function Pill({ icon: Icon, label, hint }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-zinc-800 bg-black/40 px-3 py-2">
      <Icon size={14} className="text-[#22D3EE] mt-0.5 shrink-0" />
      <div className="min-w-0">
        <div className="text-[11px] font-mono uppercase tracking-widest text-white font-bold truncate">
          {label}
        </div>
        <div className="text-[10px] text-zinc-500 truncate">{hint}</div>
      </div>
    </div>
  );
}

function Rail({ icon: Icon, tint, label, detail, testid }) {
  return (
    <div
      className="flex items-start gap-3 rounded-xl border border-zinc-800 bg-black/40 px-4 py-3 hover:border-zinc-600 transition-colors"
      data-testid={testid}
    >
      <div
        className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center"
        style={{ backgroundColor: `${tint}22`, border: `1px solid ${tint}55` }}
      >
        <Icon size={18} style={{ color: tint }} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[12px] font-mono uppercase tracking-widest font-bold" style={{ color: tint }}>
          {label}
        </div>
        <div className="text-[12px] text-zinc-300 mt-0.5 leading-snug">{detail}</div>
      </div>
    </div>
  );
}
