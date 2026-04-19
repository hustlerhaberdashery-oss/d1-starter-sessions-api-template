import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Coins, ShieldCheck, Ban } from "lucide-react";

export default function MembershipSection() {
  const [tiers, setTiers] = useState(null);
  useEffect(() => { api.get("/membership/tiers").then(r => setTiers(r.data)).catch(()=>{}); }, []);
  if (!tiers) return null;

  const TierCard = ({ t, accent, zone }) => (
    <div className="bg-[#0A0A0E] p-8 corners hover-lift border-t border-white/5" data-testid={`tier-${zone}-${t.tier.replace(/\s+/g,'-')}`}>
      <div className="flex items-center justify-between">
        <span className="overline" style={{ color: accent }}>{zone}</span>
        <Coins size={16} style={{ color: accent }} />
      </div>
      <h3 className="font-display font-black text-2xl tracking-tighter mt-5">{t.tier}</h3>
      <div className="mt-3 font-mono text-sm text-[#8A8A93]">{t.access}</div>
      <div className="mt-8 flex items-baseline gap-2">
        <span className="font-display font-black text-4xl">${t.price_usd}</span>
        <span className="font-mono text-xs text-[#8A8A93]">/mo · or {t.price_sznx} SZN</span>
      </div>
      <Button className="mt-6 w-full bg-transparent border border-white/15 hover:text-white text-white rounded-none h-10 font-mono uppercase tracking-[0.2em] text-[10px]"
        style={{ borderColor: `${accent}55` }}
        onMouseEnter={(e)=>e.currentTarget.style.borderColor = accent}
        onMouseLeave={(e)=>e.currentTarget.style.borderColor = `${accent}55`}
        data-testid={`tier-cta-${t.tier.replace(/\s+/g,'-')}`}>
        Pay in SZN →
      </Button>
    </div>
  );

  return (
    <section id="membership" className="relative mx-auto max-w-[1400px] px-4 sm:px-8 py-28" data-testid="membership-section">
      <div className="flex items-end justify-between mb-14 flex-wrap gap-6">
        <div>
          <div className="overline mb-3">Membership · Crypto Only</div>
          <h2 className="font-display font-black text-4xl sm:text-5xl tracking-tighter">Citizen → Sovereign → Elite</h2>
          <p className="mt-4 font-mono text-xs text-[#8A8A93] max-w-lg">Two rails: <span className="text-[#00F0FF]">SZN Global</span> for the world, <span className="text-[#CCFF00]">WATU Africa</span> for the diaspora. Same access. Same ladder.</p>
        </div>
        <div className="flex flex-wrap gap-3 text-[10px] font-mono uppercase tracking-[0.28em]">
          {tiers.accepted.map(a => (<span key={a} className="border border-[#CCFF00]/30 text-[#CCFF00] px-3 py-1.5 flex items-center gap-2"><ShieldCheck size={12}/> {a}</span>))}
          {tiers.rejected.map(a => (<span key={a} className="border border-[#FF2A2A]/30 text-[#FF2A2A] px-3 py-1.5 flex items-center gap-2"><Ban size={12}/> {a}</span>))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-white/5 mb-px">
        {tiers.global.map(t => <TierCard key={t.tier} t={t} accent="#00F0FF" zone="SZN · GLOBAL" />)}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-white/5">
        {tiers.watu_africa.map(t => <TierCard key={t.tier} t={t} accent="#CCFF00" zone="WATU · AFRICA" />)}
      </div>

      {/* WATU onramp */}
      <div className="mt-12 border border-white/10 bg-white/[0.02] p-8 corners">
        <div className="overline !text-[#CCFF00]">WATU Onramp · Airtel / M-Pesa → SZN</div>
        <div className="mt-6 grid grid-cols-1 md:grid-cols-4 gap-px bg-white/5">
          {tiers.onramp_watu.map((step, i) => (
            <div key={i} className="bg-[#0A0A0E] p-6" data-testid={`onramp-step-${i+1}`}>
              <div className="font-display font-black text-3xl text-[#CCFF00]">0{i+1}</div>
              <p className="mt-3 font-mono text-xs text-white/80 leading-relaxed">{step}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
