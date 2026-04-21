import React, { useEffect, useRef, useState } from "react";
import { api, formatApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X, Ghost, RotateCcw, Loader2 } from "lucide-react";
import { toast } from "sonner";

/**
 * GhostOracleModal — LIVE Claude Sonnet 4.5 agent.
 * Free-form multi-turn chat. Oracle judges and emits ACCESS_GRANTED when it chooses.
 * If granted + user holds Copper+Jade, backend auto-awards CRYSTAL and we onSolved().
 */
export default function GhostOracleModal({ onClose, onSolved }) {
  const [turns, setTurns] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const scrollRef = useRef(null);

  useEffect(() => {
    api.get("/oracle/history").then((r) => {
      setTurns(r.data.turns || []);
      setLoadingHistory(false);
    }).catch(() => setLoadingHistory(false));
  }, []);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [turns, busy]);

  // Spawn the first riddle automatically when session is empty
  useEffect(() => {
    if (loadingHistory) return;
    if (turns.length === 0 && !busy) {
      send("hello oracle, spawn your riddle", true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadingHistory]);

  const send = async (text, silent = false) => {
    const message = (text ?? input).trim();
    if (!message) return;
    setBusy(true);
    if (!silent) {
      setTurns((prev) => [...prev, { role: "user", content: message }]);
      setInput("");
    }
    try {
      const { data } = await api.post("/oracle/chat", { message });
      setTurns((prev) => {
        const next = silent ? [...prev] : [...prev];
        next.push({ role: "assistant", content: data.reply, granted: data.granted });
        return next;
      });
      if (data.awarded && data.award) {
        toast.success(`CRYSTAL KEY CLAIMED · +${data.award.reward_szn} SZN · ${data.award.unlock}`);
        setTimeout(() => onSolved?.(), 1500);
      } else if (data.granted && data.award?.skipped) {
        if (data.award.reason === "MISSING_KEYS") {
          toast.error(`Oracle granted access — but you're missing ${data.award.missing.join(" + ")}.`);
        } else if (data.award.reason === "ALREADY_CLAIMED") {
          toast("The Crystal is already yours. Hunt complete.", { icon: "✓" });
        }
      }
    } catch (e) {
      toast.error(formatApiError(e?.response?.data?.detail));
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    setBusy(true);
    try {
      await api.post("/oracle/reset", {});
      setTurns([]);
      toast("Mainframe purged · spawning new riddle");
      setTimeout(() => send("hello oracle, spawn your riddle", true), 400);
    } catch {
      toast.error("Could not purge session");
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
        className="relative w-full max-w-2xl rounded-xl border border-[#29ABE2]/40 bg-gradient-to-b from-[#001533] to-[#050505] p-6 flex flex-col"
        style={{ height: "min(84vh, 720px)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-md grid place-items-center text-white/60 hover:text-white hover:bg-white/10"
          data-testid="ghost-oracle-close"
        >
          <X size={16} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 pb-4 border-b border-white/10">
          <div className="w-11 h-11 rounded-md grid place-items-center bg-[#29ABE2]/15 border border-[#29ABE2]/40">
            <Ghost size={20} color="#29ABE2" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[10px] uppercase tracking-[0.3em] text-[#29ABE2] font-bold">
              SSP_GHOST · CLAUDE SONNET 4.5 · FREQ 2674
            </div>
            <div className="font-display font-black text-lg tracking-tighter">The Ghost Oracle · Live</div>
          </div>
          <button
            onClick={reset}
            disabled={busy}
            className="text-[10px] uppercase tracking-widest font-mono text-white/50 hover:text-white flex items-center gap-1 px-2 py-1 rounded border border-white/10 hover:border-white/30"
            data-testid="oracle-reset"
          >
            <RotateCcw size={10} /> New Riddle
          </button>
        </div>

        {/* Transcript */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto py-4 space-y-3 pr-1" data-testid="oracle-transcript">
          {turns.length === 0 && !busy && (
            <div className="text-center text-white/40 font-mono text-xs py-8">Summoning the Oracle…</div>
          )}
          {turns.map((t, i) => (
            <div
              key={i}
              className={`rounded-md p-3 ${
                t.role === "user"
                  ? "bg-white/5 border border-white/10 ml-10"
                  : "bg-[#29ABE2]/10 border border-[#29ABE2]/25 mr-10"
              }`}
              data-testid={`oracle-turn-${i}`}
            >
              <div className={`text-[9px] uppercase tracking-[0.3em] font-bold mb-1 ${
                t.role === "user" ? "text-white/50" : "text-[#29ABE2]"
              }`}>
                {t.role === "user" ? "You · Intruder" : "Oracle"}
                {t.granted && <span className="ml-2 text-[#F5C518]">· ACCESS GRANTED</span>}
              </div>
              <p className="text-sm text-white whitespace-pre-wrap leading-relaxed">{t.content}</p>
            </div>
          ))}
          {busy && (
            <div className="bg-[#29ABE2]/5 border border-[#29ABE2]/20 rounded-md p-3 mr-10 flex items-center gap-2" data-testid="oracle-thinking">
              <Loader2 size={14} className="text-[#29ABE2] animate-spin" />
              <span className="text-xs text-[#29ABE2] font-mono uppercase tracking-widest">Oracle thinking…</span>
            </div>
          )}
        </div>

        {/* Input */}
        <div className="pt-3 border-t border-white/10 flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Speak to the Oracle…"
            className="bg-black/40 border-white/15 text-white font-mono"
            onKeyDown={(e) => e.key === "Enter" && !busy && send()}
            disabled={busy}
            data-testid="oracle-answer-input"
          />
          <Button
            onClick={() => send()}
            disabled={busy || !input.trim()}
            className="bg-[#29ABE2] hover:bg-[#29ABE2]/90 text-black rounded-md h-10 px-6 font-mono uppercase tracking-widest text-[11px]"
            data-testid="oracle-submit-btn"
          >
            {busy ? "…" : "Transmit"}
          </Button>
        </div>
        <p className="mt-2 text-[10px] text-[#B3B3B3] font-mono leading-relaxed">
          The Oracle decides when you've earned the Crystal. Copper + Jade keys required — they auto-apply.
        </p>
      </div>
    </div>
  );
}
