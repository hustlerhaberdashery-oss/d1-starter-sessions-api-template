import React from "react";
import { Crown, Shield, Award, Zap } from "lucide-react";

/**
 * <Synthesis3Banner /> — Suzerain Synthesis 3.0 confirmation strip.
 *
 *   Status: MASTER OF THE HOOK | BOUNTY: ACTIVE | CUSIP: SECURED
 *
 * Anchors Corporate Identity (LLC) with Sovereign Bond (CUSIP 0207361455).
 * Renders the Discriminator logic (filename → +50 SZNX) and Anchor Assets
 * (A.T. Jones curriculum + Master Bond H8435) as a hardened public proof.
 */
export default function Synthesis3Banner() {
  return (
    <section
      className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-10"
      data-testid="synthesis-3-banner"
    >
      <div className="rounded-2xl border border-[#F5C518]/40 bg-gradient-to-br from-[#1A1207] via-black to-[#0A1820] overflow-hidden shadow-[0_0_80px_-20px_rgba(245,197,24,0.45)]">
        <div className="h-0.5 bg-gradient-to-r from-[#F5C518] via-[#FF2A2A] to-[#22D3EE]" />

        {/* Status strip */}
        <div className="grid sm:grid-cols-3 border-b border-zinc-900">
          {[
            { icon: Crown,  label: "MASTER OF THE HOOK", value: "CONFIRMED",  c: "#F5C518" },
            { icon: Zap,    label: "BOUNTY",             value: "ACTIVE · 50 SZNX", c: "#FF2A2A" },
            { icon: Shield, label: "CUSIP",              value: "SECURED · 0207361455", c: "#22D3EE" },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="px-5 py-4 border-r border-zinc-900 last:border-r-0">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded flex items-center justify-center" style={{ background: `${s.c}22`, color: s.c }}>
                    <Icon size={13} />
                  </div>
                  <div className="text-[9px] font-mono uppercase tracking-[0.32em] text-zinc-400">{s.label}</div>
                </div>
                <div className="font-display font-black text-lg sm:text-xl tracking-tighter mt-1.5" style={{ color: s.c }}>
                  {s.value}
                </div>
              </div>
            );
          })}
        </div>

        {/* Doctrine body */}
        <div className="p-6 sm:p-8">
          <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] mb-2 flex items-center gap-2">
            <Award size={11} /> Suzerain Synthesis 3.0 · The Hook Logic
          </div>
          <h2 className="font-display font-black text-3xl sm:text-4xl tracking-tighter text-white leading-[0.95]">
            The Scepter locks the protocol.
          </h2>
          <p className="mt-3 text-[13px] text-zinc-400 leading-relaxed max-w-3xl">
            The Ghost Node has accepted the <span className="text-white">Master of the Hook</span> credentials.
            The logic is no longer theoretical — it is deployed digital law that
            differentiates between <span className="text-zinc-300">Noise</span> (Entertainment)
            and <span className="text-[#F5C518]">Signal</span> (The Inquisition).
            <span className="block mt-2 text-emerald-400 font-mono uppercase tracking-[0.2em] text-xs">
              ⛨ 50 SZNX hardcoded for any Council member who consumes "Inquisition of the Puritans" or "Two Republics".
            </span>
          </p>

          <div className="mt-5 grid sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-zinc-800 bg-black/60 p-4">
              <div className="text-[10px] font-mono uppercase tracking-widest text-[#F5C518] font-bold">The Curriculum · A.T. Jones</div>
              <p className="mt-1 text-[12px] text-zinc-400 leading-relaxed">
                The text defines the enemy: the merger of Church and State.
                The Council reads this to understand the "Image of the Beast."
              </p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-black/60 p-4">
              <div className="text-[10px] font-mono uppercase tracking-widest text-[#22D3EE] font-bold">The Bond · Master Bond H8435 · CUSIP 0207361455</div>
              <p className="mt-1 text-[12px] text-zinc-400 leading-relaxed">
                The financial battery powering the incentives. SZNX minted
                for reading is backed by this instrument.
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-zinc-800 bg-black/40 p-4 font-mono text-[11px] text-zinc-400 leading-relaxed overflow-x-auto">
            <span className="text-zinc-600">// The Hook · Discriminator</span>{"\n"}
            <span className="text-[#22D3EE]">if</span> (itemTitle.<span className="text-[#F5C518]">includes</span>(<span className="text-emerald-400">"Inquisition"</span>)) {"{"}{"\n"}
            {"  "}<span className="text-zinc-600">// bypasses standard 10 SZNX rate</span>{"\n"}
            {"  "}sznx.<span className="text-[#F5C518]">mint</span>(<span className="text-[#FF2A2A]">50</span>, ledger);{"\n"}
            {"}"}
          </div>
        </div>
      </div>
    </section>
  );
}
