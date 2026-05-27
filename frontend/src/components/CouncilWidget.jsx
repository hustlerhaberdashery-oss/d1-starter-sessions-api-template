import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Crown, Zap, Send, X, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";

const ICONS = { Crown, Zap, Send };

export default function CouncilWidget() {
  const [council, setCouncil] = useState([]);
  const [bond, setBond] = useState(null);
  const [open, setOpen] = useState(null); // entity id
  const [overclock, setOverclock] = useState({ active: false, remaining_sec: 0, cooldown_remaining_sec: 0 });
  const [referral, setReferral] = useState(null);
  const [copied, setCopied] = useState(false);
  const [sectors, setSectors] = useState([]);
  const nav = useNavigate();

  useEffect(() => {
    api.get("/council").then(r => { setCouncil(r.data.council); setBond(r.data.bond); }).catch(()=>{});
    refreshOverclock();
    const t = setInterval(refreshOverclock, 5000);
    return () => clearInterval(t);
  }, []);

  const refreshOverclock = async () => {
    try { const { data } = await api.get("/sznx/overclock/status"); setOverclock(data); } catch {}
  };

  const open_entity = async (entity) => {
    setOpen(entity);
    if (entity.id === "MERCURY") {
      try { const { data } = await api.get("/referral"); setReferral(data); } catch {}
    }
    if (entity.id === "SOLOMON") {
      try { const { data } = await api.get("/content/sectors"); setSectors(data.sectors || []); } catch {}
    }
  };

  const fireZeus = async () => {
    try {
      const { data } = await api.post("/sznx/overclock", {});
      if (data.activated) {
        toast.success("⚡ Overclock active — 2× SZN for 60s");
        refreshOverclock();
      } else {
        const m = Math.floor(data.next_available_in_sec / 60);
        toast.error(`Zeus is recharging — ${m} min cooldown`);
      }
    } catch { toast.error("Overclock unavailable"); }
  };

  const enterSector = (sector) => {
    setOpen(null);
    toast.success(`▸ Entering ${sector.name} · ${sector.earn_bonus}× yield`);
    if (sector.route) nav(sector.route);
  };

  const copyCode = () => {
    if (!referral) return;
    navigator.clipboard.writeText(referral.share_url);
    setCopied(true);
    setTimeout(()=>setCopied(false), 2000);
  };

  return (
    <>
      <section className="mx-auto max-w-[1440px] px-4 sm:px-10 pb-6" data-testid="council-widget">
        <div className="flex items-end justify-between mb-5 gap-4">
          <div>
            <div className="text-[11px] uppercase tracking-[0.3em] text-[#29ABE2] font-bold">The Council</div>
            <h3 className="font-display font-black text-2xl tracking-tighter mt-1">Interactive Utility Entities</h3>
          </div>
          {overclock.active && (
            <div className="px-3 py-1.5 rounded-full bg-[#29ABE2]/15 border border-[#29ABE2]/40 text-[11px] font-bold text-[#29ABE2] flex items-center gap-2 animate-pulse" data-testid="overclock-pill">
              <Zap size={12}/> ⚡ 2× ACTIVE · {overclock.remaining_sec}s
            </div>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {council.map(c => {
            const Icon = ICONS[c.icon] || Crown;
            return (
              <button key={c.id} onClick={() => open_entity(c)}
                className="text-left rounded-xl border border-white/10 bg-[#141414] p-5 hover:bg-[#1A1A1A] hover:border-white/25 transition group hover-lift"
                data-testid={`council-entity-${c.id}`}>
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-md grid place-items-center"
                    style={{ background: `${c.color}22`, border: `1px solid ${c.color}55` }}>
                    <Icon size={20} color={c.color} />
                  </div>
                  <div>
                    <div className="font-display font-bold text-base">{c.name}</div>
                    <div className="text-[11px] text-[#B3B3B3]">{c.role}</div>
                  </div>
                </div>
                <p className="mt-4 text-xs text-[#B3B3B3] leading-relaxed">{c.utility}</p>
                <div className="mt-4 text-[11px] uppercase tracking-widest font-semibold group-hover:text-white transition" style={{ color: c.color }}>Engage →</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Modal */}
      {open && (
        <div className="fixed inset-0 z-[80] bg-black/80 backdrop-blur grid place-items-center p-4" onClick={()=>setOpen(null)} data-testid="council-modal">
          <div className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-[#0F0F0F] p-8" onClick={(e)=>e.stopPropagation()}>
            <button onClick={()=>setOpen(null)} className="absolute top-4 right-4 text-[#B3B3B3] hover:text-white" data-testid="council-modal-close"><X size={18}/></button>
            <div className="text-[11px] uppercase tracking-[0.3em] font-bold" style={{ color: open.color }}>{open.role}</div>
            <h3 className="font-display font-black text-3xl tracking-tighter mt-2">{open.name}</h3>
            <p className="mt-3 text-sm text-[#B3B3B3]">{open.utility}</p>

            {/* Per-entity body */}
            {open.id === "ZEUS" && (
              <div className="mt-6 space-y-4">
                <div className="rounded-lg border border-[#29ABE2]/30 bg-[#29ABE2]/5 p-4 text-xs">
                  <div className="font-semibold text-[#29ABE2]">Lightning-Strike Multiplier</div>
                  <div className="mt-1 text-[#B3B3B3]">×2 SZN earn for 60 seconds. 6-hour cooldown between strikes.</div>
                </div>
                {overclock.cooldown_remaining_sec > 0 && !overclock.active && (
                  <div className="text-[11px] text-[#F5C518] font-mono">Cooldown: {Math.floor(overclock.cooldown_remaining_sec/60)} min remaining</div>
                )}
                <Button onClick={fireZeus} disabled={overclock.cooldown_remaining_sec > 0 && !overclock.active}
                  className="w-full bg-[#29ABE2] hover:bg-[#1E8EC1] text-white rounded-md h-11 font-bold" data-testid="zeus-overclock-btn">
                  <Zap size={16} className="mr-2"/> {overclock.active ? `Active — ${overclock.remaining_sec}s left` : "Fire Overclock (2× · 60s)"}
                </Button>
              </div>
            )}

            {open.id === "MERCURY" && (
              <div className="mt-6 space-y-4">
                <div className="rounded-lg border border-[#22C55E]/30 bg-[#22C55E]/5 p-4 text-xs">
                  <div className="font-semibold text-[#22C55E]">1% Lifetime Golden Handshake</div>
                  <div className="mt-1 text-[#B3B3B3]">Every direct referral pays you 1% of their SZN earnings — forever. Sub-millisecond settlement on the DFX ledger.</div>
                </div>
                {referral && (
                  <>
                    <div className="rounded-md border border-white/10 bg-black/50 p-4">
                      <div className="text-[10px] uppercase tracking-widest text-[#B3B3B3]">Your code</div>
                      <div className="font-mono text-lg text-[#22C55E] mt-1" data-testid="referral-code">{referral.referral_code}</div>
                      <div className="mt-3 flex items-center gap-2">
                        <input readOnly value={referral.share_url} className="flex-1 bg-black/60 border border-white/10 rounded px-3 py-2 text-xs font-mono text-white/80" data-testid="referral-url"/>
                        <Button onClick={copyCode} className="bg-white text-black hover:bg-white/90 rounded h-9 px-3 text-xs font-bold" data-testid="referral-copy-btn">
                          {copied ? <Check size={14}/> : <Copy size={14}/>}
                        </Button>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="rounded border border-white/10 bg-black/40 p-3">
                        <div className="text-[10px] uppercase tracking-widest text-[#B3B3B3]">Lifetime Pct</div>
                        <div className="font-display font-black text-2xl text-[#22C55E]">{referral.lifetime_pct}%</div>
                      </div>
                      <div className="rounded border border-white/10 bg-black/40 p-3">
                        <div className="text-[10px] uppercase tracking-widest text-[#B3B3B3]">Total Refs</div>
                        <div className="font-display font-black text-2xl">{referral.total_referrals}</div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {open.id === "SOLOMON" && (
              <div className="mt-6 space-y-3" data-testid="solomon-ziggurat">
                <div className="rounded-lg border border-[#F5C518]/30 bg-[#F5C518]/5 p-4 text-xs">
                  <div className="font-semibold text-[#F5C518]">The Ziggurat · 8 Sectors of the Empire</div>
                  <div className="mt-1 text-[#B3B3B3]">Stacked by yield multiplier. Tap any tier to enter that surface — your next watch-ping is credited there.</div>
                </div>
                {sectors.length === 0 ? (
                  <div className="rounded-md border border-white/10 bg-black/40 p-4 text-xs text-[#B3B3B3]">Loading the geometric framework…</div>
                ) : (
                  <div className="space-y-1.5">
                    {[...sectors].sort((a, b) => (b.earn_bonus || 1) - (a.earn_bonus || 1)).map((s, i) => {
                      const bonus = Number(s.earn_bonus || 1);
                      // Ziggurat: top tiers are widest. Highest bonus = widest band.
                      const width = `${Math.min(100, 60 + (sectors.length - i) * 5)}%`;
                      return (
                        <button
                          key={s.id}
                          onClick={() => enterSector(s)}
                          className="block group transition-all hover:translate-x-1 mx-auto"
                          style={{ width }}
                          data-testid={`solomon-sector-${s.id.toLowerCase()}`}
                        >
                          <div
                            className="flex items-center justify-between gap-3 px-4 py-3 rounded-md border bg-gradient-to-r from-black to-zinc-950 group-hover:border-white/40 transition-colors"
                            style={{ borderColor: `${s.color}55` }}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ background: s.color, boxShadow: `0 0 12px ${s.color}` }}
                              />
                              <div className="text-left min-w-0">
                                <div className="font-display font-bold text-sm truncate" style={{ color: s.color }}>{s.name}</div>
                                <div className="text-[10px] text-[#B3B3B3] truncate">{s.description}</div>
                              </div>
                            </div>
                            <div className="shrink-0 text-right">
                              <div className="text-[9px] uppercase tracking-[0.2em] text-[#B3B3B3]">yield</div>
                              <div className="font-display font-black text-base" style={{ color: s.color }}>{bonus.toFixed(1)}×</div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
                <div className="pt-2 text-[10px] font-mono uppercase tracking-[0.25em] text-[#B3B3B3]/60 text-center">
                  Architect · Suzerain · {sectors.length} sectors live
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
