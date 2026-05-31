import React from "react";
import { Gift, ExternalLink } from "lucide-react";

/**
 * <CryptoComReferral /> — public referral promo for the founder's
 * Crypto.com onchain wallet. Anchored on Landing right before the
 * Sovereign DEX so first-time visitors can spin up a wallet and
 * receive the $25 bonus before bridging into /admirals-bridge.
 *
 * Referral target (locked):
 *   https://crypto.com/app/pjhtcgqymu
 */
const REF_URL = "https://crypto.com/app/pjhtcgqymu";

export default function CryptoComReferral() {
  return (
    <section
      className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-6"
      data-testid="cdc-referral"
    >
      <a
        href={REF_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="block relative overflow-hidden rounded-2xl border border-[#003D74]/60 bg-gradient-to-r from-[#001233] via-[#002D74] to-[#003D74] hover:from-[#001A4A] hover:via-[#003D8F] hover:to-[#0050A0] transition-colors shadow-[0_0_60px_-20px_rgba(0,82,255,0.6)]"
        data-testid="cdc-referral-cta"
      >
        <div className="relative grid sm:grid-cols-[80px_1fr_auto] items-center gap-5 px-5 sm:px-8 py-5">
          <div className="hidden sm:flex w-16 h-16 rounded-2xl bg-white/10 backdrop-blur items-center justify-center text-white">
            <Gift size={28} />
          </div>
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#A4C8FF] font-bold mb-1">
              ⛨ Sovereign Onboarding · Crypto.com Onchain Wallet
            </div>
            <h3 className="font-display font-black text-2xl sm:text-3xl tracking-tighter text-white leading-tight">
              Claim your <span className="text-[#F5C518]">$25 Crypto.com Bonus</span>
            </h3>
            <p className="text-[12px] sm:text-[13px] text-white/70 mt-1.5 max-w-2xl leading-relaxed">
              Spin up the wallet, fund $50 in CRO and the bonus lands in your
              account. Then bridge straight into <span className="text-[#F5C518] font-semibold">/admirals-bridge</span> and
              trade SZNX on Cronos mainnet.
            </p>
          </div>
          <div className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full bg-[#F5C518] text-black text-[12px] font-mono uppercase tracking-widest font-black whitespace-nowrap">
            Claim $25 <ExternalLink size={13} />
          </div>
        </div>
      </a>
    </section>
  );
}
