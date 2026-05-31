import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Play, Heart, Eye } from "lucide-react";

/**
 * <TikTokSignal /> — Landing strip showing the latest TikTok posts
 * captured by the Zapier webhook (`@suzerain.online` + roster handles).
 *
 * Auto-refreshes every 90s so a freshly-posted TikTok shows up without
 * a page reload. When Zapier has never fired (empty collection), the
 * strip renders a sovereign placeholder with the roster handles.
 */
export default function TikTokSignal() {
  const [posts, setPosts] = useState([]);
  const [roster, setRoster] = useState([]);
  const [zapierConfigured, setZapierConfigured] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = () => {
    api
      .get("/tiktok/feed?limit=12")
      .then((r) => {
        setPosts(r.data.items || []);
        setRoster(r.data.roster || []);
        setZapierConfigured(r.data.zapier_configured);
      })
      .catch(() => {
        /* noop — render placeholder */
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 90_000);
    return () => clearInterval(t);
  }, []);

  return (
    <section
      className="mx-auto max-w-7xl px-4 sm:px-8 py-10"
      data-testid="tiktok-signal"
    >
      <div className="flex items-end justify-between mb-4">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518] mb-1">
            TikTok Signal · Auto-Feed
          </div>
          <h2 className="font-display font-black text-2xl sm:text-3xl text-white tracking-tighter">
            @suzerain.online · The Hustler Haberdashery
          </h2>
        </div>
        <div
          className={`hidden sm:inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[9px] font-mono uppercase tracking-widest ${
            zapierConfigured
              ? "border border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
              : "border border-zinc-700 bg-zinc-900/60 text-zinc-400"
          }`}
          data-testid="tiktok-zapier-status"
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${zapierConfigured ? "bg-emerald-400 animate-pulse" : "bg-zinc-500"}`}
          />
          {zapierConfigured ? "Zapier armed" : "Zapier standby"}
        </div>
      </div>

      {/* Roster pills */}
      <div className="flex flex-wrap gap-2 mb-5">
        {roster.map((r) => (
          <a
            key={r.handle}
            href={`https://www.tiktok.com/@${r.handle}`}
            target="_blank"
            rel="noreferrer"
            className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-full text-[10px] font-mono uppercase tracking-widest border transition-colors ${
              r.banned
                ? "border-red-500/40 bg-red-500/5 text-red-400/80 line-through"
                : r.primary
                ? "border-[#F5C518]/60 bg-[#F5C518]/10 text-[#F5C518] hover:bg-[#F5C518]/20"
                : "border-zinc-700 bg-zinc-900/60 text-zinc-300 hover:border-zinc-400"
            }`}
            data-testid={`tiktok-roster-${r.handle}`}
          >
            @{r.handle}
            {r.banned && <span className="text-[8px]">BANNED</span>}
          </a>
        ))}
      </div>

      {/* Feed grid */}
      {loading ? (
        <div className="h-44 rounded-xl border border-zinc-800 bg-zinc-900/40 flex items-center justify-center text-[10px] font-mono uppercase tracking-widest text-zinc-500">
          Tuning the signal…
        </div>
      ) : posts.length === 0 ? (
        <div
          className="rounded-xl border border-[#F5C518]/20 bg-gradient-to-br from-[#0a0a0f] to-black p-6 text-center"
          data-testid="tiktok-empty"
        >
          <div className="text-sm text-zinc-300 mb-1">
            Awaiting Zapier signal — no posts ingested yet.
          </div>
          <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
            Zap: TikTok → New Video → POST{" "}
            <span className="text-[#F5C518]">/api/tiktok/zapier</span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {posts.map((p) => (
            <a
              key={p.id}
              href={p.video_url}
              target="_blank"
              rel="noreferrer"
              className="group relative rounded-xl overflow-hidden border border-zinc-800 hover:border-[#F5C518]/60 aspect-[9/16] bg-zinc-900 transition-colors"
              data-testid={`tiktok-post-${p.id}`}
            >
              {p.poster ? (
                <img
                  src={p.poster}
                  alt={p.caption || "TikTok post"}
                  className="absolute inset-0 w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
                  loading="lazy"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-[#F5C518]/20 to-black" />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-3">
                <div className="text-[9px] font-mono uppercase tracking-widest text-[#F5C518] mb-1">
                  @{p.handle}
                </div>
                <div className="text-[11px] text-white line-clamp-2 leading-snug">
                  {p.caption || "Untitled signal"}
                </div>
                <div className="mt-1.5 flex items-center gap-3 text-[9px] font-mono text-zinc-400">
                  {p.likes != null && (
                    <span className="inline-flex items-center gap-0.5">
                      <Heart size={9} />
                      {p.likes}
                    </span>
                  )}
                  {p.views != null && (
                    <span className="inline-flex items-center gap-0.5">
                      <Eye size={9} />
                      {p.views}
                    </span>
                  )}
                </div>
              </div>
              <div className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/70 backdrop-blur flex items-center justify-center text-[#F5C518] group-hover:scale-110 transition-transform">
                <Play size={12} fill="currentColor" />
              </div>
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
