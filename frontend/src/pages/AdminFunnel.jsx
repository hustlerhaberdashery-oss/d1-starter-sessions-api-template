import React, { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tv, Lock, Unlock, Trash2, Plus } from "lucide-react";

/**
 * /admin/funnel · The Trojan Horse Console.
 * Shows live tier policy + Roku 858946 device-link manager + a sandbox
 * "preview blackout at any T+X" tester for the Suzerain to validate the
 * 45:00 cutoff before going live.
 */
export default function AdminFunnel() {
  const [tier, setTier] = useState(null);
  const [card, setCard] = useState(null);
  const [links, setLinks] = useState([]);
  const [form, setForm] = useState({ device_id: "", email: "", note: "" });

  const refresh = async () => {
    try {
      const [t, c, l] = await Promise.all([
        api.get("/player/tier"),
        api.get("/funnel/blackout-card"),
        api.get("/auth/roku-link/me"),
      ]);
      setTier(t.data);
      setCard(c.data);
      setLinks(l.data.links || []);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Tier load failed");
    }
  };
  useEffect(() => {
    refresh();
  }, []);

  const link = async () => {
    if (!form.device_id || !form.email) return toast.error("Device ID + email required");
    try {
      await api.post("/auth/roku-link", form);
      toast.success("Roku linked · premium tier active for that vassal");
      setForm({ device_id: "", email: "", note: "" });
      refresh();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Link failed");
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <Navbar />
      <section className="mx-auto max-w-5xl px-6 py-16" data-testid="admin-funnel">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-red-500/40 bg-red-500/10 mb-5">
          <Lock size={12} className="text-red-400" />
          <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-red-400">
            Trojan Horse · FLIXX-001
          </span>
        </div>
        <h1 className="font-display font-black text-4xl tracking-tighter text-white">Bait → Premium Funnel.</h1>
        <p className="mt-3 text-zinc-400 max-w-2xl text-sm">
          Web2 simulcast cuts at <span className="text-[#F5C518] font-mono">{(card?.cutoff_seconds || 2700) / 60}:00</span>.
          Roku 858946 + suzerain.online stay 4K uncut. Premium gate fires for any of:
          SZNX hold · Free Trial session · Roku device link · Admin.
        </p>

        {/* Current tier card */}
        <div
          className={`mt-8 rounded-xl border p-5 ${
            tier?.tier === "premium"
              ? "border-emerald-500/40 bg-emerald-500/5"
              : "border-amber-500/40 bg-amber-500/5"
          }`}
          data-testid="admin-funnel-tier-card"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500 mb-1">
                Your current tier
              </div>
              <div className="font-display font-black text-3xl">
                {tier?.tier === "premium" ? (
                  <span className="text-emerald-400">PREMIUM</span>
                ) : (
                  <span className="text-amber-400">BAIT</span>
                )}
              </div>
              <div className="mt-3 space-y-1">
                {(tier?.reasons || []).length === 0 ? (
                  <span className="text-xs font-mono text-zinc-500">— no premium gates fired —</span>
                ) : (
                  (tier?.reasons || []).map((r, i) => (
                    <div key={i} className="text-[11px] font-mono text-emerald-300">· {r}</div>
                  ))
                )}
              </div>
            </div>
            {tier?.tier === "premium" ? (
              <Unlock size={48} className="text-emerald-400" />
            ) : (
              <Lock size={48} className="text-amber-400" />
            )}
          </div>
        </div>

        {/* Cutoff config */}
        <div className="mt-6 grid sm:grid-cols-3 gap-3">
          <ConfigCard label="Bait Cutoff" value={`${(card?.cutoff_seconds || 0) / 60}:00`} hint="Web2 simulcast hard fade" />
          <ConfigCard
            label="Premium Runtime"
            value={fmtRuntime(tier?.premium_runtime_seconds)}
            hint="4K uncut on Roku + suzerain.online"
          />
          <ConfigCard label="Blackout Hold" value={`${card?.blackout_hold_seconds || 5}s`} hint="Channel terminate hold" />
        </div>

        {/* Roku device-link manager */}
        <div className="mt-8 rounded-xl border border-white/10 bg-zinc-900/30 p-5">
          <div className="font-display font-bold text-lg flex items-center gap-2 mb-3">
            <Tv size={16} /> Roku 858946 · Device Link
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <input
              placeholder="Device ID (Roku ESN/serial)"
              value={form.device_id}
              onChange={(e) => setForm({ ...form, device_id: e.target.value })}
              className="bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm font-mono focus:border-[#F5C518] focus:outline-none"
              data-testid="roku-link-device-input"
            />
            <input
              placeholder="Vassal email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm focus:border-[#F5C518] focus:outline-none"
              data-testid="roku-link-email-input"
            />
            <Button
              onClick={link}
              className="bg-[#F5C518] hover:bg-[#E0AF00] text-black font-mono uppercase tracking-widest text-[10px] font-bold"
              data-testid="roku-link-btn"
            >
              <Plus size={12} className="mr-1.5" /> Link
            </Button>
          </div>
          {links.length > 0 && (
            <div className="mt-4 space-y-1.5">
              <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-1">
                Your active links
              </div>
              {links.map((l) => (
                <div key={l.device_id} className="flex items-center justify-between p-2 rounded bg-black/30 border border-white/5 text-xs font-mono">
                  <span className="text-emerald-300">· {l.device_id}</span>
                  <span className="text-zinc-500">{l.email}</span>
                </div>
              ))}
            </div>
          )}
          <div className="mt-4 text-[10px] font-mono text-zinc-500">
            External callers attach <code className="bg-black/40 px-1 rounded">X-Roku-Device-Id: &lt;id&gt;</code> on
            <code className="bg-black/40 px-1 rounded ml-1">GET /api/player/tier</code> to resolve premium.
          </div>
        </div>

        {/* Voice cue snippet */}
        {card && (
          <div className="mt-8 rounded-xl border border-purple-500/30 bg-purple-500/5 p-5">
            <div className="font-display font-bold text-base text-purple-300 mb-2">CEREBRO Blackout Voice Cue</div>
            <pre className="text-xs font-mono text-zinc-300 whitespace-pre-wrap leading-relaxed">{card.voice_cue}</pre>
            <div className="text-[10px] font-mono text-zinc-500 mt-3">
              Mint this in <a href="/admin/dispatch" className="text-purple-300 hover:underline">/admin/dispatch</a> to
              get the MP3 ready for the 45:00 audio overlay.
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

function ConfigCard({ label, value, hint }) {
  return (
    <div className="rounded-xl border border-white/10 bg-zinc-900/30 p-4">
      <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">{label}</div>
      <div className="font-display font-black text-3xl text-white mt-1">{value}</div>
      <div className="text-[10px] font-mono text-zinc-500 mt-1">{hint}</div>
    </div>
  );
}

function fmtRuntime(seconds) {
  if (!seconds) return "—";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${String(m).padStart(2, "0")}m` : `${m}m`;
}
