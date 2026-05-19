import React, { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { QrCode, Download, Copy, Zap } from "lucide-react";

/**
 * /admin/qr · The Distributed Singularity.
 * Mints per-handle QR overlays for vassals. Each QR encodes
 *   {APP}/api/r/<handle>?next=trial
 * → increments click counter, stamps golden_ref cookie (1% lifetime attribution),
 * → lands the scanner on /trial?ref=<handle> → /register?src=singularity&ref=<handle>.
 *
 * Cast members (Binge TV Awards, Chainflower, Poet Saav) drop their personal
 * QR on their own channels — the Singularity becomes a distributed weapon.
 */
export default function AdminQR() {
  const [handle, setHandle] = useState("");
  const [clean, setClean] = useState("");
  const [stats, setStats] = useState(null);

  const BACKEND = process.env.REACT_APP_BACKEND_URL;
  const qrUrl = clean ? `${BACKEND}/api/qr/singularity.png?handle=${encodeURIComponent(clean)}` : "";
  const refUrl = clean ? `${BACKEND}/api/r/${encodeURIComponent(clean)}?next=trial` : "";

  const mint = () => {
    const c = (handle || "").trim().toLowerCase().slice(0, 40).replace(/[^a-z0-9_-]/g, "");
    if (!c) return toast.error("Handle must be alphanumeric, dash or underscore");
    setClean(c);
  };

  useEffect(() => {
    if (!clean) return;
    let alive = true;
    const pull = () =>
      api
        .get(`/r/${encodeURIComponent(clean)}/stats`)
        .then((r) => alive && setStats(r.data))
        .catch(() => {});
    pull();
    const t = setInterval(pull, 20000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [clean]);

  const copy = (s) => navigator.clipboard.writeText(s).then(() => toast.success("Copied"));

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <Navbar />
      <section className="mx-auto max-w-4xl px-6 py-16" data-testid="admin-qr">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#F5C518]/40 bg-[#F5C518]/10 mb-5">
          <QrCode size={12} className="text-[#F5C518]" />
          <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">
            Per-Handle Singularity · Distributed Weapon
          </span>
        </div>
        <h1 className="font-display font-black text-4xl tracking-tighter text-white">
          Mint a Seeker QR.
        </h1>
        <p className="mt-3 text-zinc-400 max-w-xl text-sm">
          Every cast member, every Seeker, every node drops their own overlay. One scan → Golden
          Link attribution stamped → funneled to the trial gate. The Suzerain's 1% lifetime share
          follows the handle forever.
        </p>

        <div className="mt-8 rounded-xl border border-white/10 bg-zinc-900/30 p-5">
          <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">
            Seeker Handle
          </label>
          <div className="mt-2 flex gap-3">
            <input
              value={handle}
              onChange={(e) => setHandle(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && mint()}
              placeholder="e.g. poetsaav · chainflower · manpjsparta"
              className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm font-mono focus:border-[#F5C518] focus:outline-none"
              data-testid="admin-qr-handle-input"
              maxLength={40}
            />
            <Button
              onClick={mint}
              className="bg-[#F5C518] hover:bg-[#E0AF00] text-black font-mono uppercase tracking-widest text-[10px] font-bold"
              data-testid="admin-qr-mint-btn"
            >
              <Zap size={12} className="mr-1.5" /> Mint
            </Button>
          </div>
        </div>

        {clean && (
          <div className="mt-6 grid lg:grid-cols-[280px_1fr] gap-6" data-testid="admin-qr-preview">
            <div className="rounded-2xl bg-white p-4 shadow-xl h-fit">
              <img src={qrUrl} alt={`QR for ${clean}`} className="w-full h-auto" data-testid="admin-qr-image" />
            </div>
            <div className="space-y-4">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-1">Handle</div>
                <div className="font-display font-black text-2xl text-[#F5C518]">@{clean}</div>
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-1">QR Target</div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-xs font-mono bg-black/40 border border-white/10 rounded px-2 py-1.5 break-all">
                    {refUrl}
                  </code>
                  <button onClick={() => copy(refUrl)} className="text-[10px] font-mono uppercase tracking-widest text-[#F5C518] hover:text-white">
                    <Copy size={12} />
                  </button>
                </div>
              </div>
              {stats && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                    <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Clicks</div>
                    <div className="font-display font-black text-2xl text-emerald-400">{stats.clicks}</div>
                  </div>
                  <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                    <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Signups</div>
                    <div className="font-display font-black text-2xl text-[#F5C518]">{stats.signups}</div>
                  </div>
                </div>
              )}
              <div className="flex gap-3">
                <a
                  href={qrUrl}
                  download={`singularity-${clean}.png`}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-500 hover:bg-emerald-400 text-black font-mono uppercase tracking-widest text-[10px] font-bold"
                  data-testid="admin-qr-download-btn"
                >
                  <Download size={12} /> Download PNG
                </a>
                <button
                  onClick={() => copy(qrUrl)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-white/15 hover:border-white/40 text-white font-mono uppercase tracking-widest text-[10px]"
                >
                  <Copy size={12} /> Copy Image URL
                </button>
              </div>
              <div className="text-[10px] font-mono text-zinc-500 leading-relaxed">
                Drop the PNG as a Restream overlay, print it on merch, or post it straight to X.
                Every scan attributes the 1% Golden Link lifetime share to <span className="text-[#F5C518]">@{clean}</span>.
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
