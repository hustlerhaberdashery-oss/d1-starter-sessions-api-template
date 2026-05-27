import React, { useState } from "react";
import { Globe2, Trophy } from "lucide-react";

/**
 * <WorldCupGlobalStrip /> — global broadcast badge with World Cup insignia.
 *
 * Signals the empire's intent to carry streams globally. Languages serve
 * as the "available signal map" — clicking a language chip is currently a
 * visual selector only (i18n routing comes post-launch). The World Cup
 * insignia frames the global broadcast ambition.
 */
const LANGUAGES = [
  { code: "EN", label: "English", region: "United States" },
  { code: "TWI", label: "Twi", region: "Ghana · Brong-Ahafo" },
  { code: "ES", label: "Español", region: "México · LATAM" },
  { code: "PT", label: "Português", region: "Brasil" },
  { code: "FR", label: "Français", region: "France · Côte d'Ivoire" },
  { code: "AR", label: "العربية", region: "MENA" },
  { code: "SW", label: "Kiswahili", region: "East Africa" },
  { code: "HI", label: "हिन्दी", region: "Bhārat" },
  { code: "ZH", label: "中文", region: "中国" },
  { code: "JA", label: "日本語", region: "日本" },
];

export default function WorldCupGlobalStrip() {
  const [active, setActive] = useState("EN");
  const current = LANGUAGES.find((l) => l.code === active);
  return (
    <section
      className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-10"
      data-testid="worldcup-global-strip"
    >
      <div className="rounded-2xl border border-[#F5C518]/30 bg-gradient-to-br from-[#0F0F0A] via-black to-[#0A0F1A] overflow-hidden">
        <div className="grid lg:grid-cols-[1fr_1.4fr] gap-0">
          {/* LEFT — World Cup insignia + headline */}
          <div className="p-6 sm:p-10 border-b lg:border-b-0 lg:border-r border-[#F5C518]/20">
            <div className="inline-flex items-center gap-2 mb-3">
              {/* World Cup-styled insignia (SVG, not the FIFA mark — sovereign trophy) */}
              <svg width="36" height="36" viewBox="0 0 64 64" aria-hidden="true">
                <defs>
                  <linearGradient id="trophyGold" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FCD34D" />
                    <stop offset="50%" stopColor="#F5C518" />
                    <stop offset="100%" stopColor="#B45309" />
                  </linearGradient>
                </defs>
                <circle cx="32" cy="22" r="14" fill="url(#trophyGold)" stroke="#F5C518" strokeWidth="1" />
                <path d="M22 32 Q32 44 42 32" stroke="#F5C518" strokeWidth="2" fill="none" />
                <rect x="26" y="42" width="12" height="6" fill="#F5C518" />
                <rect x="22" y="48" width="20" height="4" rx="1" fill="#B45309" />
                <circle cx="32" cy="20" r="4" fill="#0A0A0A" opacity="0.4" />
              </svg>
              <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] font-bold">
                Sovereign Global Broadcast
              </div>
            </div>
            <h2 className="font-display font-black text-3xl sm:text-5xl tracking-tighter leading-[0.95] text-white mb-3">
              <Trophy size={28} className="inline -mt-1 mr-1 text-[#FCD34D]" />
              World{" "}
              <span className="text-[#F5C518]">Carries</span>{" "}
              The Signal.
            </h2>
            <p className="text-zinc-400 text-sm max-w-md">
              From Brong-Ahafo to Brasília, Marseille to Mumbai — the empire's
              streams cross borders by design. Frequency{" "}
              <span className="text-[#F5C518] font-bold">2674</span> doesn't
              know a passport.
            </p>
          </div>

          {/* RIGHT — language matrix */}
          <div className="p-6 sm:p-10">
            <div className="flex items-center justify-between mb-3">
              <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-zinc-500 inline-flex items-center gap-2">
                <Globe2 size={11} /> Language Matrix · {LANGUAGES.length} carrier rails
              </div>
              <div className="text-[9px] font-mono uppercase tracking-widest text-zinc-600">
                Tap to flag your region
              </div>
            </div>
            <div className="flex flex-wrap gap-2" data-testid="worldcup-langs">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  onClick={() => setActive(l.code)}
                  className={`h-10 px-3 rounded-full text-xs font-mono uppercase tracking-widest font-bold border transition-colors ${
                    active === l.code
                      ? "bg-[#F5C518] text-black border-transparent"
                      : "border-zinc-700 text-zinc-300 hover:border-[#F5C518]/60"
                  }`}
                  data-testid={`worldcup-lang-${l.code}`}
                >
                  {l.label}
                </button>
              ))}
            </div>
            {current && (
              <div className="mt-5 rounded-lg border border-[#F5C518]/30 bg-black/60 p-4">
                <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518] mb-1">
                  ▸ Carrying signal in · {current.label}
                </div>
                <div className="font-display font-black text-lg text-white">
                  {current.region}
                </div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mt-1">
                  i18n routing activates post-ROKU launch · selector persists in session
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
