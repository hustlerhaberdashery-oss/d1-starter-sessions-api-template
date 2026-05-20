import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ShieldAlert, FileText, Download, Eye, EyeOff } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

/**
 * /admin/estate-archive — admin-only.
 *
 * Renders the canonical Transfer of Inheritance instrument inside an iframe
 * for personal/internal reference ONLY. Never linked from public navigation.
 *
 * The PDF is loaded from the artifact URL the Suzerain uploaded. PII inside
 * the document (notary commission #, mailing address, witness name) is NOT
 * extracted, indexed, or transcoded server-side — the file is presented
 * as-is via the same URL the user already controls.
 */
const ESTATE_DOC = {
  title: "Transfer of Inheritance & Reversion of Estate",
  ref: "Filed · 15 Apr 2024 · Certified 17 Jul 2024",
  url: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/c0olfots_TRANSFER%20OF%20INHERITANCE%20AND%20REVERSION%20OF%20ESTATE%202.pdf",
};

export default function AdminEstateArchive() {
  const { user } = useAuth();
  const isAdmin = (user?.role || "").toLowerCase() === "admin";
  const [reveal, setReveal] = useState(false);

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#050505] text-zinc-100 grid place-items-center px-4" data-testid="estate-blocked">
        <div className="rounded-xl border border-red-500/40 bg-red-500/5 p-8 max-w-md text-center">
          <ShieldAlert size={28} className="mx-auto text-red-400 mb-3" />
          <div className="font-display font-black text-xl text-red-300">Sealed archive</div>
          <div className="text-xs text-red-300/70 font-mono mt-2">Admin sign-in required.</div>
          <Link to="/login" className="inline-block mt-5 text-[10px] font-mono uppercase tracking-widest text-[#F5C518] hover:underline">
            Sign in →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <div className="sticky top-0 z-30 backdrop-blur-xl bg-black/80 border-b border-white/10">
        <div className="mx-auto max-w-6xl px-4 sm:px-8 h-14 flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-zinc-400 hover:text-white" data-testid="estate-back">
            <ArrowLeft size={14} /> Hustler Haberdashery
          </Link>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-red-400">
            /admin/estate-archive · Private
          </div>
          <button
            onClick={() => setReveal((r) => !r)}
            className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full text-[10px] font-mono uppercase tracking-widest font-bold border border-zinc-700 hover:border-red-400 text-zinc-300 hover:text-red-300"
            data-testid="estate-toggle-reveal"
          >
            {reveal ? <><EyeOff size={11} /> Hide</> : <><Eye size={11} /> Reveal</>}
          </button>
        </div>
      </div>

      <section className="mx-auto max-w-6xl px-4 sm:px-8 pt-10 pb-6" data-testid="estate-hero">
        <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-red-400 mb-2 flex items-center gap-2">
          <FileText size={12} /> Sealed Instrument · Admin Only
        </div>
        <h1 className="font-display font-black text-4xl sm:text-5xl tracking-tighter text-white">
          {ESTATE_DOC.title}
        </h1>
        <p className="mt-2 text-sm text-zinc-500">{ESTATE_DOC.ref}</p>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-6">
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-4 flex items-start gap-3" data-testid="estate-warning">
          <ShieldAlert size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
          <div className="text-xs font-mono text-red-300/90 leading-relaxed">
            This page is sealed. The instrument contains operational PII (notary commission #,
            witness, mailing address) and doctrinal language not suited for public publication.
            <strong className="text-red-200"> Do not link or share this URL.</strong> The
            preview is collapsed by default — use Reveal to view.
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-8 pb-16" data-testid="estate-viewer">
        {reveal ? (
          <div className="rounded-xl overflow-hidden border border-zinc-800 bg-black">
            <iframe
              src={ESTATE_DOC.url}
              title="Estate instrument"
              className="w-full"
              style={{ height: "85vh" }}
              data-testid="estate-iframe"
            />
            <div className="px-4 py-3 border-t border-zinc-800 flex items-center justify-between gap-3">
              <span className="text-[10px] font-mono text-zinc-500">Source · Suzerain artifact mirror</span>
              <a
                href={ESTATE_DOC.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-[#F5C518] hover:text-white"
                data-testid="estate-download"
              >
                <Download size={11} /> Open original
              </a>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-12 text-center" data-testid="estate-collapsed">
            <FileText size={32} className="mx-auto text-zinc-600 mb-3" />
            <div className="font-mono text-xs uppercase tracking-[0.3em] text-zinc-500">Document collapsed</div>
            <div className="text-[11px] font-mono text-zinc-600 mt-1">Press Reveal in the header bar to load.</div>
          </div>
        )}
      </section>
    </div>
  );
}
