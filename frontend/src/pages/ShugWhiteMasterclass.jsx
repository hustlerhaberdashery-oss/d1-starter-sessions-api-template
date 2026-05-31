import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, TrendingUp, Shield, Coins, BookOpen, Flame, ExternalLink,
  AlertTriangle, ChevronRight, Crown, Brain, Target,
} from "lucide-react";

/**
 * /shug-white-masterclass — THE REAL SHUG WHITE investment strategy briefs.
 *
 * Three flagship portfolio doctrines authored by Shug White (founder,
 * Hustler Haberdashery · Suzerain Flixx · Architect of FLIXX ENGINE):
 *
 *   I.   Aggressive Growth · AI Infrastructure + Grid Modernization
 *   II.  Balanced · Core-Satellite with Bitcoin & Gold Hedges
 *   III. High-APY 2026 · Regulation-Forward Crypto + RWA Tokenization
 *
 * Plus behavioral defense + tax-aware asset location.
 *
 * Hashtags: #shugwhite45 #THEREALSHUGWHITE #SuzerainFlixx #bingetv
 * Affiliate routes: Tangled · Crypto.com · BitcoinWallet
 */

const FOUNDER_PHOTO =
  "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/1lkgiabr_3A05C64B-5892-478B-8566-E46D67F1B83Eremotefef03b8e4620d557fe80eb8416b9e19f320374f3-1-original.JPEG";

const FB_PAGE = "https://www.facebook.com/THEREALSHUGWHITE";
const TANGLED  = "https://tdawgz32jr.tangled.com/join";
const CDC_REF  = "https://crypto.com/app/pjhtcgqymu";
const BTCW_REF = "https://btcw.co?a=6a69ebc5b5ec373f4259fb1ed84627ad&l=49015ffef";

const BRIEFS = [
  {
    id: "aggressive-growth",
    label: "Brief I",
    title: "Aggressive Growth with a Defensive Edge",
    sub: "AI Infrastructure × Grid Modernization × Undervalued Blue-Chip",
    icon: TrendingUp,
    accent: "#F5C518",
    summary:
      "A two-front offensive: capitalize on the enterprise AI boom (semis, cloud, robotics) while anchoring with the physical grid + utility build-out that powers it. Policy-driven capex creates a predictable runway.",
    pillars: [
      {
        h: "Offensive · AI Infrastructure & Adoption",
        b: "Fidelity Select Semiconductors (FSELX), Microsoft (MSFT). Risk: pure-play AI valuations exceed dot-com peaks on price-to-sales multiples.",
      },
      {
        h: "Defensive · Power & Grid Modernization",
        b: "Utilities + grid equipment + electrical engineering firms riding multi-year, policy-driven capex. Risk: execution delays, regulatory whiplash.",
      },
      {
        h: "Stabilizer · Blue-Chip Quality + Value",
        b: "Danaher (DHR), Merck (MRK), S&P Global (SPGI), Fundsmith Equity. Lags in a pure tech rally, hedges a regime shift.",
      },
    ],
    splits: [
      { name: "AI Tech",        pct: 50, color: "#F5C518" },
      { name: "Grid / Power",   pct: 30, color: "#22D3EE" },
      { name: "Blue-Chip Value",pct: 20, color: "#22C55E" },
    ],
    risks: [
      "AI valuation bubble · sentiment shifts can trigger severe corrections",
      "Capital-intensity trap · if AI demand misses estimates, shareholder returns suffer",
      "Magnificent-Seven concentration · narrow leadership = portfolio fragility",
    ],
  },
  {
    id: "balanced",
    label: "Brief II",
    title: "Balanced · Core-Satellite",
    sub: "Conservative Multi-Asset Core + Targeted Tech & Crypto Satellites",
    icon: Shield,
    accent: "#22D3EE",
    summary:
      "Reduces volatility without abandoning conviction. 45-65% Core = diversified multi-asset ETFs + gold + protected cash. 35-55% Satellite = QQQ, NVDA/NFLX/BLK + Protected Bitcoin ETFs.",
    pillars: [
      {
        h: "Core 45% · Multi-Asset Anchor",
        b: "iShares Core Conservative Allocation (AOK) + Vanguard Total Stock (VTI). Gold/Silver via GLD + SLV. Protected Cash via HYSA + Money Market Funds (Fidelity, Vanguard).",
      },
      {
        h: "Satellite 25% · Tech & Innovation",
        b: "Invesco QQQ Trust (QQQ) — 100 innovators in one ticker. Controlled stock picks: NVIDIA (NVDA), Netflix (NFLX), BlackRock (BLK).",
      },
      {
        h: "Satellite 15% · Protected Digital Assets",
        b: "Calamos Laddered Protected Bitcoin ETFs · CBOL (100% protection, ~10% cap) · CBXL (90%/~26%) · CBTL (80%/~46%). Plus Grayscale GBTC for direct spot.",
      },
      {
        h: "Defensive 15% · Energy & Dividends",
        b: "Undervalued energy + basic materials may rebound in the late business cycle. Mature dividend payers smooth returns.",
      },
    ],
    splits: [
      { name: "Core Multi-Asset", pct: 35, color: "#22D3EE" },
      { name: "Cash + Gold",      pct: 15, color: "#FCD34D" },
      { name: "QQQ + Stocks",     pct: 25, color: "#F5C518" },
      { name: "Protected BTC",    pct: 15, color: "#F97316" },
      { name: "Defensive",        pct: 10, color: "#22C55E" },
    ],
    risks: [
      "Tech concentration creep via QQQ + single-stock overlap",
      "Bitcoin ETF caps limit upside in vertical runs",
      "Inflation outpaces conservative-allocation yield",
    ],
  },
  {
    id: "high-apy-2026",
    label: "Brief III",
    title: "High-APY 2026 · Regulation-Forward",
    sub: "Crypto Staking ETFs + Tokenized Real-World Assets + International Yield",
    icon: Coins,
    accent: "#A855F7",
    summary:
      "Built for the late-2025 regulatory shift — staking ETFs, tokenized treasuries, and international dividend yield where the dollar may weaken. Blended yield estimate: 9-11%.",
    pillars: [
      {
        h: "Pillar 1 · Digital Asset & Crypto Yield (30%)",
        b: "NEOS Bitcoin High Income (BTCI) — covered-call writing, ~27% distribution. Bitwise Solana Staking (BSOL, 6.74% staking reward). Grayscale Ethereum Staking (ETHE, ~4.17%). Bitwise 10 Crypto Index (BITW).",
      },
      {
        h: "Pillar 2 · Tokenized Real-World Assets (20%)",
        b: "BlackRock USD Institutional Digital Liquidity Fund (BUIDL) + Franklin OnChain Money Fund (BENJI, ~4.1%). Tokenized private credit via Securitize / INX / Republic Note (NOTE).",
      },
      {
        h: "Pillar 3 · International + Currency (50%)",
        b: "iShares U.S. Equity Factor Rotation (DYNF), international dividend ETFs (CAD/AUD telecom & energy royalty, 6-8% yields). Currency hedge via CAD/AUD exposure.",
      },
    ],
    splits: [
      { name: "Crypto Yield ETFs",   pct: 30, color: "#A855F7" },
      { name: "Tokenized RWAs",      pct: 20, color: "#22D3EE" },
      { name: "International + Curr",pct: 50, color: "#F5C518" },
    ],
    risks: [
      "ETF distribution yields are not guaranteed · BTCI's 27% can compress",
      "Tokenized RWA platforms require accreditation + platform diligence",
      "USD strength snap-back can erase international + currency gains",
    ],
  },
];

const PSYCHOLOGY = [
  {
    h: "Diversification Paradox",
    b: "Concentration builds fortunes. Diversification preserves them. Know which phase you're in. Netflix's co-founder sold shares regularly to lock in lasting security.",
  },
  {
    h: "Time-in-Market Beats Timing",
    b: "Missing the 10 best days over 20 years cuts portfolio returns by 50%+. The damage is emotional reaction, not market drawdowns.",
  },
  {
    h: "Performance Chasing is a Trap",
    b: "Last year's #1 fund is statistically likely to lag the next. Buying recent winners is buying high.",
  },
  {
    h: "Run a Premortem",
    b: "Before any investment, write: 'If this fails in 5 years, what went wrong?' Combats overconfidence + confirmation bias.",
  },
];

const ASSET_LOCATION = [
  {
    h: "Roth IRA / Roth 401(k)",
    b: "Highest-growth assets · growth stocks, aggressive active strategies. Tax-free compounding + tax-free withdrawal.",
  },
  {
    h: "Traditional IRA / 401(k)",
    b: "Tax-inefficient income generators · taxable bonds, REITs, high-yield ETFs. Defer ordinary-income taxation.",
  },
  {
    h: "Taxable Brokerage",
    b: "Tax-efficient long-term holds · index ETFs, low-turnover funds, municipal bonds, equities you'll hold 5+ years.",
  },
];

export default function ShugWhiteMasterclass() {
  const [activeId, setActiveId] = useState(BRIEFS[0].id);
  const active = BRIEFS.find((b) => b.id === activeId);
  const ActiveIcon = active.icon;

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <div className="sticky top-0 z-30 backdrop-blur-xl bg-black/80 border-b border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 h-14 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-zinc-400 hover:text-white" data-testid="masterclass-back">
            <ArrowLeft size={14} /> Hustler Haberdashery
          </Link>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">
            /shug-white-masterclass · The Real Shug White
          </div>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500">3 Briefs · 0 Fluff</div>
        </div>
      </div>

      {/* HERO */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-12 pb-8" data-testid="masterclass-hero">
        <div className="grid lg:grid-cols-[200px_1fr] gap-6 items-start">
          <img
            src={FOUNDER_PHOTO}
            alt="Shug White"
            className="w-44 h-44 lg:w-full lg:h-auto rounded-2xl object-cover object-top border border-zinc-800"
            loading="lazy"
            data-testid="masterclass-portrait"
          />
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] mb-2 flex items-center gap-2">
              <Crown size={11} /> THE REAL SHUG WHITE · Suzerain Flixx · #shugwhite45
            </div>
            <h1 className="font-display font-black text-5xl sm:text-6xl tracking-tighter text-white">
              Shug White <span className="text-[#F5C518]">Masterclass</span>
            </h1>
            <p className="mt-3 text-base sm:text-lg text-zinc-400 max-w-2xl leading-relaxed">
              Three operating doctrines for capital under the 2026 regime — aggressive
              growth on the AI boom, a balanced core-satellite, and a regulation-forward
              high-APY stack. Authored, sourced, and signed by Shug White.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 items-center">
              <a
                href={FB_PAGE}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[#1877F2] hover:bg-[#0D63D7] text-white font-mono uppercase tracking-widest text-[11px] font-black"
                data-testid="masterclass-fb"
              >
                Follow on Facebook <ExternalLink size={12} />
              </a>
              <a
                href={TANGLED}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 h-10 px-5 rounded-full bg-[#F5C518] hover:bg-[#FFD83D] text-black font-mono uppercase tracking-widest text-[11px] font-black"
                data-testid="masterclass-affiliate"
              >
                Join Affiliate <ExternalLink size={12} />
              </a>
              <Link
                to="/admirals-bridge"
                className="inline-flex items-center gap-2 h-10 px-5 rounded-full border border-[#F5C518] text-[#F5C518] hover:bg-[#F5C518] hover:text-black font-mono uppercase tracking-widest text-[11px] font-black transition"
                data-testid="masterclass-trade"
              >
                Trade SZNX <ChevronRight size={12} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* BRIEF SELECTOR */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-4" data-testid="masterclass-tabs">
        <div className="grid sm:grid-cols-3 gap-3">
          {BRIEFS.map((b) => {
            const Icon = b.icon;
            const isActive = b.id === activeId;
            return (
              <button
                key={b.id}
                onClick={() => setActiveId(b.id)}
                className={`rounded-xl border p-4 text-left transition bg-gradient-to-br from-zinc-950 to-black ${isActive ? "ring-2" : ""}`}
                style={{ borderColor: isActive ? b.accent : "#27272a" }}
                data-testid={`masterclass-tab-${b.id}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center"
                    style={{ background: `${b.accent}22`, color: b.accent }}
                  >
                    <Icon size={18} />
                  </div>
                  <span className="text-[9px] font-mono uppercase tracking-[0.28em] text-zinc-500">{b.label}</span>
                </div>
                <div className="font-display font-bold text-lg text-white leading-tight">{b.title}</div>
                <div className="text-[10px] font-mono uppercase tracking-widest mt-1" style={{ color: b.accent }}>{b.sub}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ACTIVE BRIEF */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 py-8" data-testid={`masterclass-brief-${active.id}`}>
        <div className="rounded-2xl border bg-gradient-to-br from-zinc-950 to-black overflow-hidden" style={{ borderColor: `${active.accent}55` }}>
          <div className="h-1" style={{ background: active.accent }} />
          <div className="p-6 sm:p-8">
            <div className="flex items-start gap-4 mb-5">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                style={{ background: `${active.accent}22`, color: active.accent }}
              >
                <ActiveIcon size={22} />
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.28em]" style={{ color: active.accent }}>
                  {active.label} · {active.sub}
                </div>
                <h2 className="font-display font-black text-3xl sm:text-4xl tracking-tighter text-white mt-1">
                  {active.title}
                </h2>
                <p className="mt-3 text-[13px] text-zinc-300 leading-relaxed max-w-3xl">{active.summary}</p>
              </div>
            </div>

            <div className="grid lg:grid-cols-[1fr_280px] gap-6">
              <div className="space-y-4">
                <h3 className="font-mono text-xs uppercase tracking-[0.28em] text-zinc-500 flex items-center gap-2">
                  <Target size={11} /> Pillars
                </h3>
                {active.pillars.map((p, i) => (
                  <div key={i} className="rounded-lg border border-zinc-800 bg-black p-4">
                    <div className="font-display font-bold text-base text-white">{p.h}</div>
                    <div className="text-[12px] text-zinc-400 mt-1 leading-relaxed">{p.b}</div>
                  </div>
                ))}
              </div>

              <div>
                <h3 className="font-mono text-xs uppercase tracking-[0.28em] text-zinc-500 mb-3">Allocation</h3>
                <div className="rounded-lg border border-zinc-800 bg-black p-4 space-y-3">
                  {active.splits.map((s) => (
                    <div key={s.name}>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-zinc-300">{s.name}</span>
                        <span className="font-mono font-bold" style={{ color: s.color }}>{s.pct}%</span>
                      </div>
                      <div className="h-1.5 bg-zinc-900 rounded-full overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${s.pct}%`, background: s.color }} />
                      </div>
                    </div>
                  ))}
                </div>

                <h3 className="font-mono text-xs uppercase tracking-[0.28em] text-zinc-500 mt-5 mb-2 flex items-center gap-1.5">
                  <AlertTriangle size={11} className="text-amber-400" /> Risks
                </h3>
                <ul className="space-y-2 text-[11px] text-zinc-400 leading-relaxed">
                  {active.risks.map((r, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-amber-400 shrink-0">·</span> {r}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PSYCHOLOGY · ASSET LOCATION */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 py-8 grid lg:grid-cols-2 gap-6" data-testid="masterclass-supplement">
        <div className="rounded-xl border border-zinc-800 bg-gradient-to-br from-zinc-950 to-black p-6">
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518] mb-2 flex items-center gap-2">
            <Brain size={11} /> Behavioral Defense
          </div>
          <h3 className="font-display font-black text-2xl tracking-tight text-white">
            The biggest risk isn't the market. It's you.
          </h3>
          <div className="mt-4 space-y-3">
            {PSYCHOLOGY.map((p, i) => (
              <div key={i} className="border-l-2 border-[#F5C518]/40 pl-3">
                <div className="font-display font-bold text-sm text-white">{p.h}</div>
                <div className="text-[12px] text-zinc-400 mt-0.5 leading-relaxed">{p.b}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-gradient-to-br from-zinc-950 to-black p-6">
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#22D3EE] mb-2 flex items-center gap-2">
            <BookOpen size={11} /> Asset Location Alpha
          </div>
          <h3 className="font-display font-black text-2xl tracking-tight text-white">
            Where you hold it matters more than what you hold.
          </h3>
          <p className="text-[12px] text-zinc-400 mt-2 leading-relaxed">
            Morningstar: thoughtful asset location can add <span className="text-white">+$112,000</span> to a $1M portfolio's bequest.
            J.P. Morgan: <span className="text-white">+0.2-0.5% annually</span>. That compounds.
          </p>
          <div className="mt-4 space-y-3">
            {ASSET_LOCATION.map((a, i) => (
              <div key={i} className="border-l-2 border-[#22D3EE]/40 pl-3">
                <div className="font-display font-bold text-sm text-white">{a.h}</div>
                <div className="text-[12px] text-zinc-400 mt-0.5 leading-relaxed">{a.b}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AFFILIATE FOOTER */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 py-10" data-testid="masterclass-affiliates">
        <div className="rounded-2xl border border-[#F5C518]/30 bg-gradient-to-br from-zinc-950 via-black to-zinc-950 p-6">
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518] mb-2 flex items-center gap-2">
            <Flame size={11} /> Execute · Three Off-Platform Rails
          </div>
          <h3 className="font-display font-black text-2xl tracking-tight text-white">Open the accounts. Wire the rails.</h3>
          <div className="mt-4 grid sm:grid-cols-3 gap-3">
            <a href={TANGLED} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-[#F5C518]/40 bg-[#F5C518]/5 hover:bg-[#F5C518]/10 p-4 transition" data-testid="masterclass-cta-tangled">
              <div className="text-[10px] font-mono uppercase tracking-widest text-[#F5C518] font-bold">Tangled · Sovereign Affiliate</div>
              <div className="font-display font-bold text-base text-white mt-1">Join the Hustler Affiliate Program</div>
              <div className="text-[11px] text-zinc-400 mt-1">Earn commission on every referral transaction.</div>
            </a>
            <a href={CDC_REF} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-[#4D8BFF]/40 bg-[#4D8BFF]/5 hover:bg-[#4D8BFF]/10 p-4 transition" data-testid="masterclass-cta-cdc">
              <div className="text-[10px] font-mono uppercase tracking-widest text-[#4D8BFF] font-bold">Crypto.com · $25 Bonus</div>
              <div className="font-display font-bold text-base text-white mt-1">Open the Onchain Wallet</div>
              <div className="text-[11px] text-zinc-400 mt-1">Fund $50 in CRO · receive $25 bonus · ref pjhtcgqymu.</div>
            </a>
            <a href={BTCW_REF} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/5 hover:bg-[#F59E0B]/10 p-4 transition" data-testid="masterclass-cta-btcw">
              <div className="text-[10px] font-mono uppercase tracking-widest text-[#F59E0B] font-bold">BitcoinWallet.com</div>
              <div className="font-display font-bold text-base text-white mt-1">Earn BTC on Referrals</div>
              <div className="text-[11px] text-zinc-400 mt-1">Commission on referees + sub-referrals · perpetual.</div>
            </a>
          </div>
          <div className="mt-5 text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-600 text-center">
            ⛨ Strategy briefs are educational · not investment advice · consult a fee-based advisor.
          </div>
        </div>
      </section>
    </div>
  );
}
