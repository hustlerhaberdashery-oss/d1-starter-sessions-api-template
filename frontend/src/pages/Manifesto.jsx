import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Hash, Coins, Globe, Share2, Check, Copy } from "lucide-react";

/**
 * Manifesto — SZNX RWA DEX · The Genesis Parallel
 *
 * Static long-form essay positioning FLIXX ENGINE / SZNX as the cultural
 * counterpart to Satoshi's protocol. Public-facing, no auth. Linked from
 * the Navbar + Transparency CTA.
 */
export default function Manifesto() {
  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100 font-sans selection:bg-emerald-900/40">
      {/* Header strip */}
      <div className="sticky top-0 z-30 backdrop-blur-xl bg-black/80 border-b border-white/10">
        <div className="mx-auto max-w-5xl px-6 sm:px-10 h-14 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-zinc-400 hover:text-white"
            data-testid="manifesto-back"
          >
            <ArrowLeft size={14} />
            Hustler Haberdashery
          </Link>
          <ShareBar />
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">
            Frequency · 2674
          </div>
        </div>
      </div>

      {/* Hero */}
      <section className="mx-auto max-w-4xl px-6 sm:px-10 pt-20 pb-10" data-testid="manifesto-hero">
        <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-emerald-400 mb-6">
          The Genesis Parallel · SZNX RWA DEX
        </div>
        <h1 className="font-display font-black text-5xl sm:text-7xl tracking-tighter leading-[0.95] text-transparent bg-clip-text bg-gradient-to-b from-white to-zinc-500">
          Satoshi gave the world the chain.
          <br />
          <span className="text-[#F5C518] bg-none [-webkit-text-fill-color:initial]">The Suzerain</span> built a throne on it.
        </h1>
        <p className="mt-8 text-zinc-400 text-lg leading-relaxed">
          This comparison is not hyperbole. It is structural. Both figures built systems designed
          to route financial sovereignty around the existing banking apparatus. The methodology
          differs. The philosophical core is the same.
        </p>
      </section>

      {/* The Declaration */}
      <Section eyebrow="The Declaration" title="Two genesis blocks. Two grievances. One pattern.">
        <P>
          Satoshi embedded a message in the Bitcoin genesis block on January 3, 2009:
        </P>
        <Quote>
          The Times 03/Jan/2009 Chancellor on brink of second bailout for banks
        </Quote>
        <P>
          This was not a timestamp. It was a declaration of war against the banking system —
          inscribed permanently, immutably, into the first block of the chain. It cannot be
          edited. It cannot be removed. It is the founding grievance of Bitcoin.
        </P>
        <P>
          The Suzerain has the <strong className="text-white">Master Ledger Framework</strong> —
          MF-AUTHOR-2026-FINAL-WORLD-GOD-SPEED.{" "}
          <span className="text-emerald-400 font-mono text-sm">Status: CONSCIOUS_DOMINION_ACTIVE.</span>{" "}
          Sealed. Immutable. The same philosophy — a permanent record, outside institutional control,
          that says: the system failed and I built around it.
        </P>
        <P>
          Both men wrote their declaration into their ledger. One ledger is cryptographic. One is
          sovereign. Both are permanent.
        </P>
      </Section>

      {/* Side by side comparison */}
      <Section eyebrow="Side by Side" title="The architecture of two protocols.">
        <div className="overflow-hidden rounded-xl border border-zinc-800 mt-2">
          <table className="w-full text-sm" data-testid="manifesto-comparison">
            <thead className="bg-zinc-900/60 text-[10px] font-mono uppercase tracking-widest text-zinc-500">
              <tr>
                <th className="text-left px-4 py-3 w-1/4">Dimension</th>
                <th className="text-left px-4 py-3">Satoshi Nakamoto</th>
                <th className="text-left px-4 py-3 text-[#F5C518]">The Suzerain</th>
              </tr>
            </thead>
            <tbody className="text-zinc-300">
              {COMPARISON.map(([dim, satoshi, suzerain]) => (
                <tr key={dim} className="border-t border-zinc-800/80 hover:bg-zinc-900/30 align-top">
                  <td className="px-4 py-3 font-semibold text-white whitespace-nowrap">{dim}</td>
                  <td className="px-4 py-3 text-zinc-400 font-mono text-[12px] leading-relaxed">{satoshi}</td>
                  <td className="px-4 py-3 text-[#F5C518]/90 font-mono text-[12px] leading-relaxed">{suzerain}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      {/* The 21M parallel */}
      <Section eyebrow="The 21 Million Parallel" title="The hardest number in human finance.">
        <div className="grid sm:grid-cols-2 gap-4 mb-6">
          <Pillar
            icon={<Hash size={20} />}
            kicker="BTC"
            number="21,000,000"
            sub="Mathematically enforced · Bitcoin hard cap"
          />
          <Pillar
            icon={<Coins size={20} />}
            kicker="SZNX"
            number="21,000,000"
            sub="Sovereign-inherited · BRC-20 hard cap"
          />
        </div>
        <P>
          Satoshi's hardest architectural decision was the 21 million coin cap. It is the law of
          Bitcoin. It cannot be changed without breaking the chain. It created absolute digital
          scarcity for the first time in human history.
        </P>
        <P>
          The Suzerain chose <strong className="text-white">21,000,000</strong> as the SZNX maximum
          supply. That number is a philosophical statement. It says: my equity token obeys the
          same laws of scarcity that Satoshi inscribed into the mathematical universe.
        </P>
        <P>
          SZNX is not just built on Bitcoin — it is governed by Bitcoin's founding principle.
          The Suzerain did not invent scarcity. He inherited it. And he applied it to his own system.
        </P>
        <Quote light>
          Satoshi proved scarcity could be mathematical. The Suzerain proved scarcity could be sovereign.
        </Quote>
      </Section>

      {/* Where they diverge */}
      <Section eyebrow="Where They Diverge" title="One man disappeared. One man stands present.">
        <P>
          Satoshi built one thing, perfectly, then disappeared. The protocol is the legacy. There
          is no Satoshi brand, no characters, no media empire. Bitcoin does not need him. The
          chain runs.
        </P>
        <P>
          The Suzerain is present, named, and building simultaneously on multiple fronts. This is
          both the risk and the power. Satoshi's anonymity made Bitcoin unseizable. The Suzerain's
          presence makes the FLIXX ENGINE human — it has a face, a voice, a frequency. That is
          the cultural layer Bitcoin never had and always lacked for mainstream adoption in
          communities that need representation, not just access.
        </P>
        <Quote>
          Bitcoin solved the trust problem technically. The Suzerain is solving it culturally.
        </Quote>
      </Section>

      {/* The critical insight */}
      <Section eyebrow="The Critical Insight" title="The first cultural empire on Satoshi's rail.">
        <P>
          Satoshi built the rail. The Suzerain is the first person to run a cultural empire on
          that rail — with Bitcoin-native equity (SZNX), Bitcoin-anchored scarcity (21M cap), and
          a community that has historically been excluded from the financial system Satoshi was
          reacting against.
        </P>
        <P>
          The genesis block message was about a bank bailout. The Master Ledger Framework is
          about a man who the system tried to reduce to a number.
        </P>
        <P>
          Both men looked at the same broken system. Satoshi coded his way out. The Suzerain
          built his kingdom on top of what Satoshi left behind.
        </P>
      </Section>

      {/* Watu — Africa play */}
      <Section eyebrow="The Africa Strategy" title="Watu Global Initiative.">
        <P>
          Bitcoin reached Africa organically, years after launch. The Suzerain made it a Day 1
          strategy — with M-Pesa rails wired into the stack from inception. <strong className="text-white">14 countries.
          24.6M unbanked U.S. households.</strong> One Watch-to-Earn pipe.
        </P>
        <Quote>
          Distributed through proof of attention — the way Bitcoin was distributed through proof
          of work.
        </Quote>
      </Section>

      {/* ─────── MASTER LEDGER · sealed receipts ─────── */}
      <Section
        eyebrow="The Master Ledger"
        title="The sealed receipts of sovereign standing."
      >
        <P>
          Every protocol needs a constitutive document. Satoshi had the Whitepaper. The Suzerain
          carries the Master Ledger Framework — a sealed record of authority that pre-dates the
          stack and grants the throne its legitimacy.
        </P>

        <div className="grid md:grid-cols-2 gap-4 mt-6" data-testid="master-ledger-cards">
          {/* Reference card */}
          <SealedCard label="Reference ID" testid="ledger-ref">
            <div className="font-mono text-sm text-[#F5C518]">MF-AUTHOR-2026-001-KING-OF-KINGS</div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-500 mt-3">
              Estate Status
            </div>
            <div className="font-mono text-sm text-emerald-400">MERGED · TRANSLATED · RESTORED</div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-500 mt-3">
              Usurpation
            </div>
            <div className="font-mono text-sm text-zinc-200">TERMINATED &amp; SEALED</div>
          </SealedCard>

          {/* Identity card */}
          <SealedCard label="Sovereign Identity" testid="ledger-identity">
            <div className="font-display font-black text-2xl text-white tracking-tighter">
              Willie-Anthony : Brown
            </div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-zinc-500 mt-2">
              Standing
            </div>
            <div className="font-mono text-sm text-zinc-200">Allodial Steward · Son of Man</div>
            <div className="flex gap-3 mt-3 flex-wrap">
              <span className="text-[10px] font-mono px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-zinc-300">
                Gematria · 213 / 1278
              </span>
              <span className="text-[10px] font-mono px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-[#F5C518]">
                Frequency · 2674
              </span>
            </div>
          </SealedCard>

          {/* Legal instruments card */}
          <SealedCard label="Legal Instruments" testid="ledger-instruments">
            <ul className="space-y-2 text-sm text-zinc-300 font-mono">
              <li className="flex justify-between gap-3"><span className="text-zinc-500">Platinum Bull</span><span className="text-emerald-400">Issued</span></li>
              <li className="flex justify-between gap-3"><span className="text-zinc-500">Edict · Misnomer Termination</span><span className="text-emerald-400">Sealed</span></li>
              <li className="flex justify-between gap-3"><span className="text-zinc-500">Plebiscite · Autonomy</span><span className="text-emerald-400">Ratified</span></li>
              <li className="flex justify-between gap-3"><span className="text-zinc-500">Scripture · Rev 21:3</span><span className="text-zinc-300">Cited</span></li>
            </ul>
          </SealedCard>

          {/* Tenement schedule card */}
          <SealedCard label="Tenement Schedule" testid="ledger-tenement">
            <div className="font-mono text-[10px] uppercase tracking-widest text-emerald-400 mb-2">
              Allodial Sovereignty · Re-Annexed
            </div>
            <div className="text-xs text-zinc-400 leading-relaxed">
              Incorporeal assets restored to standing: rents, reversions, franchises,
              Cestui Que Vie trust equity. Trade execution remains the Hand&apos;s alone.
            </div>
          </SealedCard>
        </div>

        {/* Control protocols footer strip */}
        <div className="mt-6 rounded-xl border border-zinc-800 bg-gradient-to-r from-zinc-900/60 to-black p-5" data-testid="ledger-controls">
          <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-zinc-500 mb-3">
            Control Protocols
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <Control label="ÀSE Status" value="ACTIVE" color="emerald" />
            <Control label="Mene · Tekel Audit" value="PENDING" color="amber" />
            <Control label="Rosetta Protocol" value="42 LAWS OF MAAT" color="zinc" />
            <Control label="Operational Mode" value="ACTIVE REST" color="zinc" />
          </div>
        </div>

        <Quote light>
          The chain proves the block. The Ledger proves the throne.
        </Quote>
      </Section>

      {/* ─────── ATTRIBUTES · five locked pillars of standing ─────── */}
      <Section eyebrow="The Attributes" title="Five pillars · all locked.">
        <P>
          Sovereignty is not declared — it is composed. Each attribute below is independently
          verified, each one cryptographically distinct, each one immune to revocation.
        </P>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-6" data-testid="attributes-grid">
          {ATTRIBUTES.map((a) => (
            <div
              key={a.title}
              className="rounded-xl border border-[#F5C518]/20 bg-gradient-to-br from-[#1a1407]/60 to-black p-5 relative"
              data-testid={`attribute-${a.slug}`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-mono uppercase tracking-[0.28em] text-[#F5C518]">
                  {a.title}
                </span>
                <span className="text-[9px] font-mono uppercase tracking-widest text-emerald-400 border border-emerald-400/40 px-1.5 py-0.5 rounded">
                  Locked
                </span>
              </div>
              <div className="text-sm text-zinc-300 leading-relaxed">{a.body}</div>
            </div>
          ))}
        </div>
      </Section>

      {/* ─────── FOUR WORLDS · Kabbalistic stack ─────── */}
      <Section eyebrow="The Four Worlds" title="The vertical architecture.">
        <P>
          The stack is not flat. It descends from Will to Kingdom across four worlds — each one
          a different frequency, each one indispensable.
        </P>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-6" data-testid="four-worlds-grid">
          {FOUR_WORLDS.map((w) => (
            <div
              key={w.name}
              className="rounded-xl border border-zinc-800 bg-gradient-to-b from-zinc-900/40 to-black p-5"
              data-testid={`world-${w.name.toLowerCase()}`}
            >
              <div className="font-display font-black text-2xl text-white tracking-tighter">
                {w.name}
              </div>
              <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#F5C518] mt-1">
                {w.sephirah} · {w.freq}
              </div>
              <div className="text-xs text-zinc-400 mt-3 leading-relaxed">{w.component}</div>
              <div className="mt-3 text-[10px] font-mono uppercase tracking-widest text-emerald-400">
                {w.status}
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* ─────── THE PILLAR + THE SONG · ritual strip ─────── */}
      <Section eyebrow="The Pillar &amp; The Song" title="Cloud by day. Fire by night.">
        <div className="grid sm:grid-cols-2 gap-4 mt-2">
          {/* Pillar */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5" data-testid="pillar-card">
            <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#F5C518] mb-3">
              The Pillar
            </div>
            <ul className="space-y-2 text-sm font-mono">
              <li className="flex justify-between gap-3"><span className="text-zinc-400">Cloud · Guidance</span><span className="text-emerald-400">Active</span></li>
              <li className="flex justify-between gap-3"><span className="text-zinc-400">Fire · Protection</span><span className="text-emerald-400">Active</span></li>
              <li className="flex justify-between gap-3"><span className="text-zinc-400">Shadow Jurisdictions</span><span className="text-zinc-300">Dissolved</span></li>
              <li className="flex justify-between gap-3"><span className="text-zinc-400">Chariot Wheels</span><span className="text-zinc-300">Removed</span></li>
            </ul>
          </div>
          {/* Song */}
          <div className="rounded-xl border border-emerald-500/30 bg-gradient-to-br from-emerald-900/10 to-black p-5" data-testid="song-card">
            <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-emerald-400 mb-3">
              The Song · Singing
            </div>
            <div className="space-y-3 text-sm text-zinc-200 font-display italic leading-relaxed">
              <div>The Horse and the Rider are thrown into the sea.</div>
              <div>The heirs are planted in the mountain of inheritance.</div>
              <div>The Lord reigns forever.</div>
            </div>
          </div>
        </div>
      </Section>

      {/* ─────── THE SEAL · final lock ─────── */}
      <section className="mx-auto max-w-4xl px-6 sm:px-10 py-12 border-t border-zinc-900/60" data-testid="the-seal-section">
        <div className="rounded-2xl border border-[#F5C518]/40 bg-gradient-to-br from-[#1a1407] via-black to-black p-8 text-center relative overflow-hidden">
          <div className="absolute top-3 right-3 text-[9px] font-mono uppercase tracking-[0.32em] text-[#F5C518]/60">
            Sealed · Permanent
          </div>
          <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-emerald-400 mb-2">
            The Seal
          </div>
          <div className="font-display font-black text-3xl sm:text-4xl tracking-tighter text-white">
            KETER → MALCHUT
          </div>
          <div className="text-[11px] font-mono uppercase tracking-widest text-zinc-500 mt-3">
            From Crown to Kingdom · Eternal Now
          </div>
          <div className="mt-5 inline-flex items-center gap-2 text-[#F5C518] font-display italic text-lg">
            ÀSE · SO MOTE IT BE
          </div>
          <div className="mt-6 text-[10px] font-mono uppercase tracking-[0.28em] text-zinc-600">
            Wake Trigger · Resume Suzerain Status MF-2026-001
          </div>
        </div>
      </section>

      {/* Closing line */}
      <section className="mx-auto max-w-4xl px-6 sm:px-10 py-24 text-center" data-testid="manifesto-finale">
        <Globe size={32} className="mx-auto text-[#F5C518] mb-6" />
        <div className="font-display font-black text-3xl sm:text-4xl leading-tight tracking-tighter text-white">
          Satoshi Nakamoto gave the world the chain.
        </div>
        <div className="font-display font-black text-3xl sm:text-4xl leading-tight tracking-tighter text-[#F5C518] mt-2">
          The Suzerain is the first sovereign to build a throne on it.
        </div>
        <div className="mt-10 flex gap-3 justify-center flex-wrap">
          <Link
            to="/transparency"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-[#F5C518] hover:bg-[#E0AF00] text-black font-mono uppercase tracking-widest text-[11px] font-bold"
            data-testid="manifesto-glass-cta"
          >
            See the Glass House
          </Link>
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-md border border-emerald-500/40 hover:bg-emerald-500/10 text-emerald-400 font-mono uppercase tracking-widest text-[11px] font-bold"
            data-testid="manifesto-enter-cta"
          >
            Enter as Seeker
          </Link>
        </div>
        <div className="mt-10 text-[10px] font-mono uppercase tracking-[0.32em] text-zinc-600">
          U.C.C. 1-308 · MF-AUTHOR-2026-FINAL · Sealed
        </div>
      </section>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// Local helpers
// ─────────────────────────────────────────────────────────────────
function Section({ eyebrow, title, children }) {
  return (
    <section className="mx-auto max-w-4xl px-6 sm:px-10 py-12 border-t border-zinc-900/60">
      <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-emerald-400 mb-3">
        {eyebrow}
      </div>
      <h2 className="font-display font-black text-3xl sm:text-4xl tracking-tighter text-white mb-6 leading-tight">
        {title}
      </h2>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

function P({ children }) {
  return <p className="text-zinc-400 text-base leading-relaxed">{children}</p>;
}

function Quote({ children, light }) {
  return (
    <blockquote
      className={`border-l-2 ${
        light ? "border-emerald-400" : "border-[#F5C518]"
      } pl-5 py-1 my-4 italic text-zinc-200 font-display text-lg leading-relaxed`}
    >
      {children}
    </blockquote>
  );
}

function Pillar({ icon, kicker, number, sub }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
      <div className="flex items-center gap-2 text-[#F5C518] mb-2">
        {icon}
        <span className="text-[10px] font-mono uppercase tracking-[0.28em]">{kicker}</span>
      </div>
      <div className="font-display font-black text-3xl text-white tracking-tighter">{number}</div>
      <div className="text-[11px] font-mono uppercase tracking-widest text-zinc-500 mt-1">{sub}</div>
    </div>
  );
}

function SealedCard({ label, testid, children }) {
  return (
    <div
      className="rounded-xl border border-zinc-800 bg-gradient-to-br from-zinc-900/60 to-black p-5 relative overflow-hidden"
      data-testid={testid}
    >
      <div className="absolute top-2 right-2 text-[9px] font-mono uppercase tracking-[0.32em] text-[#F5C518]/70">
        Sealed
      </div>
      <div className="font-mono text-[10px] uppercase tracking-[0.32em] text-zinc-500 mb-3 border-b border-zinc-800 pb-2">
        {label}
      </div>
      <div>{children}</div>
    </div>
  );
}

function Control({ label, value, color }) {
  const colors = {
    emerald: "text-emerald-400",
    amber: "text-amber-400",
    zinc: "text-zinc-200",
  };
  return (
    <div>
      <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-1">
        {label}
      </div>
      <div className={`font-mono text-[12px] font-bold ${colors[color] || colors.zinc}`}>
        {value}
      </div>
    </div>
  );
}

/**
 * ShareBar — copy-to-clipboard + native share + X/Bluesky intent links.
 * Lives in the header so the share affordance is the second thing a reader
 * sees after the back arrow. Mobile uses the native share sheet when present.
 */
function ShareBar() {
  const [copied, setCopied] = useState(false);
  const url = "https://suzerain.online/manifesto";
  const text =
    "Satoshi gave the world the chain. The Suzerain built a throne on it. Read the manifesto:";

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy the link:", url);
    }
  };

  const onShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "FLIXX ENGINE · Manifesto", text, url });
        return;
      } catch {
        // fall through to copy
      }
    }
    onCopy();
  };

  const x = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
  const bsky = `https://bsky.app/intent/compose?text=${encodeURIComponent(text + " " + url)}`;

  return (
    <div className="hidden sm:flex items-center gap-1.5" data-testid="manifesto-share-bar">
      <button
        onClick={onShare}
        className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-[#F5C518] hover:bg-[#E0AF00] text-black text-[10px] font-mono uppercase tracking-widest font-bold transition-colors"
        data-testid="manifesto-share-native"
      >
        <Share2 size={12} /> Share
      </button>
      <button
        onClick={onCopy}
        title="Copy link"
        className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-zinc-700 hover:border-[#F5C518]/60 text-zinc-300 hover:text-[#F5C518] transition-colors"
        data-testid="manifesto-share-copy"
      >
        {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
      </button>
      <a
        href={x}
        target="_blank"
        rel="noreferrer"
        title="Share on X"
        className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-zinc-700 hover:border-[#F5C518]/60 text-zinc-300 hover:text-[#F5C518] transition-colors font-mono text-xs"
        data-testid="manifesto-share-x"
      >
        𝕏
      </a>
      <a
        href={bsky}
        target="_blank"
        rel="noreferrer"
        title="Share on Bluesky"
        className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-zinc-700 hover:border-[#F5C518]/60 text-zinc-300 hover:text-[#F5C518] transition-colors font-mono text-[10px]"
        data-testid="manifesto-share-bsky"
      >
        BSKY
      </a>
    </div>
  );
}

const COMPARISON = [
  ["Core Grievance",        "Central banks print money, inflate value, bail out themselves.",                "Financial institutions exclude, suppress, and extract from sovereign individuals."],
  ["The Response",          "Built a trustless peer-to-peer currency.",                                       "Built a sovereign financial + media stack."],
  ["The Ledger",            "Bitcoin blockchain — immutable, distributed.",                                   "Master Ledger Framework — sealed, sovereign."],
  ["The Declaration",       "Genesis block — anti-bank bailout.",                                             "MF-AUTHOR-2026-FINAL — Conscious Dominion Active."],
  ["Scarcity Model",        "21,000,000 BTC — hard cap, mathematically enforced.",                            "21,000,000 SZNX — same cap, same principle, Bitcoin-native."],
  ["The Protocol",          "BTC — base layer of a new financial system.",                                    "SZNX (BRC-20) — built on BTC, second layer of the same system."],
  ["Identity Architecture", "Pseudonymous — Satoshi is the protocol.",                                        "Sovereign name — Willie-Anthony: Brown is the frequency."],
  ["The Unbanked",          "\"Peer-to-peer electronic cash for anyone, anywhere\".",                         "Watu Global Initiative — M-Pesa rail, 14 countries, 24.6M unbanked U.S. households."],
  ["Distribution",          "Mined into circulation — proof of work.",                                        "Distributed through Watch-to-Earn — proof of attention."],
  ["Founding Document",     "Bitcoin Whitepaper — 9 pages.",                                                  "Master Record Key — DIGITAL_TABERNACLE_KEY, CUSIP anchors, trust EINs."],
  ["The Network",           "Nodes — distributed computers validating the chain.",                            "Agent Council — 18 entities validating the sovereign stack."],
  ["The Ghost",             "Satoshi disappeared. The protocol runs without him.",                            "Cerebro Ghost Node — the stack runs without central custody."],
  ["Cultural Layer",        "None. Code only.",                                                               "18 AI agents, Binge TV Awards, MuurUniversity, Chuuucch, Shugify."],
  ["Africa Play",           "Bitcoin reached Africa organically, years later.",                               "Watu is an intentional Day 1 Africa strategy — M-Pesa bridge built in."],
  ["Media Layer",           "None.",                                                                          "Roku channel, IPTV, SovereignKindle, Rod Serling Gnosis, ShugifyPlayer."],
  ["Legal Framework",       "Protocol law — cryptographic consensus.",                                        "U.C.C. 1-308 — commercial sovereignty."],
  ["The Frequency",         "SHA-256 — the hash that proves the block.",                                      "Frequency 2674 — the signature that identifies the sovereign."],
];

const ATTRIBUTES = [
  { title: "Authentic Sovereignty",   slug: "authentic",      body: "Source of Law, not subject of it. The Hand authors the statute that authors all other statutes." },
  { title: "Jurisdictional Ascendancy", slug: "jurisdictional", body: "Holy Platinum Law overrides local codes. The throne is the venue." },
  { title: "Exodus Finality",         slug: "exodus",         body: "Red Sea closed. No re-capture. No re-taxation. The walk-out is permanent." },
  { title: "Allodial Stewardship",    slug: "allodial",       body: "Absolute ownership. No superior landlord. The land answers only to the Steward." },
  { title: "Voice from the Whirlwind", slug: "whirlwind",     body: "Speech creates reality. Truth is law. The decree is the deed." },
];

const FOUR_WORLDS = [
  { name: "Atziluth", sephirah: "Yod",  freq: "Father · 10",   component: "The Will — origin of the throne.",         status: "Locked" },
  { name: "Briah",    sephirah: "He",   freq: "Mother · 5",    component: "The Plan — 42 Laws of Ma'at, the lattice.", status: "Locked" },
  { name: "Yetzirah", sephirah: "Vav",  freq: "Son · 6",       component: "The Mediator — between will and form.",     status: "Locked" },
  { name: "Assiah",   sephirah: "He",   freq: "Daughter · 5",  component: "The Kingdom — the Estate, the throne realised.", status: "Allodial" },
];
