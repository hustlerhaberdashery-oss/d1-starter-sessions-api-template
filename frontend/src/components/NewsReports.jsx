import React, { useEffect, useState } from "react";
import { Newspaper, ExternalLink, Loader2, Globe, AlertTriangle, Sparkles } from "lucide-react";

/**
 * <NewsReports /> — Sovereign WordPress feed + Meta Business Suite anchor.
 * Reads /api/news every page load; the backend caches for 10 min.
 *
 * Also surfaces the auto-drafted CEREBRO Global News Reports
 * (`/api/news/cerebro`) — the daemon writes a fresh sovereign briefing
 * every NEWS_DRAFT_INTERVAL_HOURS in the Suzerain's voice and stores
 * the draft in MongoDB (plus pushes to WordPress as a draft when
 * WORDPRESS_APP_PASSWORD is configured).
 */
const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL ||
  (typeof window !== "undefined" ? window.location.origin : "");

const META_SUITE = "https://business.facebook.com/latest/home/?asset_id=";

function relative(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d)) return "";
  const s = Math.max(1, Math.floor((Date.now() - d.getTime()) / 1000));
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return d.toLocaleDateString();
}

export default function NewsReports() {
  const [items, setItems] = useState([]);
  const [cerebroDrafts, setCerebroDrafts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    Promise.all([
      fetch(`${BACKEND_URL}/api/news?limit=9`).then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.detail || `HTTP ${r.status}`);
        return j.items || [];
      }),
      fetch(`${BACKEND_URL}/api/news/cerebro?limit=6`)
        .then((r) => (r.ok ? r.json() : { items: [] }))
        .then((j) => j.items || [])
        .catch(() => []),
    ])
      .then(([wp, drafts]) => {
        setItems(wp);
        setCerebroDrafts(drafts);
      })
      .catch((e) => setErr(e.message || "News feed unreachable"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <section
      className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-12"
      data-testid="news-reports"
    >
      <div className="flex items-baseline justify-between mb-6 border-b border-zinc-800 pb-3 gap-4">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] font-bold mb-1 flex items-center gap-2">
            <Newspaper size={11} /> News & Reports · WordPress + Meta Business Suite
          </div>
          <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tighter text-white leading-tight">
            Direct from the <span className="text-[#F5C518]">Suzerain Desk</span>.
          </h2>
          <p className="text-[12px] text-zinc-400 mt-1 max-w-2xl">
            Long-form essays from the Hustler Haberdashery WordPress, syndicated through
            Meta Business Suite. Refreshed every 10 minutes.
          </p>
        </div>
        <a
          href="https://thehustlershaberdashery.wordpress.com/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-zinc-800 hover:border-[#F5C518] hover:text-[#F5C518] text-zinc-400 text-[10px] font-mono uppercase tracking-widest"
          data-testid="news-source"
        >
          <Globe size={11} /> Source
        </a>
      </div>

      {loading && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-40 rounded-xl bg-zinc-950 border border-zinc-800 animate-pulse" />
          ))}
        </div>
      )}

      {err && !loading && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-300 px-4 py-3 text-[12px] inline-flex items-start gap-2" data-testid="news-error">
          <AlertTriangle size={13} className="mt-0.5 shrink-0" /> {err}
        </div>
      )}

      {!loading && items.length === 0 && !err && (
        <div className="text-center text-zinc-500 text-[12px] py-10">
          No posts yet from the WordPress feed.
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((it, idx) => (
          <a
            key={`${it.link}-${idx}`}
            href={it.link}
            target="_blank"
            rel="noopener noreferrer"
            className="group rounded-xl border border-zinc-800 hover:border-[#F5C518] bg-gradient-to-br from-zinc-950 to-black p-5 transition flex flex-col"
            data-testid={`news-item-${idx}`}
          >
            <div className="text-[9px] font-mono uppercase tracking-widest text-zinc-600 flex items-center gap-1.5">
              <Loader2 size={9} className="opacity-0" /> {relative(it.published)}
            </div>
            <h3 className="font-display font-bold text-base text-white mt-2 leading-tight line-clamp-3">{it.title}</h3>
            {it.summary && (
              <p className="mt-2 text-[12px] text-zinc-400 leading-relaxed line-clamp-3">{it.summary}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {(it.categories || []).slice(0, 3).map((c, i) => (
                <span key={i} className="text-[9px] font-mono uppercase tracking-widest text-[#22D3EE] border border-[#22D3EE]/30 bg-[#22D3EE]/5 px-1.5 py-0.5 rounded">
                  {c}
                </span>
              ))}
            </div>
            <div className="mt-4 inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-widest text-[#F5C518] group-hover:text-[#FFD83D]">
              Read full essay <ExternalLink size={10} />
            </div>
          </a>
        ))}
      </div>

      {/* ─── CEREBRO auto-drafted Global News Reports ─── */}
      {cerebroDrafts.length > 0 && (
        <div className="mt-10" data-testid="cerebro-news-section">
          <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.3em] text-[#22D3EE] mb-3">
            <Sparkles size={11} />
            <span>CEREBRO · Global News Reports · auto-drafted</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {cerebroDrafts.map((d, idx) => (
              <article
                key={d.id || idx}
                className="rounded-xl border border-[#22D3EE]/30 bg-gradient-to-br from-[#001a1a] via-zinc-950 to-black p-5"
                data-testid={`cerebro-draft-${idx}`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="text-[9px] font-mono uppercase tracking-widest text-[#22D3EE]">
                    {d.beat || "Sovereign Briefing"}
                  </div>
                  <div className="text-[9px] font-mono uppercase tracking-widest text-zinc-600">
                    {relative(d.created_at)}
                  </div>
                </div>
                <h3 className="font-display font-bold text-base text-white leading-tight mb-2">
                  {d.title}
                </h3>
                <div
                  className="text-[12px] text-zinc-300 leading-relaxed prose-invert max-h-44 overflow-hidden relative"
                  dangerouslySetInnerHTML={{ __html: d.body }}
                />
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[9px] font-mono uppercase tracking-widest">
                  {d.wp_pushed ? (
                    <a
                      href={d.wp_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#F5C518] hover:underline inline-flex items-center gap-1"
                    >
                      View on WordPress <ExternalLink size={9} />
                    </a>
                  ) : (
                    <span className="text-zinc-600">
                      Local draft · WP push pending creds
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
