import React from "react";
import { Crown, ExternalLink, Sparkles, Check } from "lucide-react";

/**
 * <RespectTheHustlerTiers /> — Two-tier sovereign membership powered by
 * Stripe checkout. CTAs route directly to founder-owned Stripe payment
 * links (no platform fees, no middlemen).
 *
 *   TIER 1 → https://buy.stripe.com/00w8wQ4B94as3JM8H5aVa09
 *   TIER 2 → https://buy.stripe.com/3cIaEY3x5fTa5RU4qPaVa0a
 */
const TIERS = [
  {
    id: "tier-1",
    label: "Respect the Hustler · Tier 1",
    name: "Sovereign Citizen",
    price: "Tier 1",
    sub: "Entry · The Acknowledgment",
    href: "https://buy.stripe.com/00w8wQ4B94as3JM8H5aVa09",
    accent: "#22D3EE",
    perks: [
      "Suzerain newsletter · weekly briefings from the Founder",
      "Discord / Telegram member channel access",
      "Sovereign IP early-clone privileges (TELETRAN, BRC-20 Sentinel)",
      "Discount on Lex Loci product drops",
    ],
  },
  {
    id: "tier-2",
    label: "Respect the Hustler · Tier 2",
    name: "Sovereign Patron",
    price: "Tier 2",
    sub: "Patronage · The Throne Circle",
    href: "https://buy.stripe.com/3cIaEY3x5fTa5RU4qPaVa0a",
    accent: "#F5C518",
    badge: "Most Sovereign",
    perks: [
      "Everything in Tier 1",
      "Monthly Council voice broadcast (HERCULES / CEREBRO read your dispatch)",
      "Founder DM access · #shugwhite45 priority queue",
      "Watch-to-Earn multiplier bump · 1.5× SZNX yield on every stream",
      "Inclusion on the Live Patrons wall in `/transparency`",
    ],
  },
];

export default function RespectTheHustlerTiers() {
  return (
    <section
      className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-12"
      data-testid="respect-tiers"
    >
      <div className="flex items-baseline justify-between mb-6 border-b border-zinc-800 pb-3">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] font-bold mb-1 flex items-center gap-2">
            <Crown size={11} /> Respect The Hustler · Membership
          </div>
          <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tighter text-white leading-tight">
            Two tiers. <span className="text-[#F5C518]">Zero middlemen.</span>
          </h2>
          <p className="text-[12px] text-zinc-400 mt-1 max-w-2xl">
            Checkout runs directly on founder-owned Stripe links. Funds settle
            into Suzerain treasury · no platform fee, no DSP cut.
          </p>
        </div>
        <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 hidden sm:inline">
          Powered by Stripe
        </span>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {TIERS.map((t) => (
          <a
            key={t.id}
            href={t.href}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative rounded-2xl border bg-gradient-to-br from-zinc-950 via-black to-zinc-950 p-7 transition hover:scale-[1.01]"
            style={{ borderColor: `${t.accent}55` }}
            data-testid={`respect-tier-${t.id}`}
          >
            <div className="h-0.5 absolute top-0 inset-x-0 rounded-t-2xl" style={{ background: t.accent }} />
            {t.badge && (
              <div
                className="absolute -top-2.5 right-5 px-3 h-5 inline-flex items-center text-[9px] font-mono uppercase tracking-[0.28em] font-black rounded-full text-black"
                style={{ background: t.accent }}
              >
                <Sparkles size={9} className="mr-1" /> {t.badge}
              </div>
            )}

            <div className="text-[10px] font-mono uppercase tracking-[0.3em] font-bold" style={{ color: t.accent }}>
              {t.sub}
            </div>
            <h3 className="font-display font-black text-3xl tracking-tighter text-white mt-1 leading-tight">
              {t.name}
            </h3>
            <div className="text-[11px] font-mono uppercase tracking-widest text-zinc-500 mt-1">{t.label}</div>

            <ul className="mt-5 space-y-2">
              {t.perks.map((p, i) => (
                <li key={i} className="flex gap-2 text-[13px] text-zinc-300 leading-relaxed">
                  <Check size={14} className="shrink-0 mt-0.5" style={{ color: t.accent }} />
                  <span>{p}</span>
                </li>
              ))}
            </ul>

            <div
              className="mt-6 inline-flex items-center gap-2 h-12 px-6 rounded-full text-black font-mono uppercase tracking-widest text-[12px] font-black group-hover:brightness-110 transition"
              style={{ background: t.accent }}
            >
              Subscribe via Stripe <ExternalLink size={13} />
            </div>
          </a>
        ))}
      </div>

      <div className="mt-5 text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-600 text-center">
        ⛨ Both tiers checkout on Stripe · founder-owned · sovereign treasury settlement
      </div>
    </section>
  );
}
