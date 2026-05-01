import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "@/lib/api";
import { Lock, Sparkles } from "lucide-react";

/**
 * The Singularity Trinity row — Binge TV Awards · Chainflower · Poet Saav.
 * Masters live on the Suzerain's sovereign-core drive; this row advertises
 * them as "Coming Soon · Singularity Uplink" until a stream_url is set via
 * POST /api/originals/upsert. Clicking any tile funnels through /trial so the
 * same conversion loop captures casual visitors + confirmed vassals alike.
 */
export default function OriginalsRow() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    api
      .get("/originals")
      .then((r) => setItems(r.data.originals || []))
      .catch(() => {});
  }, []);

  if (!items.length) return null;

  return (
    <section
      className="mx-auto max-w-[1440px] px-4 sm:px-10 py-6"
      data-testid="originals-row"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5">
          <Sparkles size={14} className="text-[#F5C518]" />
          <h3 className="font-display font-bold text-lg tracking-tight">
            Singularity Originals · Genesis Trinity
          </h3>
        </div>
        <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#F5C518]/80">
          01 · Originals Vault
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((o) => (
          <OriginalCard key={o.id} original={o} />
        ))}
      </div>
    </section>
  );
}

function OriginalCard({ original: o }) {
  const locked = !o.stream_url;
  return (
    <div
      className="group relative overflow-hidden rounded-xl border border-white/10 bg-zinc-900/40 hover:border-[#F5C518]/40 transition-all"
      data-testid={`original-card-${o.id}`}
    >
      <div className="relative aspect-video bg-black">
        {o.poster && (
          <img
            src={o.poster}
            alt={o.title}
            className="absolute inset-0 h-full w-full object-cover opacity-70 group-hover:opacity-90 transition-opacity"
            loading="lazy"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
        {locked && (
          <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-black/80 border border-[#F5C518]/50 text-[#F5C518] font-mono uppercase tracking-[0.22em] text-[9px] font-bold">
            <Lock size={10} />
            Coming Soon
          </div>
        )}
        <div className="absolute bottom-3 left-3 right-3">
          <div className="font-display font-bold text-base text-white leading-tight">{o.title}</div>
          <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-zinc-400 mt-1">
            {o.subtitle || "Original"}
          </div>
        </div>
      </div>
      <div className="p-3 flex items-center justify-between">
        <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
          {o.id}
        </span>
        {locked ? (
          <Link
            to="/trial"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F5C518]/15 border border-[#F5C518]/40 text-[#F5C518] font-mono uppercase tracking-widest text-[9px] font-bold hover:bg-[#F5C518] hover:text-black transition-colors"
            data-testid={`original-uplink-${o.id}`}
          >
            Singularity Uplink
          </Link>
        ) : (
          <a
            href={o.stream_url}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500 text-black font-mono uppercase tracking-widest text-[9px] font-bold"
          >
            Stream ▸
          </a>
        )}
      </div>
    </div>
  );
}
