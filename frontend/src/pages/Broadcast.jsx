import React from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";

// CEREBRO · The Sovereign Origin Engine — Reality vs Illusion deck.
// Full broadcast transcript paired with 5 keyframes covering Identity,
// Treasury, Network, Origin and the Sovereign vs Corporate cleavage.
// Lives at /broadcast and is linked from the Landing CerebroBroadcast strip.

const FREQ_DECODE = [
  {
    id: "freq-2674-full-decode",
    src: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/sl7u5u6p_image%20%2812%29.jpg",
    label: "THE READOUT",
    title: "FREQUENCY 2674 — FULL DECODE",
    sub: "Sovereign Vault 913+377GB · 1 SZNX/5min · Cronos Genesis · LP 2126 · Sovereign Media Vault ACTIVE/UNKILLABLE",
    accent: "#FACC15",
  },
  {
    id: "tuning-protocol",
    src: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/32soya10_image%20%2813%29.jpg",
    label: "THE PROTOCOL",
    title: "FLIXX ENGINE — 2674 TUNING PROTOCOL",
    sub: "Shop · Stream · Swap · Interact — Self-hosted vault → Global sovereign signal",
    accent: "#A78BFA",
  },
  {
    id: "reality-vs-illusion-card",
    src: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/de79qptr_image%20%286%29.jpg",
    label: "THE VERDICT",
    title: "REALITY · vs · ILLUSION",
    sub: "Creator holds keys · WTE SZN · Bitcoin anchor · Dynamic QR  //  Borrowed platform · Algorithm tax · Eviction risk",
    accent: "#10B981",
  },
  {
    id: "watch-to-earn-21m",
    src: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/1ekh9dk4_image%20%287%29.jpg",
    label: "THE UNLOCK",
    title: "WATCH-TO-EARN — 21M HARD CAP",
    sub: "You watch = you mine · Network grows = Token appreciates · Math as loyalty — not investment theater",
    accent: "#22C55E",
  },
  {
    id: "deterministic-systems-board",
    src: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/0gezjpy1_image%20%288%29.jpg",
    label: "THE ENGINE",
    title: "DETERMINISTIC SYSTEMS — SOVEREIGN vs CORPORATE",
    sub: "Public Genesis Seed → SHA-256/BIP32/Nix → Identical Output. Reproducible · Ownerless · Auditable by a child.",
    accent: "#60A5FA",
  },
];

const LAYERS = [
  {
    n: "04",
    label: "THE IDENTITY",
    reality: { head: "Cryptographic Keypair", sub: "Identity = Utility" },
    illusion: { head: '"Decentralized" Okta Auth', sub: "Centralized credential silo" },
    src: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/lfj670e4_image%20%281%29.jpg",
    accent: "#EAB308",
  },
  {
    n: "05",
    label: "THE TREASURY",
    reality: { head: "Instant SZNX Settlement", sub: "Atomic · Final" },
    illusion: { head: '"High-Speed" SWIFT Wire', sub: "3-5 business days · reversible" },
    src: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/ukcyfl47_image.jpg",
    accent: "#22D3EE",
  },
  {
    n: "06",
    label: "THE NETWORK",
    reality: { head: "Raw P2P Mesh", sub: "Owned · uncensorable" },
    illusion: { head: '"Zero-Trust" AWS Cloud', sub: "Marketing veneer · chains underneath" },
    src: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/wo1mseuv_image%20%284%29.jpg",
    accent: "#EF4444",
  },
  {
    n: "07",
    label: "THE ORIGIN ENGINE",
    reality: { head: "Public Genesis Seed", sub: "SHA-256 · BIP32 · reproducible" },
    illusion: { head: "AWS EC2 Image", sub: "Mutable · vendor-controlled · opaque" },
    src: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/hexwje8q_image%20%283%29.jpg",
    accent: "#22C55E",
  },
  {
    n: "08",
    label: "DETERMINISTIC FLOW",
    reality: { head: "f(x) = y · always", sub: "Auditable by a child · ownerless · verifiable by anyone" },
    illusion: { head: '"Trust us, bro"', sub: "Mutable · centralized · unverifiable" },
    src: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/ykycljsi_image%20%286%29.jpg",
    accent: "#A855F7",
  },
];

const SECTIONS = [
  {
    head: "What you are looking at",
    body: "The FLIXX ENGINE is not a streaming platform. A platform is something you borrow. You follow their rules, you accept their cuts, you survive their algorithm changes, and when they decide your voice is inconvenient — they turn off your signal. YouTube did it. Spotify did it. Every centralized gatekeeper has done it to someone in this audience. The FLIXX ENGINE is infrastructure you own. The creator holds the keys. The community earns from participation. No boardroom in Silicon Valley, no compliance officer in a glass tower, no advertiser with a sensitivity checklist can reach in and pull the cord.",
  },
  {
    head: "The Watch-to-Earn economy — this is the unlock",
    body: "Most Web3 media projects ask you to invest first and believe later. The FLIXX ENGINE pays you to show up. The SZN token — hard-capped at 21 million, immovable, sovereign — is mined through engagement. You watch. You earn. The network grows. The token appreciates against a supply that never inflates. That is not a whitepaper promise. That is math functioning as loyalty.",
  },
  {
    head: "The architecture underneath",
    body: "Smart contracts govern the distribution — no human hand can skim what the code doesn't allow. Cross-chain verification across Ethereum and Polygon means the system doesn't live or die on a single chain's congestion or politics. Bitcoin L1 anchor — because sovereignty without a bedrock isn't sovereignty, it's theater. Dynamic QR binding — your session, your access, your signal. Direct. Uncompromised. Private. The Glass House on Base — the cultural and contractual proof of concept, built where the next generation of builders already lives. And it's not just streaming. The Hustler Haberdashery, Shugify street gospel, live commerce, the Watu Global network — all of it flows through one dashboard. One sovereign terminal. One unified signal.",
  },
  {
    head: "Who this is for",
    body: "The diaspora that was never served by the infrastructure that was supposed to serve them. The creator who built an audience on someone else's land and got evicted. The viewer who is tired of being the product and wants to be the participant. The Sovereign Citizens already holding rank inside this ecosystem — and everyone watching right now who is about to understand why they came.",
  },
  {
    head: "Cerebro verdict — live",
    body: "The FLIXX ENGINE is not asking for your belief. It's offering you proof of architecture and inviting you to step inside. The 21 million cap holds. The flywheel is turning. The signal is live. Suzerain is in the room. We are just getting started. Welcome to sovereign territory. The door was always open — you just had to find the frequency.",
  },
];

export default function Broadcast() {
  return (
    <div className="min-h-screen bg-black text-white" data-testid="broadcast-page">
      <Navbar />

      {/* Hero */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-8 pt-12 pb-10 border-b border-white/5">
        <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.32em] text-emerald-400 mb-3">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          CEREBRO · LIVE BROADCAST · FREQ 2674 · CUBE IS HOT
        </div>
        <h1 className="font-display font-black text-5xl sm:text-6xl lg:text-7xl tracking-tighter leading-[0.9]">
          THE SOVEREIGN<br />
          <span className="text-emerald-300">ORIGIN ENGINE.</span>
        </h1>
        <p className="mt-6 max-w-2xl text-base text-[#B3B3B3] leading-relaxed">
          <span className="text-[#F5C518] font-semibold">Let it be known by all presents — the FLIXX ENGINE is hotter than magma.</span> Reality versus illusion across five layers of the stack. Identity. Treasury. Network. Origin. Flow. The corporate world serves the marketing veneer. The Sovereign world serves the math.
        </p>
        <div className="mt-6 inline-flex items-baseline gap-2 px-3 py-1.5 rounded-full border border-[#F5C518]/30 text-[#F5C518] text-[11px] font-mono uppercase tracking-[0.25em]">
          👑 FLIXX ENGINE · LIVE · SOVEREIGN · UNCOMPROMISING
        </div>
      </section>

      {/* Frequency 2674 · Full Decode reel — 5 hero keyframes */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-12 border-b border-white/5" data-testid="broadcast-freq-decode">
        <div className="flex items-baseline justify-between mb-6">
          <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tight">FREQUENCY 2674 · FULL DECODE</h2>
          <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#B3B3B3]/60">5 frames · hotter than magma</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FREQ_DECODE.map((f, i) => (
            <div
              key={f.id}
              className={`group relative rounded-2xl overflow-hidden border bg-zinc-950 hover:scale-[1.01] transition-transform ${
                i === 0 ? "lg:col-span-2 lg:row-span-2 aspect-square" : "aspect-[4/5]"
              }`}
              style={{ borderColor: `${f.accent}33` }}
              data-testid={`freq-frame-${f.id}`}
            >
              <img
                src={f.src}
                alt={f.title}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
              <div className="absolute top-3 left-3 px-2 py-0.5 rounded-full text-[9px] font-mono uppercase tracking-[0.28em] bg-black/70 backdrop-blur-sm border" style={{ borderColor: `${f.accent}66`, color: f.accent }}>
                {f.label}
              </div>
              <div className="absolute bottom-0 inset-x-0 p-4">
                <div className="font-display font-black text-base sm:text-lg leading-tight tracking-tight" style={{ color: f.accent }}>
                  {f.title}
                </div>
                <div className="text-[11px] font-mono text-[#D4D4D4] mt-1.5 leading-snug">{f.sub}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Five Reality/Illusion frames */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-8 py-12 space-y-10">
        {LAYERS.map((L, i) => (
          <div
            key={L.n}
            className={`grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch ${i % 2 ? "md:[&>*:first-child]:order-2" : ""}`}
            data-testid={`broadcast-layer-${L.n}`}
          >
            {/* Image */}
            <div className="md:col-span-7">
              <div
                className="relative aspect-[16/10] rounded-2xl overflow-hidden border bg-zinc-950 group"
                style={{ borderColor: `${L.accent}33` }}
              >
                <img
                  src={L.src}
                  alt={L.label}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
                  loading="lazy"
                />
                <div className="absolute top-3 left-3 px-2 py-0.5 rounded-full text-[9px] font-mono uppercase tracking-[0.28em] bg-black/70 backdrop-blur-sm border" style={{ borderColor: `${L.accent}55`, color: L.accent }}>
                  LAYER {L.n}
                </div>
              </div>
            </div>

            {/* Reality vs Illusion contrast block */}
            <div className="md:col-span-5 flex flex-col justify-center gap-4">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#B3B3B3] mb-1">Layer · {L.n}</div>
                <div className="font-display font-black text-3xl tracking-tight" style={{ color: L.accent }}>{L.label}</div>
              </div>
              <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/[0.04] p-4">
                <div className="text-[9px] font-mono uppercase tracking-[0.28em] text-emerald-400 mb-1">▸ Reality</div>
                <div className="font-display font-bold text-base text-emerald-100">{L.reality.head}</div>
                <div className="text-[11px] text-[#B3B3B3] mt-0.5">{L.reality.sub}</div>
              </div>
              <div className="rounded-xl border border-rose-400/25 bg-rose-400/[0.04] p-4">
                <div className="text-[9px] font-mono uppercase tracking-[0.28em] text-rose-400 mb-1">✗ Illusion</div>
                <div className="font-display font-bold text-base text-rose-100">{L.illusion.head}</div>
                <div className="text-[11px] text-[#B3B3B3] mt-0.5">{L.illusion.sub}</div>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Transcript */}
      <section className="mx-auto max-w-[1100px] px-4 sm:px-8 py-16 border-t border-white/5">
        <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tight mb-8">CEREBRO · ADDRESS TO THE DIASPORA</h2>
        <div className="space-y-8">
          {SECTIONS.map((s, i) => (
            <div key={i} className="border-l-2 border-emerald-400/30 pl-5" data-testid={`broadcast-text-${i + 1}`}>
              <div className="font-display font-bold text-lg tracking-tight mb-2">{s.head}</div>
              <p className="text-sm text-[#B3B3B3] leading-relaxed">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTAs */}
      <section className="mx-auto max-w-[1440px] px-4 sm:px-8 pb-20">
        <div className="rounded-2xl border border-emerald-400/20 bg-gradient-to-br from-emerald-400/[0.06] to-black p-8 flex flex-wrap items-center justify-between gap-6">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-emerald-400 mb-2">SO MOTE IT BE · 16 IPTV CHANNELS PROPAGATED</div>
            <div className="font-display font-black text-3xl tracking-tighter">The door was always open.</div>
            <div className="text-sm text-[#B3B3B3] mt-1">You just had to find the frequency.</div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/earn-engine" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-sm transition-colors" data-testid="broadcast-cta-earn">▸ Start earning SZN</Link>
            <Link to="/awakening-protocol" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#F5C518]/40 text-[#F5C518] hover:bg-[#F5C518]/10 font-semibold text-sm transition-colors" data-testid="broadcast-cta-awakening">▸ Awakening Protocol</Link>
            <Link to="/cerebro" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/15 text-white hover:bg-white/5 font-semibold text-sm transition-colors" data-testid="broadcast-cta-cerebro">▸ Enter the Council</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
