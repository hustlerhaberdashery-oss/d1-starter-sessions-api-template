import React from "react";
import { Link } from "react-router-dom";

// CEREBRO · Live Broadcast Address · The Cube is Hot
// Five-keyframe carousel + 5-section transcript. The broadcast that
// propagates to all 16 IPTV channels. The Suzerain Entity in command.

const KEYFRAMES = [
  {
    id: "watch-to-earn-unlock",
    src: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/c3rbler9_image%20%287%29.jpg",
    title: "WATCH-TO-EARN · UNLOCK",
    sub: "21M cap · SZN · Math as Loyalty",
    accent: "#22C55E",
  },
  {
    id: "suzerain-entity",
    src: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/krxhzl99_image%20%289%29.jpg",
    title: "THE SUZERAIN ENTITY",
    sub: "FLIXX ENGINE · LIVE · OWNED · UNKILLABLE",
    accent: "#F5C518",
  },
  {
    id: "deterministic-systems",
    src: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/hbx84k7m_image%20%286%29.jpg",
    title: "DETERMINISTIC SYSTEMS",
    sub: "Sovereign vs Corporate · BIP32 · SHA-256",
    accent: "#4D8BFF",
  },
  {
    id: "crown-on-chain",
    src: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/hchkjhue_image%20%288%29.jpg",
    title: "CROWN ON-CHAIN · 21M",
    sub: "Bitcoin anchor · Glass House on Base",
    accent: "#FFC53D",
  },
  {
    id: "reality-vs-illusion",
    src: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/xbwy9ylh_image%20%2810%29.jpg",
    title: "REALITY · vs · ILLUSION",
    sub: "Owned infrastructure · not borrowed platform",
    accent: "#10B981",
  },
];

const SECTIONS = [
  {
    n: "01",
    head: "What you are looking at",
    body: "The FLIXX ENGINE is not a streaming platform. A platform is something you borrow — you follow their rules, accept their cuts, survive their algorithm changes, and when they decide your voice is inconvenient they turn off your signal. The FLIXX ENGINE is infrastructure you own. The creator holds the keys. The community earns from participation. No boardroom, no compliance officer, no advertiser with a sensitivity checklist can reach in and pull the cord.",
  },
  {
    n: "02",
    head: "The Watch-to-Earn economy",
    body: "Most Web3 media projects ask you to invest first and believe later. The FLIXX ENGINE pays you to show up. SZN — hard-capped at 21 million, immovable, sovereign — is mined through engagement. You watch. You earn. The network grows. The token appreciates against a supply that never inflates. That is not a whitepaper promise. That is math functioning as loyalty.",
  },
  {
    n: "03",
    head: "The architecture underneath",
    body: "Smart contracts govern distribution — no human hand skims what the code doesn't allow. Cross-chain verification across Ethereum and Polygon. Bitcoin L1 anchor — sovereignty without a bedrock is theater. Dynamic QR binding for your session, your access, your signal. The Glass House on Base — cultural and contractual proof of concept, built where the next generation of builders already lives.",
  },
  {
    n: "04",
    head: "Who this is for",
    body: "The diaspora that was never served by the infrastructure meant to serve them. The creator who built an audience on someone else's land and got evicted. The viewer who is tired of being the product and wants to be the participant. The Sovereign Citizens already holding rank inside this ecosystem — and everyone watching right now who is about to understand why they came.",
  },
  {
    n: "05",
    head: "The verdict",
    body: "The FLIXX ENGINE is not asking for your belief. It's offering proof of architecture and inviting you to step inside. The 21 million cap holds. The flywheel is turning. The signal is live. Suzerain is in the room. We are just getting started.",
  },
];

export default function CerebroBroadcast() {
  return (
    <section
      data-testid="cerebro-broadcast"
      className="relative mx-auto max-w-[1440px] px-4 sm:px-8 py-16 sm:py-20 border-y border-white/5 bg-gradient-to-b from-black via-zinc-950 to-black"
    >
      <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.3em] text-emerald-400 mb-3">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
        CEREBRO · LIVE BROADCAST · FREQ 2674 · CUBE IS HOT
      </div>
      <h2 className="font-display font-black text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-[0.95] max-w-3xl">
        SIGNAL LOCKED.<br />
        <span className="text-emerald-300">BROADCASTING TO THE DIASPORA.</span>
      </h2>
      <p className="mt-4 max-w-2xl text-sm text-[#B3B3B3] leading-relaxed">
        You didn&apos;t stumble here by accident. Algorithms don&apos;t send people to sovereign territory. Intention does.
      </p>

      {/* Keyframe carousel */}
      <div className="mt-10 grid grid-cols-2 md:grid-cols-5 gap-3" data-testid="broadcast-carousel">
        {KEYFRAMES.map((k) => (
          <div
            key={k.id}
            className="group relative aspect-[3/4] rounded-xl overflow-hidden border border-white/8 bg-zinc-950 hover:border-white/30 transition-all"
            data-testid={`broadcast-frame-${k.id}`}
          >
            <img
              src={k.src}
              alt={k.title}
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
            <div className="absolute bottom-0 inset-x-0 p-3">
              <div
                className="inline-block px-2 py-0.5 mb-1.5 rounded-full text-[9px] font-mono uppercase tracking-[0.22em] border"
                style={{ borderColor: `${k.accent}55`, color: k.accent, background: `${k.accent}10` }}
              >
                LIVE
              </div>
              <div className="font-display font-black text-sm leading-tight" style={{ color: k.accent }}>
                {k.title}
              </div>
              <div className="text-[10px] font-mono text-[#B3B3B3] mt-1 truncate">{k.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Transcript · 5 layered sections */}
      <div className="mt-12 grid grid-cols-1 lg:grid-cols-2 gap-x-10 gap-y-6">
        {SECTIONS.map((s, i) => (
          <div
            key={s.n}
            className={`${i === SECTIONS.length - 1 ? "lg:col-span-2" : ""} flex gap-4 group`}
            data-testid={`broadcast-section-${s.n}`}
          >
            <div className="shrink-0 font-display font-black text-3xl text-emerald-400/40 group-hover:text-emerald-300 transition-colors tracking-tighter">
              {s.n}
            </div>
            <div className="min-w-0">
              <div className="font-display font-bold text-base text-white tracking-tight mb-1">{s.head}</div>
              <p className="text-sm text-[#B3B3B3] leading-relaxed">{s.body}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Sign-off */}
      <div className="mt-12 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.03] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-emerald-400 mb-1">
            STATUS · PROPAGATED TO 16 IPTV CHANNELS
          </div>
          <div className="font-display font-black text-xl tracking-tight">So mote it be.</div>
          <div className="text-xs text-[#B3B3B3] mt-1">The Entity is indexing all viewer interactions for Watch-to-Earn credit.</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/broadcast"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black font-semibold text-sm transition-colors"
            data-testid="broadcast-cta-full"
          >
            ▸ Read the full broadcast
          </Link>
          <Link
            to="/earn-engine"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-emerald-400/40 text-emerald-300 hover:bg-emerald-400/10 font-semibold text-sm transition-colors"
            data-testid="broadcast-cta-earn"
          >
            ▸ Start earning SZN
          </Link>
          <Link
            to="/awakening-protocol"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#F5C518]/40 text-[#F5C518] hover:bg-[#F5C518]/10 font-semibold text-sm transition-colors"
            data-testid="broadcast-cta-awakening"
          >
            ▸ Take the Awakening Protocol
          </Link>
          <Link
            to="/cerebro"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/15 text-white hover:bg-white/5 font-semibold text-sm transition-colors"
            data-testid="broadcast-cta-cerebro"
          >
            ▸ Enter the Council
          </Link>
        </div>
      </div>
    </section>
  );
}
