import React, { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Mail, Copy, AlertTriangle } from "lucide-react";

/**
 * /admin/magic-links · Shopify magic-link fallback console.
 * Admin-only. Shows the last 50 magic links minted by Shopify webhook hits.
 * Ships today so Resend-outages (or absent keys) never lose a customer.
 */
export default function AdminMagicLinks() {
  const [data, setData] = useState(null);
  const refresh = () =>
    api.get("/magic-links/recent").then((r) => setData(r.data)).catch(() => toast.error("Load failed"));
  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 20000);
    return () => clearInterval(t);
  }, []);

  const copy = (s) => {
    navigator.clipboard.writeText(s).then(() => toast.success("Copied"));
  };

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <Navbar />
      <section className="mx-auto max-w-5xl px-6 py-16" data-testid="admin-magic-links">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-[#F5C518]/40 bg-[#F5C518]/10 mb-5">
          <Mail size={12} className="text-[#F5C518]" />
          <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518]">
            Haberdashery · Magic Link Console
          </span>
        </div>
        <h1 className="font-display font-black text-4xl tracking-tighter text-white">
          Every Key, every buyer.
        </h1>

        <div className="mt-6 grid sm:grid-cols-2 gap-3">
          <StatusCard
            label="Resend"
            ok={data?.resend_configured}
            okText="Email auto-sent"
            badText="Awaiting RESEND_API_KEY + SENDER_EMAIL"
          />
          <StatusCard
            label="Shopify HMAC"
            ok={data?.shopify_secret_configured}
            okText="Webhook verified"
            badText="SHOPIFY_WEBHOOK_SECRET missing · trust-mode"
          />
        </div>

        {!data?.resend_configured && (
          <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 flex items-start gap-3">
            <AlertTriangle size={18} className="text-amber-400 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-200/80">
              Resend isn't wired — Shopify orders still mint magic links + SZN credits, but the
              email isn't auto-sent. Copy the link below and drop it in your own follow-up until
              you add <code className="bg-black/40 px-1 rounded">RESEND_API_KEY</code>.
            </div>
          </div>
        )}

        <div className="mt-8 rounded-xl border border-white/10 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-zinc-900/60 text-[10px] font-mono uppercase tracking-widest text-zinc-500">
              <tr>
                <th className="text-left px-4 py-3">Order</th>
                <th className="text-left px-4 py-3">Email</th>
                <th className="text-left px-4 py-3">SZN</th>
                <th className="text-left px-4 py-3">Sent</th>
                <th className="text-left px-4 py-3">Magic URL</th>
              </tr>
            </thead>
            <tbody>
              {(data?.links || []).map((l) => (
                <tr key={l.id} className="border-t border-white/5 hover:bg-zinc-900/30">
                  <td className="px-4 py-3 font-mono text-xs">{l.order_name}</td>
                  <td className="px-4 py-3 text-xs truncate max-w-[180px]">{l.email}</td>
                  <td className="px-4 py-3 text-emerald-400 font-mono text-xs">+{l.szn_bundle}</td>
                  <td className="px-4 py-3 text-xs">
                    {l.sent ? (
                      <span className="text-emerald-400">Emailed</span>
                    ) : (
                      <span className="text-amber-400">Manual</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => copy(l.magic_url)}
                      className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-[#F5C518] hover:text-white"
                      data-testid={`magic-link-copy-${l.id}`}
                    >
                      <Copy size={10} /> Copy
                    </button>
                  </td>
                </tr>
              ))}
              {!(data?.links || []).length && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-zinc-500 text-sm">
                    No magic links yet — waiting on the first Shopify order.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function StatusCard({ label, ok, okText, badText }) {
  return (
    <div
      className={`rounded-xl border p-4 ${
        ok ? "border-emerald-500/30 bg-emerald-500/5" : "border-amber-500/30 bg-amber-500/5"
      }`}
    >
      <div className="flex items-center gap-2">
        <span
          className={`h-2 w-2 rounded-full ${ok ? "bg-emerald-400" : "bg-amber-400 animate-pulse"}`}
        />
        <span className="text-[11px] font-mono uppercase tracking-widest">{label}</span>
      </div>
      <div className="text-xs mt-1 text-zinc-400">{ok ? okText : badText}</div>
    </div>
  );
}
