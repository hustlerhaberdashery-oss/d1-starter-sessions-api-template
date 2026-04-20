import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Coins, ExternalLink, CheckCircle2, Zap } from "lucide-react";
import { toast } from "sonner";

/**
 * ChainVerifyWidget — supports Ethereum (SZN) and Base L2 (USDC) verification.
 * Paste a tx hash → server calls the right RPC → parses Transfer log → credits user.
 */
export default function ChainVerifyWidget() {
  const [chain, setChain] = useState("ETH"); // ETH | BASE
  const [ethInfo, setEthInfo] = useState(null);
  const [baseInfo, setBaseInfo] = useState(null);
  const [tx, setTx] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    api.get("/sznx/chain/info").then(r => setEthInfo(r.data)).catch(()=>{});
    api.get("/base/chain/info").then(r => setBaseInfo(r.data)).catch(()=>{});
  }, []);

  const info = chain === "ETH" ? ethInfo : baseInfo;
  const endpoint = chain === "ETH" ? "/sznx/verify-tx" : "/base/verify-tx";

  const verify = async () => {
    setBusy(true); setResult(null);
    try {
      const { data } = await api.post(endpoint, { tx_hash: tx.trim() });
      setResult(data);
      toast.success(`Verified ${data.amount} ${data.token} on ${data.chain}`);
    } catch (e) {
      toast.error(String(e?.response?.data?.detail || "Verification failed"));
    } finally { setBusy(false); }
  };

  if (!info) return null;
  const shortAddr = (a) => a ? `${a.slice(0,6)}…${a.slice(-4)}` : "—";
  const contract = info.szn_contract || info.contract;
  const ACCENT = chain === "ETH" ? "#29ABE2" : "#0052FF"; // ETH blue vs Base blue

  return (
    <div className="rounded-xl border p-5 relative overflow-hidden" style={{ borderColor: `${ACCENT}55`, background: chain === "ETH" ? "linear-gradient(135deg,#001018 0%,#0A0A0A 60%,#000 100%)" : "linear-gradient(135deg,#001533 0%,#0A0A0A 60%,#000 100%)" }} data-testid="chain-verify-widget">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-md grid place-items-center" style={{ background: `${ACCENT}22`, border: `1px solid ${ACCENT}55` }}>
            {chain === "ETH" ? <Coins size={18} color={ACCENT}/> : <Zap size={18} color={ACCENT}/>}
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.3em] font-bold" style={{ color: ACCENT }}>
              {chain === "ETH" ? "Ethereum · SZN Verify" : "Base L2 · USDC Verify (Lower Fees)"}
            </div>
            <div className="font-display font-bold text-base mt-0.5">Paste tx hash → unlock access</div>
          </div>
        </div>
        <div className="flex rounded-md border border-white/15 overflow-hidden text-[11px] font-bold uppercase tracking-widest" data-testid="chain-toggle">
          <button onClick={()=>{setChain("ETH"); setResult(null);}} className={`px-3 py-1.5 ${chain==="ETH" ? "bg-[#29ABE2] text-black" : "text-[#B3B3B3] hover:text-white"}`}>ETH · SZN</button>
          <button onClick={()=>{setChain("BASE"); setResult(null);}} className={`px-3 py-1.5 ${chain==="BASE" ? "bg-[#0052FF] text-white" : "text-[#B3B3B3] hover:text-white"}`}>Base · USDC</button>
        </div>
      </div>

      <div className="mt-4 text-[11px] font-mono text-[#B3B3B3] space-y-1">
        <div>Token: <span className="text-white">{info.token_name} ({info.token_symbol})</span></div>
        <div>Chain: <span className="text-white">{info.chain} · id {info.chain_id}</span></div>
        <div>Contract: <a href={info.explorer_token} target="_blank" rel="noreferrer" className="hover:underline" style={{color: ACCENT}}>{shortAddr(contract)} <ExternalLink size={10} className="inline"/></a></div>
        <div>Treasury: <span className="text-white">{info.treasury_evm ? shortAddr(info.treasury_evm) : "—"}</span></div>
        {chain === "BASE" && <div className="text-[#22C55E]">Why Base: {info.reason}</div>}
      </div>

      <div className="mt-4 flex gap-2">
        <Input value={tx} onChange={(e)=>setTx(e.target.value)} placeholder="0x… (66 chars)"
          className="flex-1 bg-black/60 border-white/10 rounded-md h-10 text-xs font-mono"
          data-testid="chain-tx-input"/>
        <Button onClick={verify} disabled={busy || !info.verification_ready || tx.length !== 66}
          className="rounded-md h-10 px-4 text-xs font-bold disabled:opacity-40 text-white"
          style={{ background: ACCENT }}
          data-testid="chain-verify-btn">
          {busy ? "Verifying…" : "Verify"}
        </Button>
      </div>

      {result && (
        <div className="mt-4 rounded-md border border-[#22C55E]/30 bg-[#22C55E]/5 p-3 text-[11px] font-mono text-white space-y-1" data-testid="chain-result">
          <div className="flex items-center gap-2 text-[#22C55E] font-bold"><CheckCircle2 size={14}/> VERIFIED on {result.chain}</div>
          <div>+ <span className="text-[#F5C518]">{result.amount}</span> {result.token}</div>
          <div>From: <span className="text-[#B3B3B3]">{shortAddr(result.from)}</span></div>
          <div>Block: <span className="text-[#B3B3B3]">#{result.block_number}</span></div>
        </div>
      )}
    </div>
  );
}
