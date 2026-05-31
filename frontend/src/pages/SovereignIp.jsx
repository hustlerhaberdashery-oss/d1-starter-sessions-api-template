import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft, Loader2, AlertTriangle, Shield, Flame, Eye,
  FileCode, FileText, FileJson, Globe, Tag, Hash, ExternalLink,
  Copy, Check,
} from "lucide-react";

/**
 * /sovereign-ip — Public registry of the founder's reclaimed IP after
 * TikTok takedown. Sourced from /api/sovereign-ip. Every artifact is
 * inline-viewable + copy-to-clipboard ready.
 */
const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL ||
  (typeof window !== "undefined" ? window.location.origin : "");

const KIND_ICON = {
  python: FileCode,
  javascript: FileCode,
  json: FileJson,
  html: Globe,
  text: FileText,
};

const KIND_ACCENT = {
  python: "#22D3EE",
  javascript: "#F5C518",
  json: "#A855F7",
  html: "#E50914",
  text: "#22C55E",
};

export default function SovereignIp() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(null); // currently expanded slug
  const [bodies, setBodies] = useState({});
  const [copied, setCopied] = useState(null);

  useEffect(() => {
    fetch(`${BACKEND_URL}/api/sovereign-ip`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.detail || `HTTP ${r.status}`);
        setData(j);
      })
      .catch((e) => setErr(e.message || "Registry unreachable"))
      .finally(() => setLoading(false));
  }, []);

  const toggle = async (slug) => {
    if (open === slug) { setOpen(null); return; }
    setOpen(slug);
    if (bodies[slug] != null) return;
    try {
      const r = await fetch(`${BACKEND_URL}/api/sovereign-ip/${slug}/raw`);
      const t = await r.text();
      setBodies((b) => ({ ...b, [slug]: t }));
    } catch {
      setBodies((b) => ({ ...b, [slug]: "[ failed to load raw artifact ]" }));
    }
  };

  const copyBody = (slug) => {
    const t = bodies[slug];
    if (!t || !navigator.clipboard) return;
    navigator.clipboard.writeText(t).then(() => {
      setCopied(slug);
      setTimeout(() => setCopied(null), 1800);
    });
  };

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <div className="sticky top-0 z-30 backdrop-blur-xl bg-black/80 border-b border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 h-14 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-zinc-400 hover:text-white" data-testid="sip-back">
            <ArrowLeft size={14} /> Hustler Haberdashery
          </Link>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">/sovereign-ip · Reclamation Registry</div>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500">SSP · U.C.C. 1-308</div>
        </div>
      </div>

      {/* HERO */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-12 pb-8" data-testid="sip-hero">
        <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] mb-2 flex items-center gap-2">
          <Flame size={11} /> Sovereign IP · Reclamation Registry
        </div>
        <h1 className="font-display font-black text-5xl sm:text-7xl tracking-tighter text-white">
          The Signal <span className="text-[#F5C518]">Cannot</span> Be Blocked.
        </h1>
        <p className="mt-4 text-base sm:text-lg text-zinc-400 max-w-2xl leading-relaxed">
          TikTok shut us down. We rebuilt the rail. Below is the canonical home
          for every reclaimed artifact — Cerebro initialization payloads, TELETRAN
          sky-spy modules, BRC-20 sentinels, ULTRON config, TikTok data reclamation
          scripts. Cloneable. Inspectable. <span className="text-white">Ours.</span>
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-[10px] font-mono uppercase tracking-widest">
          <span className="inline-flex items-center gap-1 px-2.5 h-7 rounded-full border border-[#F5C518]/40 text-[#F5C518] bg-[#F5C518]/5">
            <Shield size={9} /> SSP · Scepter Phoenix Global
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 h-7 rounded-full border border-[#22D3EE]/40 text-[#22D3EE] bg-[#22D3EE]/5">
            <Eye size={9} /> U.C.C. 1-308 · All Rights Reserved
          </span>
          {data && (
            <span className="inline-flex items-center gap-1 px-2.5 h-7 rounded-full border border-zinc-700 text-zinc-400 bg-black">
              {data.count} artifact{data.count === 1 ? "" : "s"} · live
            </span>
          )}
        </div>
      </section>

      {loading && (
        <section className="mx-auto max-w-6xl px-4 sm:px-8 py-10 text-center">
          <Loader2 size={28} className="animate-spin text-[#F5C518] mx-auto" />
        </section>
      )}

      {err && (
        <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-6">
          <div className="rounded-lg border border-red-500/40 bg-red-500/10 text-red-300 px-4 py-2 text-[12px] inline-flex items-start gap-2" data-testid="sip-error">
            <AlertTriangle size={13} className="mt-0.5 shrink-0" /> {err}
          </div>
        </section>
      )}

      {/* REGISTRY GRID */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-16" data-testid="sip-registry">
        <div className="space-y-4">
          {(data?.items || []).map((it) => {
            const Icon = KIND_ICON[it.language] || FileText;
            const accent = KIND_ACCENT[it.language] || "#F5C518";
            const isOpen = open === it.slug;
            return (
              <div
                key={it.slug}
                className="rounded-xl border bg-gradient-to-br from-zinc-950 to-black overflow-hidden"
                style={{ borderColor: `${accent}55` }}
                data-testid={`sip-artifact-${it.slug}`}
              >
                <div className="h-0.5" style={{ background: accent }} />
                <button
                  onClick={() => toggle(it.slug)}
                  className="w-full grid grid-cols-[44px_1fr_auto] gap-4 p-5 text-left hover:bg-white/5 transition"
                  data-testid={`sip-toggle-${it.slug}`}
                >
                  <div
                    className="w-11 h-11 rounded-lg flex items-center justify-center"
                    style={{ background: `${accent}22`, color: accent }}
                  >
                    <Icon size={20} />
                  </div>
                  <div>
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <div className="font-display font-bold text-base sm:text-lg text-white">{it.name}</div>
                      <code className="text-[10px] font-mono text-zinc-500">{it.filename}</code>
                    </div>
                    <div className="text-[12px] text-zinc-400 mt-0.5 leading-relaxed">{it.doctrine}</div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {it.tags.map((t) => (
                        <span
                          key={t}
                          className="text-[9px] font-mono uppercase tracking-widest border px-1.5 py-0.5 rounded"
                          style={{ borderColor: `${accent}55`, color: accent }}
                        >
                          <Tag size={8} className="inline mr-1 -mt-0.5" />{t}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="text-right text-[10px] font-mono uppercase tracking-widest text-zinc-500 self-center">
                    <div>{(it.size_bytes / 1024).toFixed(1)} KB</div>
                    <div className="text-zinc-600 mt-0.5 flex items-center justify-end gap-1">
                      <Hash size={9} /> {it.sha256_prefix.slice(0, 8)}
                    </div>
                    <div className="text-[#F5C518] mt-1">{isOpen ? "▾ HIDE" : "▸ VIEW"}</div>
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-zinc-900">
                    <div className="flex items-center justify-between px-5 py-2 bg-black/60 text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                      <span>language · {it.language}</span>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => copyBody(it.slug)}
                          className="inline-flex items-center gap-1 text-zinc-400 hover:text-white"
                          data-testid={`sip-copy-${it.slug}`}
                        >
                          {copied === it.slug ? <Check size={11} /> : <Copy size={11} />}
                          {copied === it.slug ? "copied" : "copy"}
                        </button>
                        <a
                          href={`${BACKEND_URL}${it.raw_url}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-zinc-400 hover:text-white"
                          data-testid={`sip-open-${it.slug}`}
                        >
                          <ExternalLink size={11} /> raw
                        </a>
                      </div>
                    </div>
                    <pre className="m-0 p-5 text-[11px] leading-relaxed text-zinc-300 overflow-x-auto max-h-[420px] overflow-y-auto bg-[#070707] font-mono whitespace-pre">
{bodies[it.slug] == null ? "Loading…" : bodies[it.slug]}
                    </pre>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-10 text-center text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-600">
          ⛨ Every artifact above is owner-operated · republished here under sovereign right of reclamation · U.C.C. 1-308
        </div>
      </section>
    </div>
  );
}
