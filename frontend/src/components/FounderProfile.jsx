import React from "react";
import { Crown, ExternalLink, Sparkles, Hash } from "lucide-react";

/**
 * <FounderProfile /> — Founder spotlight + sovereign affiliate join CTA.
 *
 * The founder portrait is hosted on Emergent customer-assets. The
 * accompanying copy summarises who runs the Hustler Haberdashery /
 * FLIXX ENGINE empire and routes traffic to the Tangled affiliate
 * onboarding flow (`tdawgz32jr.tangled.com/join`).
 */
const FOUNDER_PHOTO =
  "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/1lkgiabr_3A05C64B-5892-478B-8566-E46D67F1B83Eremotefef03b8e4620d557fe80eb8416b9e19f320374f3-1-original.JPEG";

const AFFILIATE_URL = "https://tdawgz32jr.tangled.com/join";

export default function FounderProfile() {
  return (
    <section
      className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-14"
      data-testid="founder-profile"
    >
      <div className="rounded-2xl border border-[#F5C518]/30 bg-gradient-to-br from-zinc-950 via-black to-zinc-950 overflow-hidden">
        <div className="grid lg:grid-cols-[420px_1fr] gap-0">
          {/* Portrait */}
          <div className="relative bg-black">
            <img
              src={FOUNDER_PHOTO}
              alt="Shug White · Founder"
              className="w-full h-full object-cover object-top max-h-[640px]"
              loading="lazy"
              data-testid="founder-portrait"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/40 to-transparent h-32 lg:hidden" />
          </div>

          {/* Bio + CTA */}
          <div className="p-8 sm:p-12 flex flex-col justify-center">
            <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] font-bold mb-3 flex items-center gap-2">
              <Crown size={11} /> Founder · Suzerain · The Hustler Haberdashery
            </div>
            <h2 className="font-display font-black text-4xl sm:text-5xl tracking-tighter text-white leading-[0.95]">
              Shug White <span className="text-[#F5C518]">·</span> #shugwhite45
            </h2>
            <div className="mt-2 font-display font-bold text-xl text-zinc-400">
              Architect of FLIXX ENGINE · NFT.TV · Suzerain Flixx
            </div>

            <p className="mt-5 text-[14px] text-zinc-300 leading-relaxed">
              The founder of the Hustler Haberdashery sovereign empire — a
              vertically integrated stack of streetwear, OTT broadcast, on-chain
              tokenomics, and a self-hosted media vault. He built the Binge TV
              Awards, the FLIXX ENGINE, the Lex Loci sovereign-law library, and
              the Suzerain Flixx trading masterclass. One man. One signal.
              <span className="block mt-2 text-[#F5C518]">Music. Power. Sovereignty.</span>
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase tracking-widest">
              <span className="inline-flex items-center gap-1 px-2.5 h-7 rounded-full border border-[#F5C518]/40 text-[#F5C518] bg-[#F5C518]/5">
                <Hash size={9} /> bingetv
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 h-7 rounded-full border border-[#22D3EE]/40 text-[#22D3EE] bg-[#22D3EE]/5">
                <Hash size={9} /> shugwhite45
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 h-7 rounded-full border border-[#A855F7]/40 text-[#A855F7] bg-[#A855F7]/5">
                <Hash size={9} /> NFTDotTV
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 h-7 rounded-full border border-[#22C55E]/40 text-[#22C55E] bg-[#22C55E]/5">
                <Hash size={9} /> SuzerainFlixx
              </span>
            </div>

            <div className="mt-7 rounded-xl border border-[#F5C518]/40 bg-[#F5C518]/5 p-5">
              <div className="text-[10px] font-mono uppercase tracking-[0.28em] text-[#F5C518] font-bold mb-2 flex items-center gap-2">
                <Sparkles size={11} /> Sovereign Affiliate Program
              </div>
              <div className="font-display font-black text-xl text-white leading-tight">
                Join. Share. Earn commission on every transaction.
              </div>
              <p className="mt-2 text-[12px] text-zinc-400 leading-relaxed">
                Sign up to the Hustler Haberdashery affiliate program. Share your
                personal referral link — earn commission when your network creates
                an account and transacts. That's only the beginning.
              </p>
              <a
                href={AFFILIATE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 h-12 px-6 rounded-full bg-[#F5C518] hover:bg-[#FFD83D] text-black font-mono uppercase tracking-widest text-[12px] font-black"
                data-testid="founder-affiliate-cta"
              >
                Join Affiliate Program <ExternalLink size={13} />
              </a>
              <div className="mt-2 text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                Powered by Tangled · tdawgz32jr.tangled.com/join
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
