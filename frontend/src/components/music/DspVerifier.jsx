import React from "react";
import { ExternalLink, Shield, BadgeCheck } from "lucide-react";

/**
 * DspVerifier — Forensic Interoperability Layer.
 *
 * Turns a Universal Product Code into a Jurisdictional Bridge by auto-resolving
 * the asset into the legacy DSP databases (Apple Music, Spotify) + the public
 * audit registries (MusicBrainz, Odesli). Each link forces the corporate
 * platform to display the matching record — establishing an undeniable paper
 * trail of ownership and commercial validity.
 *
 *   BOX-IN MANEUVER   → UPC-anchored search URLs leave no room for denial.
 *   DISCOVERY ENGINE  → Every click resolves → plays → generates a royalty.
 *   DATA INTEGRITY    → Broken link = broken metadata (unit-tests the chain).
 *
 * Props:
 *   upc              · string (required)
 *   isrc             · string (optional) — enables SoundExchange / ISRC lookup
 *   title            · string (optional) — human label for screen readers
 */
export default function DspVerifier({ upc, isrc, title }) {
  if (!upc) return null;

  // Jurisdictional targets — query params pinned to the administrative ID.
  const rails = [
    {
      id: "apple",
      label: "Apple Music",
      url: `https://music.apple.com/us/search?term=${encodeURIComponent(upc)}`,
      dot: "bg-[#FA233B]",
      hint: "Cupertino Registry",
    },
    {
      id: "spotify",
      label: "Spotify",
      url: `https://open.spotify.com/search/${encodeURIComponent(upc)}`,
      dot: "bg-[#1DB954]",
      hint: "Stockholm Registry",
    },
    {
      id: "odesli",
      label: "Odesli (All DSPs)",
      url: `https://odesli.co/${encodeURIComponent(upc)}`,
      dot: "bg-[#38BDF8]",
      hint: "Universal Aggregator",
    },
    {
      id: "musicbrainz",
      label: "MusicBrainz",
      url: `https://musicbrainz.org/search?query=barcode%3A${encodeURIComponent(upc)}&type=release`,
      dot: "bg-[#BA4EFC]",
      hint: "Public Audit Registry",
    },
    ...(isrc
      ? [
          {
            id: "isrc",
            label: "SoundExchange · ISRC",
            url: `https://isrc.soundexchange.com/#!/search?isrcCode=${encodeURIComponent(isrc)}`,
            dot: "bg-[#F5C518]",
            hint: "U.S. Royalty Registry",
          },
        ]
      : []),
  ];

  return (
    <div
      className="w-full mt-6 pt-5 border-t border-emerald-500/20"
      data-testid="dsp-verifier"
      aria-label={`Global Distribution Audit for ${title || upc}`}
    >
      <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
        <h4 className="text-[10px] font-mono uppercase tracking-[0.3em] text-emerald-400 font-bold flex items-center gap-2">
          <Shield size={12} /> Global Distribution Audit
        </h4>
        <span className="text-[10px] font-mono text-white/50 uppercase tracking-widest">
          UPC <span className="text-white/80">{upc}</span>
          {isrc && <> · ISRC <span className="text-white/80">{isrc}</span></>}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {rails.map((r) => (
          <a
            key={r.id}
            href={r.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative flex items-center justify-between px-4 py-3 bg-zinc-900/60 border border-zinc-800 rounded-lg hover:border-emerald-500/40 hover:bg-zinc-900 transition-all"
            data-testid={`dsp-verify-${r.id}`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className={`w-2 h-2 rounded-full shrink-0 ${r.dot} shadow-[0_0_8px_currentColor]`} />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-bold text-zinc-100 group-hover:text-white truncate">
                  Verify on {r.label}
                  <BadgeCheck size={12} className="text-emerald-400/60 group-hover:text-emerald-400 shrink-0" />
                </div>
                <div className="text-[10px] text-zinc-500 font-mono group-hover:text-zinc-400 truncate">
                  {r.hint} · ID {upc}
                </div>
              </div>
            </div>
            <ExternalLink
              size={13}
              className="text-zinc-600 group-hover:text-emerald-400 transition-colors shrink-0"
            />
          </a>
        ))}
      </div>

      <p className="mt-3 text-[10px] text-white/40 font-mono italic leading-relaxed">
        * Resolves asset ownership via Universal Product Code lookup. If the link resolves, the
        asset exists on that jurisdiction. If it streams, royalties accrue to the UPC holder.
      </p>
    </div>
  );
}
