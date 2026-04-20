import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Landmark, Coins, Banknote, Shield, ScrollText, Scale, MapPin } from "lucide-react";

const ICONS = { FMSCX: Banknote, FIADX: Landmark, AU: Coins };

export default function SovereignPortfolio() {
  const [p, setP] = useState(null);
  useEffect(() => { api.get("/portfolio/summary").then(r => setP(r.data)).catch(()=>{}); }, []);
  if (!p) return null;
  const aum = p.aum_usd.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-10 pb-8" data-testid="sovereign-portfolio">
      <div className="mb-5 flex items-end justify-between gap-4 flex-wrap">
        <div>
          <div className="text-[11px] uppercase tracking-[0.3em] text-[#F5C518] font-bold">Sovereign Portfolio · Muur Admirals Bridge</div>
          <h3 className="font-display font-black text-2xl tracking-tighter mt-1">Asset Trinity · AUM Ledger</h3>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-[#22C55E]/40 bg-[#22C55E]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#22C55E]">
          <Scale size={12}/> 31 U.S.C. § 5118 · DISCHARGE ACTIVE
        </div>
      </div>

      <div className="rounded-xl border border-[#F5C518]/20 bg-gradient-to-br from-[#0E0B02] via-[#0A0A0A] to-black p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-white/5 pb-6">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-[#B3B3B3]">Assets Under Management</div>
            <div className="font-display font-black text-4xl sm:text-5xl tracking-tighter text-[#F5C518] mt-2" data-testid="portfolio-aum">{aum}</div>
            <div className="mt-2 text-[11px] font-mono text-[#B3B3B3]">{p.jurisdiction}</div>
          </div>
          <div className="flex flex-wrap gap-2">
            {p.statutes.map(s => (
              <span key={s} className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-3 py-1.5 text-[10px] font-mono uppercase tracking-widest text-white/80">
                <ScrollText size={12} className="text-[#F5C518]"/> {s}
              </span>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          {p.trinity.map((a) => {
            const Icon = ICONS[a.id] || Coins;
            const ACCENT = a.id === "AU" ? "#F5C518" : a.id === "FMSCX" ? "#29ABE2" : "#22C55E";
            return (
              <div key={a.id} className="rounded-lg border border-white/10 bg-black/40 p-5 hover-lift" data-testid={`asset-${a.id}`}>
                <div className="flex items-start justify-between">
                  <div className="w-10 h-10 rounded-md grid place-items-center" style={{ background: `${ACCENT}22`, border: `1px solid ${ACCENT}55` }}>
                    <Icon size={18} color={ACCENT} />
                  </div>
                  <span className="text-[10px] font-mono text-[#22C55E]">● {a.status}</span>
                </div>
                <div className="mt-5">
                  <div className="font-display font-black text-2xl" style={{ color: ACCENT }}>{a.id}</div>
                  <div className="text-xs text-[#B3B3B3] mt-1">{a.class}</div>
                  <div className="mt-3 text-[11px] font-mono text-white/70 uppercase tracking-widest">{a.role}</div>
                  {a.units_oz && (
                    <div className="mt-3 text-sm text-white"><span className="text-[#F5C518] font-bold">{a.units_oz} oz</span> · hard money core</div>
                  )}
                  {a.issuer && (
                    <div className="mt-3 text-[11px] text-[#B3B3B3]">Issuer: {a.issuer}</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Tenements + Shield */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          {p.tenements.map(t => (
            <div key={t.name} className="rounded-lg border border-white/10 bg-black/40 p-4 flex items-center gap-3" data-testid={`tenement-${t.name.replace(/\s+/g,'-')}`}>
              <div className="w-9 h-9 rounded-md bg-[#22C55E]/15 border border-[#22C55E]/40 grid place-items-center">
                <MapPin size={16} className="text-[#22C55E]"/>
              </div>
              <div>
                <div className="font-display font-semibold text-sm">{t.name}</div>
                <div className="text-[10px] font-mono text-[#22C55E] uppercase tracking-widest">{t.status.replace(/_/g,' ')}</div>
              </div>
            </div>
          ))}
          <div className="rounded-lg border border-white/10 bg-black/40 p-4 flex items-center gap-3" data-testid="shield">
            <div className="w-9 h-9 rounded-md bg-[#29ABE2]/15 border border-[#29ABE2]/40 grid place-items-center">
              <Shield size={16} className="text-[#29ABE2]"/>
            </div>
            <div>
              <div className="font-display font-semibold text-sm">{p.shield.protocol}</div>
              <div className="text-[10px] font-mono text-[#29ABE2] uppercase tracking-widest">{p.shield.feature}</div>
            </div>
          </div>
        </div>

        <div className="mt-6 rounded-md border border-[#22C55E]/20 bg-[#22C55E]/5 p-4 text-xs text-[#B3B3B3]">
          <span className="text-[#22C55E] font-bold uppercase tracking-widest">Discharge Policy · </span>
          {p.discharge.policy}
        </div>
      </div>
    </section>
  );
}
