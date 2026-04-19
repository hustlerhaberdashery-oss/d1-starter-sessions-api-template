import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Copy, Check, Send, Twitter } from "lucide-react";
import { toast } from "sonner";

/**
 * Golden Link CTA — 1% Lifetime BTC Claim referral CTA.
 * Includes "Post Decree to X" button (copy-to-clipboard fallback while X creds pending).
 */
export default function GoldenLinkCTA() {
  const [referral, setReferral] = useState(null);
  const [decree, setDecree] = useState("");
  const [copied, setCopied] = useState(false);
  const [decreeCopied, setDecreeCopied] = useState(false);

  useEffect(() => {
    api.get("/referral").then(r => setReferral(r.data)).catch(()=>{});
    api.get("/dfx/reconciliation").then(r => setDecree(r.data.decree_text)).catch(()=>{});
  }, []);

  const copy = async (text, setter) => {
    try {
      await navigator.clipboard.writeText(text);
      setter(true);
      setTimeout(()=>setter(false), 2000);
    } catch { toast.error("Clipboard blocked — long-press to copy"); }
  };

  const code = referral?.referral_code || "SZN-2674-858946";
  const url = referral?.share_url || "https://app.thehustlerhaberdashery.com/r/SZN-2674-858946";
  const fullDecree = `${decree}\n\nGolden Link: ${url}`;
  const xIntent = `https://twitter.com/intent/tweet?text=${encodeURIComponent(fullDecree)}`;

  return (
    <div className="relative rounded-xl border border-[#F5C518]/40 p-6 overflow-hidden golden-link-bg" data-testid="golden-link-cta">
      <div className="absolute inset-0 chrome-shine opacity-20 pointer-events-none" />
      <div className="relative">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <div className="text-[10px] uppercase tracking-[0.3em] text-[#F5C518] font-bold">Golden Link · 1% Lifetime BTC Claim</div>
            <h3 className="font-display font-black text-2xl tracking-tighter mt-2">Recruit a Citizen. Earn Forever.</h3>
            <p className="text-xs text-[#B3B3B3] mt-1">Anyone who joins via your code pays you 1% of their lifetime SZN earnings — settled hourly to the BTC L1 anchor.</p>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-widest text-[#B3B3B3]">Your code</div>
            <div className="font-mono text-lg text-[#F5C518]" data-testid="golden-link-code">{code}</div>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2">
          <input readOnly value={url} className="flex-1 bg-black/60 border border-[#F5C518]/20 rounded-md px-3 py-2.5 text-xs font-mono text-white/90" data-testid="golden-link-url"/>
          <Button onClick={()=>copy(url, setCopied)} className="bg-[#F5C518] hover:bg-[#E0AF00] text-black rounded-md h-10 px-4 text-xs font-bold" data-testid="golden-link-copy-btn">
            {copied ? <><Check size={14} className="mr-1.5"/>Copied</> : <><Copy size={14} className="mr-1.5"/>Copy</>}
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          <a href={xIntent} target="_blank" rel="noreferrer" data-testid="post-decree-btn">
            <Button className="bg-black hover:bg-white/10 border border-white/20 text-white rounded-md h-10 px-4 text-xs font-bold">
              <Twitter size={14} className="mr-2"/> Post Decree to X
            </Button>
          </a>
          <Button onClick={()=>copy(fullDecree, setDecreeCopied)} variant="outline" className="bg-transparent border-white/20 hover:bg-white/5 text-white rounded-md h-10 px-4 text-xs font-bold" data-testid="copy-decree-btn">
            {decreeCopied ? <><Check size={14} className="mr-1.5"/>Decree Copied</> : <><Send size={14} className="mr-1.5"/>Copy Decree Text</>}
          </Button>
        </div>

        {referral && (
          <div className="mt-5 grid grid-cols-3 gap-3 text-xs">
            <Stat label="Lifetime Pct" value={`${referral.lifetime_pct}%`} color="#F5C518"/>
            <Stat label="Total Refs" value={referral.total_referrals} color="#22C55E"/>
            <Stat label="Earned (SZN)" value={referral.lifetime_commission_sznx} color="#29ABE2"/>
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, color }) {
  return (
    <div className="rounded-md border border-white/10 bg-black/40 p-3">
      <div className="text-[10px] uppercase tracking-widest text-[#B3B3B3]">{label}</div>
      <div className="font-display font-black text-xl mt-1" style={{ color }}>{value}</div>
    </div>
  );
}
