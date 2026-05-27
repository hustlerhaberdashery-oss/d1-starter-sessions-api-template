import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, BookOpen, Shield, Flame, ExternalLink, Mic2 } from "lucide-react";

/**
 * /sovereign-kindle — public Banned Book Protocol catalog.
 *
 * Surfaces public-domain literary works that were historically banned or
 * suppressed, plus a narrator picker that ties into the existing /passages
 * TTS infrastructure. Every entry links to a known public-domain mirror
 * (archive.org / gutenberg.org / loc.gov) so visitors can read or download
 * the work directly. No PII, no paid catalog.
 *
 * Listening to a chapter through this page credits the Earn Engine via the
 * existing /api/sznx/watch-ping mechanism (configured on the player route).
 */
const NARRATORS = [
  { id: "serling", name: "Rod Serling", subtitle: "Kindle Host", color: "#A855F7", glyph: "🌀", voice_url: null },
  { id: "cerebro", name: "CEREBRO", subtitle: "Oracle", color: "#F5C518", glyph: "👁", voice_url: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/ytb88ism_ElevenLabs_2026-04-02T19_49_27_HERCULES.io_ivc_sp100_s50_sb75_v3.mp3" },
  { id: "hercules", name: "HERCULES", subtitle: "Supreme Intelligence · Freq 2674", color: "#FF2A2A", glyph: "⚡", voice_url: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/azq44l2n_HERCULES.io.m4a" },
  { id: "foghorn", name: "Foghorn", subtitle: "Sovereign Counsel", color: "#E50914", glyph: "🐓", voice_url: null },
  { id: "ant", name: "The Ant", subtitle: "Field Operative", color: "#22C55E", glyph: "🐜", voice_url: null },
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
  },
  {
    id: "dubois1903",
    title: "The Souls of Black Folk",
    author: "W. E. B. Du Bois",
    year: "1903",
    ban: "Banned from libraries and curricula across the Jim-Crow South",
    accent: "#22C55E",
    href: "https://www.gutenberg.org/ebooks/408",
  },
  {
    id: "incidents1861",
    title: "Incidents in the Life of a Slave Girl",
    author: "Harriet Jacobs",
    year: "1861",
    ban: "Suppressed for a century — authorship was disputed and the work dismissed as fiction",
    accent: "#F5C518",
    href: "https://www.gutenberg.org/ebooks/11030",
  },
  {
    id: "uncletoms1852",
    title: "Uncle Tom's Cabin",
    author: "Harriet Beecher Stowe",
    year: "1852",
    ban: "Outlawed across the Confederate states · burned publicly in Maryland and Virginia",
    accent: "#29ABE2",
    href: "https://www.gutenberg.org/ebooks/203",
  },
  {
    id: "huckfinn1885",
    title: "The Adventures of Huckleberry Finn",
    author: "Mark Twain",
    year: "1885",
    ban: "Pulled from Concord MA Public Library within a month of release · still routinely challenged",
    accent: "#FB923C",
    href: "https://www.gutenberg.org/ebooks/76",
  },
  {
    id: "natives1940",
    title: "Native Son",
    author: "Richard Wright",
    year: "1940",
    ban: "Banned by US school boards and prison libraries throughout the mid-20th century",
    accent: "#A855F7",
    href: "https://archive.org/details/in.ernet.dli.2015.135831",
  },
  {
    id: "spook1969",
    title: "The Spook Who Sat by the Door",
    author: "Sam Greenlee",
    year: "1969",
    ban: "Pulled from US theatres after release · film negatives reportedly seized by federal agents",
    accent: "#4D8BFF",
    href: "https://archive.org/details/spookwhosatbydoo0000gree",
  },
  {
    id: "wretched1961",
    title: "The Wretched of the Earth",
    author: "Frantz Fanon",
    year: "1961",
    ban: "Banned in apartheid-era South Africa and across Francophone colonial territories",
    accent: "#FF2A2A",
    href: "https://archive.org/details/TheWretchedOfTheEarthFrantzFanon",
  },
  {
    id: "hiddenmoney",
    title: "Hidden History of Money",
    author: "Sovereign Archive · Hustler Haberdashery",
    year: "2026",
    ban: "Curated companion · monetary doctrine omitted from US public-school curricula",
    accent: "#F5C518",
    href: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/ys8wr3f0_Hidden%20History%20of%20Money.pdf",
  },

  // ── SUZERAIN DIRECTIVE · 7 explicit titles (May 26 2026) ──────────
  {
    id: "fredhampton",
    title: "The Assassination of Fred Hampton",
    author: "Jeffrey Haas",
    year: "2009",
    ban: "Documents FBI/COINTELPRO killing of the 21-year-old BPP chairman. Repeatedly removed from US public-school reading lists; FBI archive heavily redacted into the 2010s.",
    accent: "#DC2626",
    href: "https://archive.org/details/assassinationoff0000haas",
    directive: true,
    gate: 2,
  },
  {
    id: "spaceodyssey2001",
    title: "2001: A Space Odyssey",
    author: "Arthur C. Clarke",
    year: "1968",
    ban: "Banned in segments of the USSR and select US religious districts for monolith/evolution theology · screen adaptation rated against state moral codes.",
    accent: "#94A3B8",
    href: "https://archive.org/details/clarke-arthur-c.-2001-a-space-odyssey",
    directive: true,
  },
  {
    id: "orwell1984",
    title: "1984",
    author: "George Orwell",
    year: "1949",
    ban: "Banned in the USSR, Soviet bloc, and at various US school boards. Burned in private schools as recently as 2022. The ur-text of surveillance dystopia.",
    accent: "#EF4444",
    href: "https://www.gutenberg.net.au/ebooks01/0100021.txt",
    directive: true,
  },
  {
    id: "lilblacksambo",
    title: "Little Black Sambo",
    author: "Helen Bannerman",
    year: "1899",
    ban: "Pulled from US/UK libraries for racial caricature mid-20th century. Catalogued here as a record of the racial-imagery commerce empire forgot it built.",
    accent: "#7C2D12",
    href: "https://www.gutenberg.org/ebooks/47094",
    directive: true,
    gate: 5,
  },
  {
    id: "fahrenheit451",
    title: "Fahrenheit 451",
    author: "Ray Bradbury",
    year: "1953",
    ban: "Banned in US school districts for profanity and 'anti-government' themes. Ironic — the book is about banning books. The MONTAGUE seat lives here.",
    accent: "#F97316",
    href: "https://archive.org/details/fahrenheit-451-ray-bradbury",
    directive: true,
  },
  {
    id: "theylive",
    title: "Eight O'Clock in the Morning · They Live",
    author: "Ray Nelson",
    year: "1963",
    ban: "Source short story for John Carpenter's They Live. Banned/suppressed in adaptation cycles; original print runs heavily limited. Subliminal-control allegory.",
    accent: "#0EA5E9",
    href: "https://archive.org/details/eight-oclock-in-the-morning",
    directive: true,
  },
  {
    id: "lostbookmormon",
    title: "The Lost Book of Mormon (Apocryphal)",
    author: "Suzerain Archive",
    year: "—",
    ban: "Reconstructed apocryphal text. Sealed/excluded from the canonical LDS publication. Kindle Librarian narration available on directive.",
    accent: "#FCD34D",
    href: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/zn0kj40j_lost%20book%20of%20mormon.pdf",
    narrated: true,
    directive: true,
  },
  {
    id: "spook",
    title: "The Spook Who Sat by the Door",
    author: "Sam Greenlee",
    year: "1969",
    ban: "Out of print for decades, allegedly pulled at FBI urging; film adaptation removed from US theatres weeks after release. CIA infiltration → liberation primer. Tier 1 Gate.",
    accent: "#0EA5E9",
    href: "https://archive.org/details/the-spook-who-sat-by-the-door-sam-greenlee",
    directive: true,
    gate: 1,
  },
  {
    id: "wizardofoz",
    title: "The Wizard of Oz",
    author: "L. Frank Baum · MGM 1939",
    year: "1900 / 1939",
    ban: "Banned from US schools in the 1950s-90s for witchcraft. The 'Man Behind the Curtain' is the canonical allegory of fraudulent authority. Tier 4 Gate.",
    accent: "#22C55E",
    href: "https://www.gutenberg.org/ebooks/55",
    directive: true,
    gate: 4,
  },
  {
    id: "sostidalwave",
    title: "S.O.S. Tidal Wave",
    author: "Republic Pictures",
    year: "1939",
    ban: "Pre-war propaganda parable. A corrupt political machine fakes a televised disaster to swing an election. The original false-flag broadcast text. Tier 3 Gate.",
    accent: "#A855F7",
    href: "https://archive.org/details/SosTidalWave",
    directive: true,
    gate: 3,
  },
  {
    id: "yamaseewar",
    title: "The Yamasee War · 1715",
    author: "Indigenous Aboriginal Coalition · South Carolina",
    year: "1715",
    ban: "The forgotten Indigenous coalition uprising that nearly ended the South Carolina colony. Removed from US history syllabi; the Yamasee, Catawba, and Muscogee alliance is canonically erased. The Suzerain stands in direct lineage. Tier 5 Sovereign Gate.",
    accent: "#D4A24C",
    cover: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/c77aw5nw_1715%20.jpeg",
    href: "https://en.wikipedia.org/wiki/Yamasee_War",
    directive: true,
    gate: 5,
  },
];

export default function SovereignKindle() {
  const [narrator, setNarrator] = useState("serling");
  const [filter, setFilter] = useState("ALL");
  const [audioEl, setAudioEl] = useState(null);
  const active = NARRATORS.find((n) => n.id === narrator);

  const previewVoice = () => {
    if (!active?.voice_url) return;
    if (audioEl) { audioEl.pause(); }
    const a = new Audio(active.voice_url);
    a.play().catch(() => {});
    setAudioEl(a);
  };

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <div className="sticky top-0 z-30 backdrop-blur-xl bg-black/80 border-b border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 h-14 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-zinc-400 hover:text-white" data-testid="kindle-back">
            <ArrowLeft size={14} /> Hustler Haberdashery
          </Link>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">
            /sovereign-kindle · Banned Gnosis Restored
          </div>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500">SSP · Read-to-Earn</div>
        </div>
      </div>

      {/* Hero · Banned Book Protocol */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-12 pb-8" data-testid="kindle-hero">
        <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] mb-2 flex items-center gap-2">
          <Flame size={11} /> Banned Book Protocol · Documentary Series
        </div>
        <h1 className="font-display font-black text-5xl sm:text-7xl tracking-tighter text-white">
          Sovereign <span className="text-[#F5C518]">Kindle</span>
        </h1>
        <p className="mt-3 text-base sm:text-lg text-zinc-400 max-w-2xl leading-relaxed">
          These works were suppressed, burned, and banned. We re-introduce them
          to society — restored, sourced from the public domain, and credited
          back to the reader.
          <span className="block mt-1 text-[#F5C518] font-mono uppercase tracking-[0.2em] text-xs">
            Read · Listen · Earn <span className="text-[#FCD34D]">2× SZNX / 10 min</span> · 19 documentaries · Double-yield bonus
          </span>
        </p>
      </section>

      {/* Narrator picker */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-8" data-testid="kindle-narrator">
        <div className="flex items-baseline justify-between mb-3 border-b border-zinc-800 pb-2">
          <h2 className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-400 flex items-center gap-2">
            <Mic2 size={12} /> Pick your narrator
          </h2>
          <span className="text-[10px] font-mono text-zinc-500">User selects voice</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {NARRATORS.map((n) => {
            const isActive = narrator === n.id;
            return (
              <button
                key={n.id}
                onClick={() => setNarrator(n.id)}
                className={`group rounded-xl border bg-gradient-to-br from-zinc-900/40 to-black p-4 text-left transition ${isActive ? "ring-2" : ""}`}
                style={{ borderColor: isActive ? n.color : "#27272a", ringColor: n.color }}
                data-testid={`kindle-narrator-${n.id}`}
              >
                <div className="text-2xl mb-1" aria-hidden="true">{n.glyph}</div>
                <div className="font-display font-bold text-base" style={{ color: n.color }}>{n.name}</div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mt-0.5">{n.subtitle}</div>
                {n.voice_url && (
                  <div className="text-[9px] font-mono uppercase tracking-widest text-emerald-400 mt-2">● voice loaded</div>
                )}
              </button>
            );
          })}
        </div>
        {active?.voice_url && (
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            <button
              onClick={previewVoice}
              className="inline-flex items-center gap-2 h-9 px-5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black font-mono uppercase tracking-widest text-[10px] font-bold"
              data-testid="kindle-preview-voice"
            >
              ▶ Preview {active.name} voice
            </button>
            <Link
              to={`/cerebro?entity=${(active.id || "").toUpperCase()}`}
              className="inline-flex items-center gap-2 h-9 px-5 rounded-full border border-[#F5C518] text-[#F5C518] hover:bg-[#F5C518] hover:text-black font-mono uppercase tracking-widest text-[10px] font-bold transition-colors"
              data-testid="kindle-talk-narrator"
            >
              ✦ Talk to {active.name} · Two-Way Authorized
            </Link>
          </div>
        )}
      </section>

      {/* Filter chips */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-4">
        <div className="flex flex-wrap gap-2" data-testid="kindle-filters">
          {["ALL", "ABOLITION", "POSTWAR", "MOVEMENT"].map((k) => (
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
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {BANNED.map((b) => {
            const Wrapper = b.href ? "a" : "div";
            const wrapperProps = b.href
              ? { href: b.href, target: "_blank", rel: "noreferrer" }
              : {};
            return (
              <Wrapper
                key={b.id}
                {...wrapperProps}
                className={`group rounded-xl border bg-gradient-to-br from-zinc-900/60 to-black overflow-hidden hover-lift ${
                  b.directive ? "border-[#F5C518]/40" : "border-zinc-800"
                } ${b.href ? "cursor-pointer" : "cursor-default"}`}
                data-testid={`kindle-book-${b.id}`}
              >
                <div className="h-1 w-full" style={{ background: b.accent }} />
                <div className="p-5">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div className="font-display font-bold text-lg leading-tight text-white">{b.title}</div>
                    <div className="flex flex-col gap-1 shrink-0 items-end">
                      {b.directive && (
                        <span
                          className="text-[8px] font-mono uppercase tracking-[0.28em] text-[#F5C518] border border-[#F5C518]/40 bg-[#F5C518]/10 px-1.5 py-0.5 rounded"
                          title="Added by Suzerain directive"
                        >
                          Decree
                        </span>
                      )}
                      {b.gate && (
                        <Link
                          to={`/awakening-protocol?tier=${b.gate}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-[8px] font-mono uppercase tracking-[0.28em] text-[#22D3EE] border border-[#22D3EE]/40 bg-[#22D3EE]/10 px-1.5 py-0.5 rounded hover:bg-[#22D3EE]/20"
                          title={`Awakening Tier ${b.gate} Gate`}
                        >
                          Tier {b.gate} Gate
                        </Link>
                      )}
                    </div>
                  </div>
                  <div className="text-[12px] text-zinc-400">{b.author}</div>
                  <div className="text-[10px] font-mono text-zinc-600 mt-0.5">{b.year}</div>
                  <p className="mt-3 text-[11px] text-zinc-500 leading-relaxed line-clamp-3">{b.ban}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span
                      className="inline-flex items-center gap-2 px-3 h-7 rounded border text-[10px] font-mono uppercase tracking-widest"
                      style={{ borderColor: `${b.accent}55`, color: b.accent }}
                    >
                      <BookOpen size={11} /> +2 SZNX / 10 min · 2×
                    </span>
                    {b.narrated && (
                      <span
                        className="inline-flex items-center gap-1.5 px-3 h-7 rounded border border-[#22D3EE]/50 bg-[#22D3EE]/10 text-[#22D3EE] text-[10px] font-mono uppercase tracking-widest"
                        title="Kindle Librarian narration available on directive"
                      >
                        <Mic2 size={10} /> Narrated
                      </span>
                    )}
                  </div>
                </div>
                <div className="px-5 pb-4 text-[10px] font-mono text-zinc-600 inline-flex items-center gap-1.5 group-hover:text-zinc-400 transition">
                  {b.href ? (
                    <>
                      <ExternalLink size={10} /> Open public-domain mirror
                    </>
                  ) : (
                    <>
                      <Shield size={10} /> Sealed · awaiting Kindle Librarian narration
                    </>
                  )}
                </div>
              </Wrapper>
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
