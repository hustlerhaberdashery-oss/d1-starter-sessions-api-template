import React, { useEffect, useState } from "react";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X, Ghost } from "lucide-react";
import { toast } from "sonner";

export default function GhostOracleModal({ onClose, onSolved }) {
  const [oracle, setOracle] = useState(null);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState(false);
  const [countdown, setCountdown] = useState(null);

  const loadOracle = () => api.get("/anorak/oracle").then((r) => setOracle(r.data)).catch(() => {});

  useEffect(() => { loadOracle(); }, []);

  useEffect(() => {
    if (!oracle?.rotates_at) return;
    const tick = () => {
      const left = Math.max(0, Math.floor((new Date(oracle.rotates_at).getTime() - Date.now()) / 1000));
      if (left === 0) {
        setCountdown("ROTATING…");
        loadOracle();
        setAnswer("");
        return;
      }
      const mm = String(Math.floor(left / 60)).padStart(2, "0");
      const ss = String(left % 60).padStart(2, "0");
      setCountdown(`${mm}:${ss}`);
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [oracle?.rotates_at]);

  const submit = async () => {
    if (!answer.trim()) return;
    setBusy(true);
    try {
      const { data } = await api.post("/anorak/claim", {
        bounty_id: "DIVERGENT",
        solution: answer.trim(),
      });
      toast.success(`CRYSTAL KEY CLAIMED · +${data.reward_szn} SZN · ${data.unlock}`);
      onSolved?.();
    } catch (e) {
      toast.error(formatApiError(e?.response?.data?.detail));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[200] grid place-items-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
      data-testid="ghost-oracle-modal"
    >
      <div
        className="relative w-full max-w-lg rounded-xl border border-[#29ABE2]/40 bg-gradient-to-b from-[#001533] to-[#050505] p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-md grid place-items-center text-white/60 hover:text-white hover:bg-white/10"
          data-testid="ghost-oracle-close"
        >
          <X size={16} />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-md grid place-items-center bg-[#29ABE2]/15 border border-[#29ABE2]/40">
            <Ghost size={22} color="#29ABE2" />
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-[0.3em] text-[#29ABE2] font-bold">
              SSP_GHOST · FREQ 2674
            </div>
            <div className="font-display font-black text-xl tracking-tighter">The Ghost Oracle</div>
          </div>
        </div>

        {oracle ? (
          <>
            <div className="mt-6 rounded-md border border-white/10 bg-black/40 p-5">
              <div className="text-[10px] uppercase tracking-widest text-[#B3B3B3] font-mono mb-2">
                Channel · {oracle.channel}
              </div>
              <p className="font-display text-lg leading-relaxed text-white" data-testid="oracle-riddle">
                "{oracle.riddle}"
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest">
              <span className="text-[#B3B3B3]">Rotates in</span>
              <span className="text-[#F5C518]" data-testid="oracle-countdown">{countdown || "—"}</span>
            </div>

            <div className="mt-5 flex gap-2">
              <Input
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Submit the answer…"
                className="bg-black/40 border-white/15 text-white font-mono"
                onKeyDown={(e) => e.key === "Enter" && submit()}
                data-testid="oracle-answer-input"
              />
              <Button
                onClick={submit}
                disabled={busy || !answer.trim()}
                className="bg-[#29ABE2] hover:bg-[#29ABE2]/90 text-black rounded-md h-10 px-6 font-mono uppercase tracking-widest text-[11px]"
                data-testid="oracle-submit-btn"
              >
                {busy ? "…" : "Submit"}
              </Button>
            </div>
            <p className="mt-4 text-[10px] text-[#B3B3B3] font-mono leading-relaxed">
              The Oracle rotates every UTC hour. Collect Copper + Jade keys first — the Crystal seat
              demands both.
            </p>
          </>
        ) : (
          <div className="mt-6 text-center text-[#B3B3B3] font-mono text-xs">Summoning…</div>
        )}
      </div>
    </div>
  );
}
