import React from "react";
import { Gift, ExternalLink, Bitcoin, Sparkles, Coins } from "lucide-react";

/**
 * <AffiliateHub /> — Public referral hub. Every external link on the
 * Landing page passes through this component so attribution stays
 * under the founder's control.
 *
 *   1. Tangled Sovereign Affiliate     — tdawgz32jr.tangled.com/join
 *   2. Crypto.com Onchain ($25 bonus)  — crypto.com/app/pjhtcgqymu
 *   3. Bitcoin Wallet (BTC commission) — btcw.co ref a=6a69ebc5b5ec373f4259fb1ed84627ad
 */
const PROGRAMS = [
  {
    id: "tangled",
    title: "Sovereign Affiliate",
    sub: "Join · Share · Earn on every transaction",
    badge: "Suzerain · Tangled",
    href: "https://tdawgz32jr.tangled.com/join",
    cta: "Join Program",
    icon: Sparkles,
    accent: "#F5C518",
    background:
      "linear-gradient(135deg, #1a0f00 0%, #2d1a00 50%, #4d2d00 100%)",
  },
  {
    id: "cryptocom",
    title: "$25 Crypto.com Bonus",
    sub: "Crypto.com Onchain Wallet · #shugwhite45 ref",
    badge: "Crypto.com · Cronos",
    href: "https://crypto.com/app/pjhtcgqymu",
    cta: "Claim $25",
    icon: Gift,
    accent: "#4D8BFF",
    background:
      "linear-gradient(135deg, #001233 0%, #002D74 60%, #003D8F 100%)",
  },
  {
    id: "btcwallet",
    title: "Earn Bitcoin",
    sub: "BitcoinWallet.com referral · Commission on referral transactions + sub-referrals",
    badge: "BTC L1",
    href: "https://btcw.co?a=6a69ebc5b5ec373f4259fb1ed84627ad&l=49015ffef",
    cta: "Open Wallet",
    icon: Bitcoin,
    accent: "#F59E0B",
    background:
      "linear-gradient(135deg, #1a0f00 0%, #3d2105 50%, #6b3a00 100%)",
  },
];

export default function AffiliateHub() {
  return (
    <section
      className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-12"
      data-testid="affiliate-hub"
    >
      <div className="flex items-baseline justify-between mb-5 border-b border-zinc-800 pb-3">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] font-bold mb-1 flex items-center gap-2">
            <Coins size={11} /> Referral Engine · #bingetv #shugwhite45 #NFTDotTV
          </div>
          <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tighter text-white leading-tight">
            Three tracks. <span className="text-[#F5C518]">Three payouts.</span>
          </h2>
        </div>
        <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 hidden sm:inline">
          {PROGRAMS.length} programs
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PROGRAMS.map((p) => {
          const Icon = p.icon;
          return (
            <a
              key={p.id}
              href={p.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative overflow-hidden rounded-2xl border border-zinc-800 hover:border-[var(--accent)] transition-colors p-6 block min-h-[200px] flex flex-col justify-between"
              style={{ background: p.background, "--accent": p.accent }}
              data-testid={`affiliate-${p.id}`}
            >
              <div className="flex items-start justify-between">
                <div
                  className="w-12 h-12 rounded-xl flex items-center justify-center backdrop-blur"
                  style={{ background: `${p.accent}33`, color: p.accent }}
                >
                  <Icon size={22} />
                </div>
                <span
                  className="text-[9px] font-mono uppercase tracking-[0.25em] px-2 py-1 rounded border"
                  style={{ borderColor: `${p.accent}55`, color: p.accent }}
                >
                  {p.badge}
                </span>
              </div>
              <div>
                <h3 className="font-display font-black text-2xl tracking-tighter text-white leading-tight">
                  {p.title}
                </h3>
                <p className="mt-1.5 text-[12px] text-white/70 leading-relaxed">
                  {p.sub}
                </p>
                <div
                  className="mt-4 inline-flex items-center gap-1.5 h-10 px-5 rounded-full text-black font-mono uppercase tracking-widest text-[11px] font-black group-hover:brightness-110 transition"
                  style={{ background: p.accent }}
                >
                  {p.cta} <ExternalLink size={12} />
                </div>
              </div>
            </a>
          );
        })}
      </div>

      <div className="mt-5 text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-600 text-center">
        ⛨ Only Crypto.com, Bitcoin Wallet & Tangled affiliate links route off-platform · everything else streams from the Suzerain vault
      </div>
    </section>
  );
}
