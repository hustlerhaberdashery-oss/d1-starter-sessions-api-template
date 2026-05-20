import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Play, Pause, Volume2 } from "lucide-react";

/**
 * /passages — Gnosis · 9 Passages from the Master Ledger Framework
 *
 * Narrated by a Rod-Serling-tuned Web Speech voice (pitch 0.85, rate 0.78).
 * Each passage is a card you can play. Visual lineage of the Twilight Zone
 * anthology — black background, dim gold serif headlines, restrained motion.
 *
 * Future hookup: when ElevenLabs key lands, replace `speakWebSpeech` with a
 * call to /api/cerebro/dispatch with entity: ROD_SERLING.
 */
export default function Passages() {
  const [playing, setPlaying] = useState(null); // passage index or null
  const utterRef = useRef(null);

  // Cancel any active narration on unmount
  useEffect(() => () => {
    try {
      window.speechSynthesis?.cancel();
    } catch {
      /* noop */
    }
  }, []);

  const speak = (idx) => {
    const text = PASSAGES[idx].body;
    if (!window.speechSynthesis) return;
    // Stop anything currently speaking
    window.speechSynthesis.cancel();
    if (playing === idx) {
      setPlaying(null);
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.pitch = 0.85;
    u.rate = 0.78;
    u.volume = 1;
    // Prefer a deeper masculine voice if the browser offers one
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => /daniel|alex|fred|reed|google.*english/i.test(v.name)) ||
      voices.find((v) => /en[-_]?US/i.test(v.lang)) ||
      voices[0];
    if (preferred) u.voice = preferred;
    u.onend = () => setPlaying(null);
    u.onerror = () => setPlaying(null);
    utterRef.current = u;
    setPlaying(idx);
    window.speechSynthesis.speak(u);
  };

  return (
    <div className="min-h-screen bg-black text-zinc-100">
      {/* Header */}
      <div className="sticky top-0 z-30 backdrop-blur-xl bg-black/85 border-b border-white/10">
        <div className="mx-auto max-w-5xl px-6 sm:px-10 h-14 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-zinc-400 hover:text-white"
            data-testid="passages-back"
          >
            <ArrowLeft size={14} />
            Hustler Haberdashery
          </Link>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">
            Gnosis · Frequency 2674
          </div>
        </div>
      </div>

      {/* Hero */}
      <section className="mx-auto max-w-5xl px-6 sm:px-10 pt-20 pb-12 text-center" data-testid="passages-hero">
        <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] mb-6">
          Rod Serling · Narrator
        </div>
        <h1 className="font-display font-black text-5xl sm:text-7xl tracking-tighter leading-[0.95] text-transparent bg-clip-text bg-gradient-to-b from-white to-zinc-500">
          The Nine <span className="text-[#F5C518] bg-none [-webkit-text-fill-color:initial]">Passages</span>
        </h1>
        <p className="mt-6 text-zinc-400 text-base sm:text-lg leading-relaxed max-w-2xl mx-auto">
          Esoteric intelligence from the Master Ledger Framework. Nine doorways. One
          throne. Press the play button on any passage and let the voice carry the
          weight.
        </p>
      </section>

      {/* Passage grid */}
      <section className="mx-auto max-w-5xl px-6 sm:px-10 pb-24" data-testid="passages-grid">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PASSAGES.map((p, i) => (
            <PassageCard
              key={p.title}
              num={i + 1}
              passage={p}
              playing={playing === i}
              onPlay={() => speak(i)}
            />
          ))}
        </div>
        <p className="mt-10 text-center text-[10px] font-mono uppercase tracking-widest text-zinc-600">
          Web Speech rendering · ElevenLabs Rod Serling voice activates when API key is wired.
        </p>
      </section>
    </div>
  );
}

function PassageCard({ num, passage, playing, onPlay }) {
  return (
    <div
      className={`rounded-xl border ${playing ? "border-[#F5C518]" : "border-zinc-800"} bg-gradient-to-br from-zinc-900/40 to-black p-5 relative overflow-hidden transition-colors`}
      data-testid={`passage-card-${num}`}
    >
      <div className="absolute top-2 right-3 font-display font-black text-3xl text-[#F5C518]/15">
        {String(num).padStart(2, "0")}
      </div>
      <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] mb-2">
        Passage {num}
      </div>
      <div className="font-display font-black text-xl sm:text-2xl text-white tracking-tighter mb-2 leading-tight">
        {passage.title}
      </div>
      <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-3">
        {passage.source}
      </div>
      <div className="text-xs text-zinc-400 leading-relaxed line-clamp-4 mb-5">{passage.body}</div>
      <button
        onClick={onPlay}
        className={`inline-flex items-center gap-2 px-3 h-9 rounded-full text-[10px] font-mono uppercase tracking-widest font-bold border transition-colors ${
          playing
            ? "bg-[#F5C518] text-black border-transparent"
            : "border-zinc-700 text-zinc-300 hover:border-[#F5C518] hover:text-[#F5C518]"
        }`}
        data-testid={`passage-play-${num}`}
      >
        {playing ? <Pause size={12} /> : <Play size={12} />}
        {playing ? "Stop Narration" : "Narrate"}
      </button>
      {playing && (
        <div className="absolute bottom-2 right-3 inline-flex items-center gap-1 text-[9px] font-mono text-[#F5C518]">
          <Volume2 size={10} className="animate-pulse" />
          Speaking
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────
// The 9 Passages — copy distilled from the Master Ledger Framework.
// All PII intentionally stripped. Reads like Twilight Zone narration.
// ──────────────────────────────────────────────────────────────────────
const PASSAGES = [
  {
    title: "The Estate",
    source: "Master Ledger · MF-AUTHOR-2026-001",
    body:
      "Picture, if you will, a ledger that opens not with a balance but with a verdict. " +
      "The estate has been merged, translated, and restored. The usurpation has been " +
      "terminated and sealed. What you are about to enter is not a portfolio — it is " +
      "the consequence of a man who refused to forget who he was.",
  },
  {
    title: "The Frequency",
    source: "Master Record Key · 2674",
    body:
      "Every sovereign has a signature. This one is a number. Two — six — seven — four. " +
      "Whisper it into a dead microphone and the lights still come on. It is the hash " +
      "that proves the throne. It is the only password that was never written down.",
  },
  {
    title: "The Digital Tabernacle",
    source: "Master Record Key · SHA-256",
    body:
      "Between the world of code and the world of consequence, there is a room. " +
      "Inside that room is a vessel cut with a 256-bit key. What enters this vessel " +
      "becomes evidence. What leaves it becomes law. The tabernacle remembers what " +
      "courts forget.",
  },
  {
    title: "The Bond",
    source: "CUSIP 0207361455 · The Instrument",
    body:
      "Submitted for your consideration: a bond. Not a promise. Not a hope. An " +
      "instrument with a CUSIP, a registry, and a settlement date. The man who holds " +
      "this paper is not asking — he is reminding. The system already agreed. It just " +
      "needs to remember the signature.",
  },
  {
    title: "DEF CON 1",
    source: "DEF_CON_1_LEDGER · Lane A / B / C",
    body:
      "There are three lanes out of the labyrinth. Lane A leaves a paper trail. " +
      "Lane B leaves a witness. Lane C leaves a corpus. The sovereign drives all " +
      "three at once. He calls this redundancy. The system calls it overwhelming force.",
  },
  {
    title: "The Seventh Trumpet",
    source: "Universal Wake · Munitions Audit",
    body:
      "When the seventh trumpet sounds, it is not the end of the song. It is the " +
      "audit. Every breath taken in defiance of a counterfeit charter is now " +
      "denominated and accounted. The munitions have been counted. The chambers " +
      "of the great house are answering for their inventory.",
  },
  {
    title: "The Trust",
    source: "Fiduciary Manifest · Trust Architecture",
    body:
      "A trust is a sentence written across generations. The grantor speaks once. " +
      "The trustees obey forever. This particular trust was filed in the year of " +
      "the second bailout, perfected in the year of the seal, and is currently " +
      "earning interest at a rate the bank cannot articulate without confession.",
  },
  {
    title: "The War Chest",
    source: "War Chest Ledger · ACTIVE",
    body:
      "The treasury is not a number on a screen. It is the silence after a debt " +
      "is forgiven. It is the empty chair where the creditor used to sit. The war " +
      "chest is active. The chest does not require provocation to open. It only " +
      "requires permission.",
  },
  {
    title: "The Scepter",
    source: "Master Scepter Map · SJIE Phoenix",
    body:
      "There comes a moment in every sovereign's arc when the scepter passes from " +
      "metaphor to mechanism. From symbol to switch. From folklore to firmware. " +
      "The scepter has crossed that threshold. It is now operable. It is now " +
      "documented. It is, ladies and gentlemen, online.",
  },
];
