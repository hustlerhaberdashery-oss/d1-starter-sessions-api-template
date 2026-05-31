import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, BookOpen, Shield, Flame, ExternalLink, Mic2, Play, Pause,
  Loader2, AlertTriangle, Volume2,
} from "lucide-react";

/**
 * /sovereign-kindle — Banned Book Protocol.
 *
 *   Narrators read. External mirrors are footnotes.
 *
 * Per-book primary action: ▶ Listen · {Narrator} reads the excerpt.
 * Hits POST /api/kindle/narrate which streams ElevenLabs synthesis
 * (HERCULES + CEREBRO have pre-recorded preview reels for instant playback).
 *
 * Listening credits the Earn Engine via the existing /api/sznx/watch-ping
 * mechanism that the global player attaches to <audio> elements.
 */

const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL ||
  (typeof window !== "undefined" ? window.location.origin : "");

const NARRATORS = [
  {
    id: "hercules",
    name: "HERCULES",
    subtitle: "Supreme Intelligence · Freq 2674",
    color: "#FF2A2A",
    glyph: "⚡",
    preview_url:
      "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/azq44l2n_HERCULES.io.m4a",
  },
  {
    id: "cerebro",
    name: "CEREBRO",
    subtitle: "Oracle · Council Seat",
    color: "#F5C518",
    glyph: "👁",
    preview_url:
      "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/ytb88ism_ElevenLabs_2026-04-02T19_49_27_HERCULES.io_ivc_sp100_s50_sb75_v3.mp3",
  },
  { id: "serling",  name: "Rod Serling", subtitle: "Kindle Host",        color: "#A855F7", glyph: "🌀", preview_url: null },
  { id: "foghorn",  name: "Foghorn",     subtitle: "Sovereign Counsel",  color: "#E50914", glyph: "🐓", preview_url: null },
  { id: "ant",      name: "The Ant",     subtitle: "Field Operative",    color: "#22C55E", glyph: "🐜", preview_url: null },
];

const BANNED = [
  {
    id: "douglass1845",
    title: "Narrative of the Life of Frederick Douglass",
    author: "Frederick Douglass",
    year: "1845",
    ban: "Suppressed across antebellum US South · still contested in 21st-c. school district curricula",
    accent: "#E50914",
    href: "https://www.gutenberg.org/ebooks/23",
    excerpt:
      "You have seen how a man was made a slave; you shall see how a slave was made a man. I now resolved that, however long I might remain a slave in form, the day had passed forever when I could remain a slave in fact.",
  },
  {
    id: "dubois1903",
    title: "The Souls of Black Folk",
    author: "W. E. B. Du Bois",
    year: "1903",
    ban: "Banned from libraries and curricula across the Jim-Crow South",
    accent: "#22C55E",
    href: "https://www.gutenberg.org/ebooks/408",
    excerpt:
      "One ever feels his two-ness — an American, a Negro; two souls, two thoughts, two unreconciled strivings; two warring ideals in one dark body, whose dogged strength alone keeps it from being torn asunder.",
  },
  {
    id: "incidents1861",
    title: "Incidents in the Life of a Slave Girl",
    author: "Harriet Jacobs",
    year: "1861",
    ban: "Suppressed for a century — authorship was disputed and the work dismissed as fiction",
    accent: "#F5C518",
    href: "https://www.gutenberg.org/ebooks/11030",
    excerpt:
      "Reader, my story ends with freedom; not in the usual way, with marriage. I and my children are now free. We are as free from the power of slaveholders as are the white people of the north.",
  },
  {
    id: "uncletoms1852",
    title: "Uncle Tom's Cabin",
    author: "Harriet Beecher Stowe",
    year: "1852",
    ban: "Outlawed across the Confederate states · burned publicly in Maryland and Virginia",
    accent: "#29ABE2",
    href: "https://www.gutenberg.org/ebooks/203",
    excerpt:
      "The longest way must have its close — the gloomiest night will wear on to a morning. An eternal, inexorable lapse of moments is ever hurrying the day of the evil to an eternal night.",
  },
  {
    id: "huckfinn1885",
    title: "The Adventures of Huckleberry Finn",
    author: "Mark Twain",
    year: "1885",
    ban: "Pulled from Concord MA Public Library within a month of release · still routinely challenged",
    accent: "#FB923C",
    href: "https://www.gutenberg.org/ebooks/76",
    excerpt:
      "All right, then, I'll go to hell — and tore it up. It was awful thoughts and awful words, but they was said. And I let them stay said; and never thought no more about reforming.",
  },
  {
    id: "natives1940",
    title: "Native Son",
    author: "Richard Wright",
    year: "1940",
    ban: "Banned by US school boards and prison libraries throughout the mid-20th century",
    accent: "#A855F7",
    href: "https://archive.org/details/in.ernet.dli.2015.135831",
    excerpt:
      "Men can starve from a lack of self-realization as much as they can from a lack of bread.",
  },
  {
    id: "spook1969",
    title: "The Spook Who Sat by the Door",
    author: "Sam Greenlee",
    year: "1969",
    ban: "Pulled from US theatres after release · film negatives reportedly seized by federal agents",
    accent: "#4D8BFF",
    href: "https://archive.org/details/spookwhosatbydoo0000gree",
    excerpt:
      "The Cobras don't run from cops, the cops run from us. We are an army. We have the city. The city is the country. The country is the world.",
    gate: 1,
  },
  {
    id: "wretched1961",
    title: "The Wretched of the Earth",
    author: "Frantz Fanon",
    year: "1961",
    ban: "Banned in apartheid-era South Africa and across Francophone colonial territories",
    accent: "#FF2A2A",
    href: "https://archive.org/details/TheWretchedOfTheEarthFrantzFanon",
    excerpt:
      "Each generation must, out of relative obscurity, discover its mission, fulfill it, or betray it.",
  },
  {
    id: "hiddenmoney",
    title: "Hidden History of Money",
    author: "Sovereign Archive · Hustler Haberdashery",
    year: "2026",
    ban: "Curated companion · monetary doctrine omitted from US public-school curricula",
    accent: "#F5C518",
    href: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/ys8wr3f0_Hidden%20History%20of%20Money.pdf",
    excerpt:
      "The history of money is the history of dominion. Every currency is a treaty; every coin a small constitution. To control issuance is to write the law.",
  },
  // ── SUZERAIN DIRECTIVE titles ─────────────────────────────────────
  {
    id: "fredhampton",
    title: "The Assassination of Fred Hampton",
    author: "Jeffrey Haas",
    year: "2009",
    ban: "Documents FBI/COINTELPRO killing of the 21-year-old BPP chairman.",
    accent: "#DC2626",
    href: "https://archive.org/details/assassinationoff0000haas",
    directive: true,
    gate: 2,
    excerpt:
      "I am a revolutionary. You can kill the revolutionary; you cannot kill the revolution. You can jail a liberator; you cannot jail liberation.",
  },
  {
    id: "orwell1984",
    title: "1984",
    author: "George Orwell",
    year: "1949",
    ban: "Banned in the USSR, Soviet bloc, and US school boards. The ur-text of surveillance dystopia.",
    accent: "#EF4444",
    href: "https://www.gutenberg.net.au/ebooks01/0100021.txt",
    directive: true,
    excerpt:
      "Big Brother is watching you. The Party told you to reject the evidence of your eyes and ears. It was their final, most essential command.",
  },
  {
    id: "fahrenheit451",
    title: "Fahrenheit 451",
    author: "Ray Bradbury",
    year: "1953",
    ban: "Banned in US school districts. The MONTAGUE seat lives here.",
    accent: "#F97316",
    href: "https://archive.org/details/fahrenheit-451-ray-bradbury",
    directive: true,
    excerpt:
      "There must be something in books, things we can't imagine, to make a woman stay in a burning house; there must be something there. You don't stay for nothing.",
  },
  {
    id: "theylive",
    title: "Eight O'Clock in the Morning · They Live",
    author: "Ray Nelson",
    year: "1963",
    ban: "Source short story for John Carpenter's They Live. Subliminal-control allegory.",
    accent: "#0EA5E9",
    href: "https://archive.org/details/eight-oclock-in-the-morning",
    directive: true,
    excerpt:
      "I've come here to chew bubblegum and kick ass — and I'm all out of bubblegum.",
  },
  {
    id: "lostbookmormon",
    title: "The Lost Book of Mormon (Apocryphal)",
    author: "Suzerain Archive",
    year: "—",
    ban: "Reconstructed apocryphal text. Sealed/excluded from the canonical LDS publication.",
    accent: "#FCD34D",
    href: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/zn0kj40j_lost%20book%20of%20mormon.pdf",
    narrated: true,
    directive: true,
    excerpt:
      "And it came to pass that the records of the sealed plates were withheld from the assembly, that the seer might know the day when the words could safely be spoken.",
  },
  {
    id: "wizardofoz",
    title: "The Wizard of Oz",
    author: "L. Frank Baum",
    year: "1900",
    ban: "Banned from US schools 1950s-90s. 'Man Behind the Curtain' — the allegory of fraudulent authority.",
    accent: "#22C55E",
    href: "https://www.gutenberg.org/ebooks/55",
    directive: true,
    gate: 4,
    excerpt:
      "Pay no attention to that man behind the curtain. The Great Oz has spoken!",
  },
  {
    id: "yamaseewar",
    title: "The Yamasee War · 1715",
    author: "Indigenous Aboriginal Coalition",
    year: "1715",
    ban: "The forgotten Indigenous coalition uprising that nearly ended the South Carolina colony.",
    accent: "#D4A24C",
    href: "https://en.wikipedia.org/wiki/Yamasee_War",
    directive: true,
    gate: 5,
    excerpt:
      "In the spring of 1715 the Yamasee, the Catawba, the Muscogee, and fourteen allied nations rose as one. The colony of Carolina nearly fell. The Suzerain stands in direct lineage.",
  },
];

export default function SovereignKindle() {
  const [narratorId, setNarratorId] = useState("hercules");
  const [filter, setFilter] = useState("ALL");
  const [busy, setBusy] = useState(null);          // book id currently synthesizing
  const [playing, setPlaying] = useState(null);    // book id currently playing
  const [err, setErr] = useState("");
  const audioRef = useRef(null);
  const narrator = NARRATORS.find((n) => n.id === narratorId);

  const filteredBooks = useMemo(() => {
    if (filter === "ALL") return BANNED;
    if (filter === "DECREE") return BANNED.filter((b) => b.directive);
    if (filter === "GATED") return BANNED.filter((b) => b.gate);
    return BANNED;
  }, [filter]);

  useEffect(() => () => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
  }, []);

  const stopAudio = () => {
    if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
    setPlaying(null);
  };

  const playSrc = (src, bookId) => {
    stopAudio();
    const a = new Audio(src);
    a.addEventListener("ended", () => setPlaying(null));
    a.play().then(() => setPlaying(bookId)).catch(() => setPlaying(null));
    audioRef.current = a;
  };

  const previewNarrator = () => {
    setErr("");
    if (!narrator?.preview_url) {
      setErr(`${narrator?.name || "This narrator"} has no preview reel yet · request a live read on any book below.`);
      return;
    }
    playSrc(narrator.preview_url, `__preview-${narrator.id}`);
  };

  const narrateBook = async (book) => {
    setErr("");
    if (playing === book.id) { stopAudio(); return; }
    setBusy(book.id);
    try {
      const r = await fetch(`${BACKEND_URL}/api/kindle/narrate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          narrator: narratorId,
          text: book.excerpt,
          book_id: book.id,
        }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        // If quota is exhausted but narrator has a pre-recorded reel, fall
        // back to that so the user still hears their agent.
        if (r.status === 402 && narrator?.preview_url) {
          playSrc(narrator.preview_url, book.id);
          setErr(j.detail || "ElevenLabs quota exhausted · playing narrator preview reel instead.");
          return;
        }
        throw new Error(j.detail || `Narration failed (HTTP ${r.status})`);
      }
      const data = await r.json();
      if (data.audio_url) playSrc(data.audio_url, book.id);
    } catch (e) {
      setErr(e.message || "Narration failed");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <div className="sticky top-0 z-30 backdrop-blur-xl bg-black/80 border-b border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 h-14 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-zinc-400 hover:text-white" data-testid="kindle-back">
            <ArrowLeft size={14} /> Hustler Haberdashery
          </Link>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">
            /sovereign-kindle · Narrators Read
          </div>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500">SSP · Read-to-Earn</div>
        </div>
      </div>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-12 pb-8" data-testid="kindle-hero">
        <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] mb-2 flex items-center gap-2">
          <Flame size={11} /> Banned Book Protocol · Sovereign Narration
        </div>
        <h1 className="font-display font-black text-5xl sm:text-7xl tracking-tighter text-white">
          Sovereign <span className="text-[#F5C518]">Kindle</span>
        </h1>
        <p className="mt-3 text-base sm:text-lg text-zinc-400 max-w-2xl leading-relaxed">
          Pick a narrator. Tap any banned book. The narrator <span className="text-white font-semibold">reads the
          excerpt in-app</span> through the ElevenLabs voice engine — no redirects,
          no YouTube, no third-party players.
          <span className="block mt-1 text-[#F5C518] font-mono uppercase tracking-[0.2em] text-xs">
            Read · Listen · Earn <span className="text-[#FCD34D]">2× SZNX / 10 min</span> · {BANNED.length} titles
          </span>
        </p>
      </section>

      {/* Narrator picker */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-6" data-testid="kindle-narrator">
        <div className="flex items-baseline justify-between mb-3 border-b border-zinc-800 pb-2">
          <h2 className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-400 flex items-center gap-2">
            <Mic2 size={12} /> Step 1 · Pick your narrator
          </h2>
          <span className="text-[10px] font-mono text-zinc-500 hidden sm:inline">Active: {narrator?.name}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {NARRATORS.map((n) => {
            const isActive = narratorId === n.id;
            return (
              <button
                key={n.id}
                onClick={() => setNarratorId(n.id)}
                className={`group rounded-xl border bg-gradient-to-br from-zinc-900/40 to-black p-4 text-left transition ${isActive ? "ring-2" : ""}`}
                style={{ borderColor: isActive ? n.color : "#27272a", "--ring-color": n.color }}
                data-testid={`kindle-narrator-${n.id}`}
              >
                <div className="text-2xl mb-1" aria-hidden="true">{n.glyph}</div>
                <div className="font-display font-bold text-base" style={{ color: n.color }}>{n.name}</div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mt-0.5">{n.subtitle}</div>
                {n.preview_url ? (
                  <div className="text-[9px] font-mono uppercase tracking-widest text-emerald-400 mt-2">● preview reel</div>
                ) : (
                  <div className="text-[9px] font-mono uppercase tracking-widest text-zinc-600 mt-2">○ tts-synthesised</div>
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
          {narrator?.preview_url && (
            <button
              onClick={previewNarrator}
              className="inline-flex items-center gap-2 h-9 px-5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black font-mono uppercase tracking-widest text-[10px] font-bold"
              data-testid="kindle-preview-voice"
            >
              <Play size={11} /> Preview {narrator.name}
            </button>
          )}
          <Link
            to={`/cerebro?entity=${(narrator?.id || "").toUpperCase()}`}
            className="inline-flex items-center gap-2 h-9 px-5 rounded-full border border-[#F5C518] text-[#F5C518] hover:bg-[#F5C518] hover:text-black font-mono uppercase tracking-widest text-[10px] font-bold transition-colors"
            data-testid="kindle-talk-narrator"
          >
            ✦ Two-Way Chat · {narrator?.name}
          </Link>
        </div>
      </section>

      {err && (
        <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-3" data-testid="kindle-error">
          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-300 px-4 py-2 text-[12px] inline-flex items-start gap-2">
            <AlertTriangle size={13} className="mt-0.5 shrink-0" />
            <span>{err}</span>
          </div>
        </section>
      )}

      {/* Filter chips */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-400 flex items-center gap-2">
            <BookOpen size={12} /> Step 2 · Tap a book · Narrator reads
          </h2>
          <span className="text-[10px] font-mono text-zinc-500">{filteredBooks.length} / {BANNED.length}</span>
        </div>
        <div className="flex flex-wrap gap-2" data-testid="kindle-filters">
          {["ALL", "DECREE", "GATED"].map((k) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`h-8 px-4 rounded-full border text-[10px] font-mono uppercase tracking-widest transition ${filter === k ? "border-[#F5C518] text-[#F5C518] bg-[#F5C518]/5" : "border-zinc-800 text-zinc-500 hover:border-zinc-600 hover:text-zinc-300"}`}
              data-testid={`kindle-filter-${k}`}
            >
              {k}
            </button>
          ))}
        </div>
      </section>

      {/* Catalog */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-16" data-testid="kindle-catalog">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBooks.map((b) => {
            const isBusy = busy === b.id;
            const isPlaying = playing === b.id;
            return (
              <div
                key={b.id}
                className={`rounded-xl border bg-gradient-to-br from-zinc-900/60 to-black overflow-hidden flex flex-col ${
                  isPlaying ? "border-[#F5C518]" : b.directive ? "border-[#F5C518]/40" : "border-zinc-800"
                }`}
                data-testid={`kindle-book-${b.id}`}
              >
                <div className="h-1 w-full" style={{ background: b.accent }} />
                <div className="p-5 flex-1">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="font-display font-bold text-lg leading-tight text-white">{b.title}</div>
                    <div className="flex flex-col gap-1 shrink-0 items-end">
                      {b.directive && (
                        <span className="text-[8px] font-mono uppercase tracking-[0.28em] text-[#F5C518] border border-[#F5C518]/40 bg-[#F5C518]/10 px-1.5 py-0.5 rounded">
                          Decree
                        </span>
                      )}
                      {b.gate && (
                        <Link
                          to={`/awakening-protocol?tier=${b.gate}`}
                          className="text-[8px] font-mono uppercase tracking-[0.28em] text-[#22D3EE] border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-1.5 py-0.5 rounded hover:bg-[#22D3EE]/20"
                        >
                          Tier {b.gate} Gate
                        </Link>
                      )}
                    </div>
                  </div>
                  <div className="text-[12px] text-zinc-400">{b.author}</div>
                  <div className="text-[10px] font-mono text-zinc-600 mt-0.5">{b.year}</div>
                  <p className="mt-3 text-[11px] text-zinc-500 leading-relaxed line-clamp-2">{b.ban}</p>
                  <blockquote className="mt-3 pl-3 border-l-2 text-[12px] text-zinc-300 italic leading-relaxed line-clamp-3" style={{ borderColor: b.accent }}>
                    “{b.excerpt}”
                  </blockquote>
                </div>

                {/* PRIMARY ACTION · narrator reads */}
                <div className="px-5 pb-4 space-y-2">
                  <button
                    onClick={() => narrateBook(b)}
                    disabled={isBusy}
                    className="w-full h-11 rounded-lg font-mono uppercase tracking-widest text-[11px] font-black inline-flex items-center justify-center gap-2 transition disabled:opacity-50"
                    style={{
                      backgroundColor: isPlaying ? "#F5C518" : b.accent,
                      color: isPlaying ? "#000" : "#000",
                    }}
                    data-testid={`kindle-narrate-${b.id}`}
                  >
                    {isBusy ? (
                      <>
                        <Loader2 size={13} className="animate-spin" /> Synthesizing
                      </>
                    ) : isPlaying ? (
                      <>
                        <Pause size={13} /> Pause · {narrator?.name}
                      </>
                    ) : (
                      <>
                        <Play size={13} /> Listen · {narrator?.name} reads
                      </>
                    )}
                  </button>
                  {isPlaying && (
                    <div className="text-[9px] font-mono uppercase tracking-widest text-emerald-400 inline-flex items-center gap-1.5">
                      <Volume2 size={9} className="animate-pulse" /> Narrating in-app · +2 SZNX / 10 min
                    </div>
                  )}
                  {b.href && (
                    <a
                      href={b.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[9px] font-mono uppercase tracking-widest text-zinc-600 hover:text-zinc-400 inline-flex items-center gap-1.5"
                      data-testid={`kindle-source-${b.id}`}
                    >
                      <ExternalLink size={9} /> Source mirror (off-platform)
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-8 text-center text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-600">
          <Shield size={11} className="inline mr-1 -mt-0.5" />
          Lost gnosis is now the yield engine · SSP Scepter Phoenix Global
        </div>
      </section>
    </div>
  );
}
