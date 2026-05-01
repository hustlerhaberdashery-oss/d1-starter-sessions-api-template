import React, { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Radio, Link as LinkIcon, Power } from "lucide-react";

/**
 * /admin/broadcast · Manual simulcast ribbon toggle.
 * Admin-only. Used when the Restream webhook isn't wired — flips the global
 * LIVE NOW ribbon on every public page via POST /api/broadcast/toggle.
 */
export default function AdminBroadcast() {
  const [state, setState] = useState(null);
  const [title, setTitle] = useState("");
  const [streamUrl, setStreamUrl] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = () => api.get("/broadcast/state").then((r) => setState(r.data)).catch(() => {});
  useEffect(() => {
    refresh();
  }, []);

  const toggle = async (status) => {
    setBusy(true);
    try {
      await api.post("/broadcast/toggle", {
        status,
        title: title || undefined,
        stream_url: streamUrl || undefined,
      });
      toast.success(`Broadcast ${status}`);
      refresh();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Toggle failed");
    } finally {
      setBusy(false);
    }
  };

  const isLive = state?.status === "LIVE";

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <Navbar />
      <section className="mx-auto max-w-3xl px-6 py-16" data-testid="admin-broadcast">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-red-500/30 bg-red-500/5 mb-5">
          <Radio size={12} className="text-red-400" />
          <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-red-400">
            Broadcast Hijack · Manual Override
          </span>
        </div>
        <h1 className="font-display font-black text-4xl tracking-tighter text-white">
          Flip the Simulcast.
        </h1>
        <p className="mt-3 text-zinc-400 max-w-xl text-sm">
          When Restream's webhook isn't wired yet, this page fires the LIVE NOW ribbon manually on
          every public page. The ribbon funnels viewers to <code>/trial</code> → suzerain.online.
        </p>

        <div
          className={`mt-8 rounded-xl border p-5 ${
            isLive ? "border-red-500/50 bg-red-500/10" : "border-white/10 bg-zinc-900/30"
          }`}
          data-testid="broadcast-current-state"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500 mb-1">Current</div>
              <div className="font-display font-bold text-2xl flex items-center gap-2">
                <span
                  className={`h-2.5 w-2.5 rounded-full ${isLive ? "bg-red-500 animate-pulse" : "bg-zinc-600"}`}
                />
                {state?.status || "…"}
              </div>
              <div className="text-sm text-zinc-400 mt-2">{state?.title || "—"}</div>
            </div>
            <Power size={36} className={isLive ? "text-red-400" : "text-zinc-600"} />
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-white/10 bg-zinc-900/30 p-5 space-y-3">
          <div>
            <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">
              Title
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. The Binge TV Awards · LIVE"
              className="mt-1 w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm focus:border-red-500 focus:outline-none"
              data-testid="broadcast-title-input"
            />
          </div>
          <div>
            <label className="text-[10px] font-mono uppercase tracking-widest text-zinc-400">
              Stream URL <span className="text-zinc-600">(embeddable iframe)</span>
            </label>
            <input
              value={streamUrl}
              onChange={(e) => setStreamUrl(e.target.value)}
              placeholder="https://player.restream.io/…"
              className="mt-1 w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-sm focus:border-red-500 focus:outline-none"
              data-testid="broadcast-stream-url-input"
            />
          </div>
          <div className="flex gap-3 pt-2">
            <Button
              onClick={() => toggle("LIVE")}
              disabled={busy}
              className="bg-red-600 hover:bg-red-500 text-white font-mono uppercase tracking-widest text-[10px] font-bold"
              data-testid="broadcast-go-live-btn"
            >
              Go Live
            </Button>
            <Button
              onClick={() => toggle("OFFLINE")}
              disabled={busy}
              variant="outline"
              className="border-white/20 font-mono uppercase tracking-widest text-[10px]"
              data-testid="broadcast-go-offline-btn"
            >
              Take Offline
            </Button>
          </div>
        </div>

        <div className="mt-6 rounded-xl border border-white/5 bg-black/40 p-4 flex items-start gap-3">
          <LinkIcon size={16} className="text-[#F5C518] shrink-0 mt-1" />
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-[#F5C518]">
              Restream Webhook
            </div>
            <div className="text-xs text-zinc-400 mt-1 font-mono break-all">
              POST {process.env.REACT_APP_BACKEND_URL}/api/broadcast/restream-hook
            </div>
            <div className="text-[10px] font-mono text-zinc-500 mt-1">
              Headers: <code>X-Restream-Secret: &lt;RESTREAM_WEBHOOK_SECRET&gt;</code>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
