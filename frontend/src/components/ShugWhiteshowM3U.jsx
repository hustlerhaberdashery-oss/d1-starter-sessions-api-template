import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Download, Music2, ExternalLink, Disc3 } from "lucide-react";

/**
 * <ShugWhiteshowM3U /> — Landing tile for the Sovereign Artifacts archive.
 *
 * Pulls items from /api/shug-whiteshow/items (Jellyfin "SHUG WHITESHOW"
 * library + manually-ingested artifacts blended) and surfaces:
 *   - Counter pill ("N artifacts")
 *   - One-click M3U download (drops straight into VLC/Jellyfin clients)
 *   - First 6 titles as a tease (no exhaustive enumeration per Suzerain decree)
 *
 * If the archive is empty the tile renders a quiet "Vault sealed" state
 * with the ingest curl example for the Suzerain.
 */
export default function ShugWhiteshowM3U() {
  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const M3U_URL = `${(process.env.REACT_APP_BACKEND_URL || "").replace(/\/$/, "")}/api/shug-whiteshow/playlist.m3u8`;

  useEffect(() => {
    api
      .get("/shug-whiteshow/items")
      .then((r) => {
        setItems((r.data.items || []).slice(0, 6));
        setCount(r.data.count || 0);
      })
      .catch(() => {
        setItems([]);
        setCount(0);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <section
      className="mx-auto max-w-7xl px-4 sm:px-8 py-12"
      data-testid="shug-whiteshow-m3u"
    >
      <div className="rounded-2xl border border-[#F5C518]/30 bg-gradient-to-br from-[#0a0a0f] via-black to-[#1a0f00] p-6 sm:p-10">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
          <div className="flex-1">
            <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] mb-3">
              <Disc3 size={12} />
              <span>Sovereign Artifacts of Antiquity</span>
            </div>
            <h2 className="font-display font-black text-3xl sm:text-4xl text-white tracking-tighter mb-3">
              SHUG WHITESHOW · The Vault Playlist
            </h2>
            <p className="text-sm text-zinc-400 max-w-2xl leading-relaxed">
              The full sovereign archive — vault library + ingested
              artifacts blended into a single M3U. Drop into VLC,
              your sovereign vault client, IPTV Smarters, or Restream. Catalog stays
              off-screen by decree; the playlist is the only public surface.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <a
                href={M3U_URL}
                download="shug-whiteshow.m3u8"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[#F5C518] text-black text-[11px] font-mono uppercase tracking-widest font-black hover:bg-[#FCD34D] transition-colors"
                data-testid="shug-m3u-download"
              >
                <Download size={14} />
                Download M3U
              </a>
              <a
                href={M3U_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-full border border-[#F5C518]/50 text-[#F5C518] text-[11px] font-mono uppercase tracking-widest hover:bg-[#F5C518]/10 transition-colors"
                data-testid="shug-m3u-open"
              >
                <ExternalLink size={14} />
                Open Stream URL
              </a>
              <div
                className="inline-flex items-center gap-2 h-10 px-3 rounded-full border border-zinc-700 bg-zinc-900/60 text-[10px] font-mono uppercase tracking-widest text-zinc-300"
                data-testid="shug-m3u-count"
              >
                <Music2 size={12} className="text-[#F5C518]" />
                {loading ? "…" : `${count} artifacts`}
              </div>
            </div>
          </div>

          {/* Tease — first 6 only */}
          <div className="md:w-80 w-full">
            <div className="text-[9px] font-mono uppercase tracking-[0.3em] text-zinc-500 mb-2">
              Recent · sample
            </div>
            <div className="rounded-xl border border-zinc-800 bg-black/60 backdrop-blur p-3 max-h-64 overflow-y-auto">
              {loading && (
                <div className="text-[11px] font-mono text-zinc-600 py-3 text-center">
                  Loading vault…
                </div>
              )}
              {!loading && items.length === 0 && (
                <div className="text-[11px] font-mono text-zinc-500 py-3 text-center leading-relaxed">
                  Vault sealed. Awaiting ingest from{" "}
                  <span className="text-[#F5C518]">smb://oracle/F/SHUG WHITESHOW</span> or
                  Vault sync.
                </div>
              )}
              {!loading &&
                items.map((it, idx) => (
                  <div
                    key={it.id || idx}
                    className="flex items-center gap-2 py-1.5 px-1 text-[11px] text-zinc-300 hover:bg-zinc-900/80 rounded transition-colors"
                    data-testid={`shug-item-${idx}`}
                  >
                    <span className="text-[#F5C518] font-mono">▸</span>
                    <span className="flex-1 truncate">{it.title}</span>
                    {it.source === "jellyfin" && (
                      <span className="text-[8px] font-mono uppercase text-emerald-500/70">VLT</span>
                    )}
                  </div>
                ))}
            </div>
            <div className="mt-2 text-[9px] font-mono uppercase tracking-widest text-zinc-600 text-center">
              Tap M3U → VLC opens · Frequency 2674
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
