import React, { useEffect, useState } from "react";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X, Copy, Check, ExternalLink, Zap } from "lucide-react";
import { toast } from "sonner";
import SovereignCheckout from "@/components/checkout/SovereignCheckout";

/**
 * UsdcBaseCheckoutModal
 * Modal flow: user copies the treasury address, sends USDC on Base L2, pastes tx hash.
 * Server verifies via /api/base/verify-tx → unlocks the product + records an Anorak event.
 */
export default function UsdcBaseCheckoutModal({ product, onClose, onVerified }) {
  const [info, setInfo] = useState(null);
  const [tx, setTx] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    api.get("/base/chain/info").then((r) => setInfo(r.data)).catch(() => {});
  }, []);

  const copyAddr = async () => {
    if (!info?.treasury_evm) return;
    try {
      await navigator.clipboard.writeText(info.treasury_evm);
      setCopied(true);
      toast.success("Treasury address copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copy failed — tap to select manually");
    }
  };

  const verify = async () => {
    if (!tx.trim()) return;
    setBusy(true);
    try {
      const { data } = await api.post("/base/verify-tx", { tx_hash: tx.trim() });
      setResult(data);
      toast.success(`Verified ${data.amount} USDC on Base L2`);
      // Log Anorak event
      try {
        await api.post("/anorak/event", {
          type: "shopify_purchase",
          reference: product.handle || product.id,
        });
      } catch {}
      window.dispatchEvent(new Event("anorak:refresh"));
      onVerified?.(data);
    } catch (e) {
      toast.error(formatApiError(e?.response?.data?.detail));
    } finally {
      setBusy(false);
    }
  };

  const shortAddr = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "—");

  return (
    <div
      className="fixed inset-0 z-[210] grid place-items-center bg-black/85 backdrop-blur-sm p-4"
      onClick={onClose}
      data-testid="usdc-base-modal"
    >
      <div
        className="relative w-full max-w-lg rounded-xl border border-[#0052FF]/40 bg-gradient-to-b from-[#001533] to-[#050505] p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-md grid place-items-center text-white/60 hover:text-white hover:bg-white/10"
          data-testid="usdc-base-close"
        >
          <X size={16} />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-md grid place-items-center bg-[#0052FF]/15 border border-[#0052FF]/40">
            <Zap size={22} color="#0052FF" />
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.3em] text-[#0052FF] font-bold">
              Base L2 · USDC Rail
            </div>
            <div className="font-display font-black text-xl tracking-tighter">Pay with USDC on Base</div>
          </div>
        </div>

        {/* Product summary */}
        <div className="mt-5 rounded-md border border-white/10 bg-black/40 p-4 flex items-center gap-3">
          {product?.image && (
            <img src={product.image} alt={product.title} className="w-14 h-14 rounded object-cover border border-white/10" />
          )}
          <div className="min-w-0 flex-1">
            <div className="font-display font-bold text-base truncate">{product?.title || "Artifact"}</div>
            <div className="flex items-center gap-3 mt-1 text-xs text-[#B3B3B3] font-mono">
              <span>{product?.price || "$—"}</span>
              <span className="text-[#22C55E]">USDC · Base L2</span>
              <span className="text-[#9CC2D8]">gas &lt;$0.01</span>
            </div>
          </div>
        </div>

        {result ? (
          <div className="mt-5 rounded-md border border-[#22C55E]/40 bg-[#22C55E]/10 p-5" data-testid="usdc-base-result">
            <div className="flex items-center gap-2 text-[#22C55E] text-[10px] uppercase tracking-[0.3em] font-bold">
              <Check size={14} /> Artifact Unlocked
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 text-xs font-mono">
              <div>
                <div className="text-white/50 text-[10px] uppercase">Amount</div>
                <div className="text-white mt-0.5">{result.amount} USDC</div>
              </div>
              <div>
                <div className="text-white/50 text-[10px] uppercase">Block</div>
                <div className="text-white mt-0.5">#{result.block_number}</div>
              </div>
              <div className="col-span-2">
                <div className="text-white/50 text-[10px] uppercase">From</div>
                <div className="text-white mt-0.5">{shortAddr(result.from)}</div>
              </div>
            </div>
            <a
              href={`https://basescan.org/tx/${result.tx_hash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 text-[#0052FF] text-xs font-mono hover:underline"
            >
              View on BaseScan <ExternalLink size={10} />
            </a>
          </div>
        ) : info?.treasury_evm ? (
          <>
            {/* Sovereign Rail · 1-click injected wallet */}
            <div className="mt-5 rounded-md border border-[#0052FF]/40 bg-gradient-to-br from-[#0052FF]/10 to-transparent p-4">
              <div className="text-[10px] uppercase tracking-[0.3em] text-[#4D8BFF] font-bold mb-3 flex items-center justify-between">
                <span>Sovereign Rail · 1-Click Wallet</span>
                <span className="text-[9px] text-white/40 font-mono normal-case tracking-normal">gas &lt;$0.01</span>
              </div>
              <SovereignCheckout
                product={product}
                treasury={info.treasury_evm}
                onSuccess={(hash) => {
                  // Surface the successful tx inside the parent result state so
                  // BaseScan link appears in the main modal as well.
                  setResult({
                    verified: true,
                    chain: "Base Mainnet",
                    token: "USDC",
                    tx_hash: hash,
                    amount: (product?.price || "").replace(/[^\d.]/g, "") || "—",
                    block_number: "—",
                    from: "",
                    to: info.treasury_evm,
                  });
                }}
              />
              <div className="mt-3 text-center text-[9px] uppercase tracking-[0.3em] text-white/30 font-mono">
                or paste a tx hash manually ↓
              </div>
            </div>

            {/* Step 1 — send USDC */}
            <div className="mt-5 rounded-md border border-white/10 bg-black/40 p-4">
              <div className="text-[10px] uppercase tracking-[0.3em] text-[#9CC2D8] font-bold mb-2">
                Step 1 · Send USDC to the Treasury
              </div>
              <div className="flex items-center gap-2">
                <code
                  className="flex-1 min-w-0 font-mono text-[11px] text-white/90 bg-black/60 rounded px-3 py-2.5 truncate"
                  data-testid="usdc-treasury-addr"
                >
                  {info.treasury_evm}
                </code>
                <Button
                  onClick={copyAddr}
                  className="bg-[#0052FF] hover:bg-[#0052FF]/90 text-white rounded-md h-10 px-3"
                  data-testid="usdc-copy-addr"
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                </Button>
              </div>
              <div className="mt-2 text-[10px] text-white/40 font-mono">
                Chain · Base Mainnet (8453) · Token · {info.token_symbol} ({shortAddr(info.contract)})
              </div>
            </div>
            {/* Step 2 — verify tx */}
            <div className="mt-4 rounded-md border border-white/10 bg-black/40 p-4">
              <div className="text-[10px] uppercase tracking-[0.3em] text-[#9CC2D8] font-bold mb-2">
                Step 2 · Paste your tx hash to unlock
              </div>
              <div className="flex gap-2">
                <Input
                  value={tx}
                  onChange={(e) => setTx(e.target.value)}
                  placeholder="0x…"
                  className="bg-black/60 border-white/15 text-white font-mono text-xs"
                  onKeyDown={(e) => e.key === "Enter" && verify()}
                  data-testid="usdc-tx-input"
                />
                <Button
                  onClick={verify}
                  disabled={busy || !tx.trim()}
                  className="bg-[#22C55E] hover:bg-[#22C55E]/90 text-black rounded-md h-10 px-5 font-mono uppercase tracking-widest text-[11px]"
                  data-testid="usdc-verify-btn"
                >
                  {busy ? "Verifying…" : "Verify"}
                </Button>
              </div>
              <div className="mt-2 text-[10px] text-white/40 font-mono">
                Server checks BaseScan for a Transfer(→ treasury) log. One-shot only — tx hash is bound to you.
              </div>
            </div>
          </>
        ) : (
          <div className="mt-6 text-center text-[#B3B3B3] font-mono text-xs" data-testid="usdc-treasury-missing">
            Treasury address not configured yet. Ask Sovereign to set SZN_TREASURY_EVM.
          </div>
        )}
      </div>
    </div>
  );
}
