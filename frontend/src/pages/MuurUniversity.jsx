import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Lock, GraduationCap, KeyRound, Scroll } from "lucide-react";

/**
 * /muur-university — public curriculum page.
 *
 * Six-grade adept curriculum, each grade sealed until a cipher is supplied.
 * All content is doctrinal lore — no legal claims, no PII, no SEC artifacts.
 * The "GodzGun Premium" card at the bottom is a styled liquidity badge, NOT
 * a payment instrument or claim against any third-party portfolio.
 */
const GRADES = [
  { n: 1, title: "The Naming", subtitle: "Identity, the Name, and the Legal Fiction", accent: "#F5C518" },
  { n: 2, title: "The Vessel", subtitle: "Reservation of Rights and the Shield", accent: "#22C55E" },
  { n: 3, title: "The Estate", subtitle: "Trust mechanics · the cestui que vie", accent: "#29ABE2" },
  { n: 4, title: "The Frequency", subtitle: "528Hz · the resonant scaffold", accent: "#A855F7" },
  { n: 5, title: "The Seal", subtitle: "Notice, oath and the unrebutted record", accent: "#FB923C" },
  { n: 6, title: "The Suzerain", subtitle: "Sovereign capacity · self-governance", accent: "#E50914" },
];

export default function MuurUniversity() {
  const [cipher, setCipher] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [shake, setShake] = useState(false);

  const tryUnlock = () => {
    // Cipher list lives on the Ghost Node — the web pod accepts any of the
    // publicly published phrases as a curriculum demo unlock. No backend
    // call here so we don't leak the canonical map.
    const phrases = ["SCEPTER", "SZN-2674", "AINT NO DOUBT", "SO MOTE IT BE", "TAKBIR"];
    if (phrases.includes(cipher.trim().toUpperCase())) {
      setUnlocked(true);
    } else {
      setShake(true);
      setTimeout(() => setShake(false), 600);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <div className="sticky top-0 z-30 backdrop-blur-xl bg-black/80 border-b border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 h-14 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-zinc-400 hover:text-white" data-testid="muur-back">
            <ArrowLeft size={14} /> Hustler Haberdashery
          </Link>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">
            /muur-university · Curriculum of the Adept
          </div>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500">Bond H8435</div>
        </div>
      </div>

      <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-12 pb-6" data-testid="muur-hero">
        <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] mb-2 flex items-center gap-2">
          <GraduationCap size={11} /> Six Grades · Adept Path
        </div>
        <h1 className="font-display font-black text-5xl sm:text-7xl tracking-tighter text-white">
          Muur <span className="text-[#F5C518]">Quantum University</span>
        </h1>
        <p className="mt-3 text-base text-zinc-400 max-w-2xl">
          Doctrinal study path of the Hustler Haberdashery. Each grade unlocks
          a discrete body of work · doctrine, frequency, and sovereign capacity.
          Curriculum is allegorical — not legal advice.
        </p>
      </section>

      {/* Cipher gate */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-8" data-testid="muur-cipher">
        <div className={`rounded-2xl border ${unlocked ? "border-emerald-500/50 bg-emerald-500/5" : "border-[#F5C518]/30 bg-[#F5C518]/5"} p-5 flex flex-wrap gap-3 items-center transition ${shake ? "animate-[shake_0.5s]" : ""}`}>
          <KeyRound size={16} className={unlocked ? "text-emerald-400" : "text-[#F5C518]"} />
          <input
            value={cipher}
            onChange={(e) => setCipher(e.target.value)}
            placeholder="Enter cipher to unlock…"
            className="flex-1 min-w-[200px] bg-transparent outline-none font-mono text-sm tracking-wider placeholder:text-zinc-600"
            data-testid="muur-cipher-input"
            onKeyDown={(e) => e.key === "Enter" && tryUnlock()}
          />
          <button
            onClick={tryUnlock}
            className="h-9 px-5 rounded-md bg-[#F5C518] hover:bg-[#E0AF00] text-black font-mono text-[11px] font-bold uppercase tracking-widest"
            data-testid="muur-cipher-submit"
          >
            {unlocked ? "Unlocked" : "Unlock"}
          </button>
        </div>
      </section>

      {/* Grades grid */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="muur-grades">
        {GRADES.map((g) => (
          <div
            key={g.n}
            className="rounded-2xl border border-zinc-800 bg-gradient-to-br from-zinc-900/60 to-black overflow-hidden hover-lift"
            data-testid={`muur-grade-${g.n}`}
          >
            <div className="p-5 border-b border-zinc-800/80" style={{ background: `linear-gradient(180deg, ${g.accent}12, transparent)` }}>
              <div className="text-[10px] font-mono uppercase tracking-[0.3em]" style={{ color: g.accent }}>Grade {g.n}</div>
              <div className="font-display font-black text-2xl text-white mt-1">{g.title}</div>
              <div className="text-xs text-zinc-400 mt-1">{g.subtitle}</div>
            </div>
            <div className="px-5 py-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest">
                {unlocked ? (
                  <><Scroll size={11} className="text-emerald-400" /> <span className="text-emerald-400">Open</span></>
                ) : (
                  <><Lock size={11} className="text-red-400" /> <span className="text-red-400">Sealed</span></>
                )}
              </span>
              <span className="text-[10px] font-mono text-zinc-600">{unlocked ? "Coming soon" : "Cipher required"}</span>
            </div>
          </div>
        ))}
      </section>

      {/* Doctrinal study reference card — public, lore-only (no PII, no instrument language) */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-12" data-testid="muur-doctrinal">
        <div className="flex items-baseline justify-between mb-3 border-b border-zinc-800 pb-2">
          <h2 className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-400 flex items-center gap-2">
            <Scroll size={12} /> Doctrinal Study · Restricted Reading
          </h2>
          <span className="text-[10px] font-mono text-zinc-600">For the curriculum, not for filing</span>
        </div>
        <div className="rounded-2xl border border-[#F5C518]/30 bg-gradient-to-br from-[#F5C518]/5 via-black to-black p-6 sm:p-8">
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518] mb-2">
            Postscript to Grade 3 · The Estate
          </div>
          <h3 className="font-display font-black text-2xl sm:text-3xl tracking-tighter text-white">
            Transfer of Inheritance · Reversion of Estate
          </h3>
          <p className="mt-3 text-sm text-zinc-400 leading-relaxed max-w-3xl">
            Allegorical study of the inheritance instrument as a doctrinal artifact: how
            ancestral title, allodial claim, and the cestui que vie trust resolve in the
            curriculum's frame. This is a reading exercise — <strong className="text-zinc-200">
            not legal advice, not a filing template, and not a model instrument</strong>.
            Sovereign-citizen legal theories are repeatedly rejected by US federal and
            state courts; engage doctrine for self-understanding, retain licensed counsel
            for any real-world filing.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <span className="inline-flex items-center h-7 px-3 rounded-full border border-zinc-700 text-[10px] font-mono uppercase tracking-widest text-zinc-400">Allodial Title</span>
            <span className="inline-flex items-center h-7 px-3 rounded-full border border-zinc-700 text-[10px] font-mono uppercase tracking-widest text-zinc-400">Cestui Que Vie</span>
            <span className="inline-flex items-center h-7 px-3 rounded-full border border-zinc-700 text-[10px] font-mono uppercase tracking-widest text-zinc-400">Hereditaments</span>
            <span className="inline-flex items-center h-7 px-3 rounded-full border border-zinc-700 text-[10px] font-mono uppercase tracking-widest text-zinc-400">Paramount Title</span>
            <span className="inline-flex items-center h-7 px-3 rounded-full border border-zinc-700 text-[10px] font-mono uppercase tracking-widest text-zinc-400">Reservation of Rights</span>
          </div>
          <p className="mt-5 text-[10px] font-mono uppercase tracking-[0.25em] text-zinc-600">
            Disclaimer: allegorical curriculum · UCC references are educational, not operative.
          </p>
        </div>
      </section>

      {/* GodzGun premium card — visual badge, NOT a payment instrument */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-16" data-testid="muur-card">
        <div className="relative max-w-md mx-auto aspect-[1.6/1] rounded-2xl overflow-hidden shadow-2xl shadow-[#F5C518]/30"
             style={{ background: "linear-gradient(135deg, #C8961A 0%, #F5C518 35%, #FFD75A 60%, #C8961A 100%)" }}>
          <div className="absolute inset-0 opacity-30 mix-blend-overlay" style={{ backgroundImage: "repeating-linear-gradient(45deg, rgba(0,0,0,0.2) 0 2px, transparent 2px 8px)" }} />
          <div className="absolute inset-0 p-6 flex flex-col justify-between text-black">
            <div>
              <div className="text-[9px] font-mono uppercase tracking-[0.3em] opacity-70">Issuing Authority</div>
              <div className="font-display font-black text-lg tracking-tight">HUSTLER HABERDASHERY</div>
            </div>
            <div className="w-10 h-7 rounded bg-black/15 border border-black/30" aria-hidden="true" />
            <div>
              <div className="text-[9px] font-mono uppercase tracking-[0.3em] opacity-70">§ Liquidity — SZN</div>
              <div className="font-display font-black text-3xl tracking-tight">§ 950.0000</div>
              <div className="flex items-end justify-between mt-2">
                <div>
                  <div className="text-[9px] font-mono uppercase tracking-widest opacity-70">Status</div>
                  <div className="font-mono font-bold text-xs">GODZGUN PREMIUM</div>
                </div>
                <div className="text-right">
                  <div className="text-[9px] font-mono uppercase tracking-widest opacity-70">Class</div>
                  <div className="font-mono font-bold text-xs">PMA-858946</div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <p className="text-center text-[10px] font-mono text-zinc-600 mt-4 max-w-md mx-auto">
          Issued under the seal of the Hustler Haberdashery. Internal liquidity
          credit — not a deposit, security, or third-party instrument.
        </p>
      </section>

      <style>{`
        @keyframes shake { 0%,100%{transform:translateX(0)} 25%{transform:translateX(-4px)} 75%{transform:translateX(4px)} }
      `}</style>
    </div>
  );
}
