import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Coins, ExternalLink, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

/**
 * CronosVerifyWidget — lets a citizen paste an SZN-transfer tx hash and verify it
 * against the Cronos chain read-only.  Unlocks membership tier on the mock ledger.
 */
export default function CronosVerifyWidget() {
  const [info, setInfo] = useState(null);
  const [tx, setTx] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => { api.get("/sznx/chain/info").then(r => setInfo(r.data)).catch(()=>{}); }, []);
  if (!info) return null;

  const verify = async () => {
    setBusy(true); setResult(null);
    try {
      const { data } = await api.post("/sznx/verify-tx", { tx_hash: tx.trim() });
      setResult(data);
      toast.success(`Verified +${data.amount_szn} SZN on Cronos`);
    } catch (e) {
      const msg = e?.response?.data?.detail || "Verification failed";
      toast.error(String(msg));
    } finally { setBusy(false); }
  };

  const shortAddr = (a) => a ? `${a.slice(0,6)}…${a.slice(-4)}` : "—";
  const explorerTok = info.explorer_token || `https://etherscan.io/token/${info.szn_contract}`;
  const explorerTxBase = info.explorer_tx || "https://etherscan.io/tx/";

  return (
    <div className="rounded-xl border border-[#29ABE2]/30 bg-gradient-to-br from-[#001018] via-[#0A0A0A] to-black p-5" data-testid="cronos-verify-widget">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-md bg-[#29ABE2]/15 border border-[#29ABE2]/40 grid place-items-center">
            <Coins size={18} className="text-[#29ABE2]"/>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.3em] text-[#29ABE2] font-bold">SZN · Cronos L1 Verify</div>
            <div className="font-display font-bold text-base mt-0.5">Paste tx hash → unlock access</div>
          </div>
        </div>
        {info.verification_ready ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22C55E]/40 bg-[#22C55E]/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-[#22C55E]">● READY</span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C518]/40 bg-[#F5C518]/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-[#F5C518]">AWAITING TREASURY</span>
        )}
      </div>

      <div className="mt-4 text-[11px] font-mono text-[#B3B3B3] space-y-1">
        <div>Token: <span className="text-white">{info.token_name || 'SZN'} ({info.token_symbol || 'SZN'})</span></div>
        <div>Chain: <span className="text-white">{info.chain} · id {info.chain_id}</span></div>
        <div>Contract: <a href={explorerTok} target="_blank" rel="noreferrer" className="text-[#29ABE2] hover:underline">{shortAddr(info.szn_contract)} <ExternalLink size={10} className="inline"/></a></div>
        <div>Treasury: <span className="text-white">{info.treasury_evm ? shortAddr(info.treasury_evm) : "—"}</span></div>
      </div>

      <div className="mt-4 flex gap-2">
        <Input value={tx} onChange={(e)=>setTx(e.target.value)} placeholder="0x… (66 chars)"
          className="flex-1 bg-black/60 border-[#29ABE2]/20 rounded-md h-10 text-xs font-mono"
          data-testid="cronos-tx-input"/>
        <Button onClick={verify} disabled={busy || !info.verification_ready || tx.length !== 66}
          className="bg-[#29ABE2] hover:bg-[#1E8EC1] text-white rounded-md h-10 px-4 text-xs font-bold disabled:opacity-40"
          data-testid="cronos-verify-btn">
          {busy ? "Verifying…" : "Verify"}
        </Button>
      </div>

      {result && (
        <div className="mt-4 rounded-md border border-[#22C55E]/30 bg-[#22C55E]/5 p-3 text-[11px] font-mono text-white space-y-1" data-testid="cronos-result">
          <div className="flex items-center gap-2 text-[#22C55E] font-bold"><CheckCircle2 size={14}/> VERIFIED</div>
          <div>+ <span className="text-[#F5C518]">{result.amount_szn}</span> SZN</div>
          <div>From: <span className="text-[#B3B3B3]">{shortAddr(result.from)}</span></div>
          <div>Block: <span className="text-[#B3B3B3]">#{result.block_number}</span></div>
        </div>
      )}
    </div>
  );
}
