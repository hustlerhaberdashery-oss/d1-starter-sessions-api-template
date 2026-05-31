import React from "react";
import { CreditCard, Bitcoin, Banknote, ArrowRightLeft, ShieldCheck } from "lucide-react";

/**
 * <PaymentsAccepted /> — public proof that Hustler Haberdashery LLC, as a
 * Financial Transaction Processing unit + Central Bank operator, accepts
 * value across every major sovereign rail.
 *
 * Rails:
 *   · Stripe       — Tier 1 + Tier 2 subscriptions (USD card / ACH / Apple Pay / Google Pay)
 *   · Crypto.com   — Onchain wallet · CRO + SZNX on Cronos
 *   · SZN Router   — Direct SZNX swap on Cronos mainnet
 *   · BitcoinWallet— BTC L1 settlement
 *   · WordPress    — Subscription via WordPress Suite (Meta Business)
 */

const RAILS = [
  {
    id: "stripe",
    name: "Stripe",
    sub: "USD · Card · ACH · Apple Pay · Google Pay",
    note: "Tier 1 + Tier 2 subscriptions. PCI-DSS Level 1. SCA-compliant.",
    icon: CreditCard,
    accent: "#635BFF",
  },
  {
    id: "cdc",
    name: "Crypto.com Onchain",
    sub: "CRO · SZNX · USDT on Cronos",
    note: "Founder referral · $25 onboarding bonus · in-app KYC.",
    icon: Banknote,
    accent: "#4D8BFF",
  },
  {
    id: "szn-router",
    name: "SZN Router · Cronos",
    sub: "Direct on-chain SZNX swap",
    note: "Self-custody · ethers.js · no centralized gatekeeper.",
    icon: ArrowRightLeft,
    accent: "#22C55E",
  },
  {
    id: "bitcoin-wallet",
    name: "Bitcoin Wallet",
    sub: "BTC L1 · btcw.co",
    note: "Pay in pure satoshis · founder commission on referrals.",
    icon: Bitcoin,
    accent: "#F59E0B",
  },
];

export default function PaymentsAccepted() {
  return (
    <section
      className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-12"
      data-testid="payments-accepted"
    >
      <div className="flex items-baseline justify-between mb-6 border-b border-zinc-800 pb-3">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] font-bold mb-1 flex items-center gap-2">
            <ShieldCheck size={11} /> Hustler Haberdashery LLC · Financial Transaction Processing Unit
          </div>
          <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tighter text-white leading-tight">
            Pay any way. <span className="text-[#F5C518]">Sovereign rails only.</span>
          </h2>
          <p className="text-[12px] text-zinc-400 mt-1 max-w-2xl">
            PA Business Filing confirms the LLC operates as a Financial Transaction
            Processing unit and a Central Bank. Council usage and Sovereign
            Patron subscriptions are billable in any of the rails below.
          </p>
        </div>
        <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 hidden sm:inline">
          PCI · KYC · SCA
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {RAILS.map((r) => {
          const Icon = r.icon;
          return (
            <div
              key={r.id}
              className="rounded-xl border bg-gradient-to-br from-zinc-950 to-black p-5 hover:border-[var(--c)] transition"
              style={{ borderColor: `${r.accent}55`, "--c": r.accent }}
              data-testid={`payments-rail-${r.id}`}
            >
              <div className="w-11 h-11 rounded-lg flex items-center justify-center" style={{ background: `${r.accent}22`, color: r.accent }}>
                <Icon size={18} />
              </div>
              <div className="font-display font-bold text-lg text-white mt-3 leading-tight">{r.name}</div>
              <div className="text-[10px] font-mono uppercase tracking-widest mt-0.5" style={{ color: r.accent }}>
                {r.sub}
              </div>
              <p className="mt-3 text-[11px] text-zinc-400 leading-relaxed">{r.note}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-5 text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-600 text-center">
        ⛨ Council usage billable on all rails · founder + sovereign-tier admins unmetered
      </div>
    </section>
  );
}
