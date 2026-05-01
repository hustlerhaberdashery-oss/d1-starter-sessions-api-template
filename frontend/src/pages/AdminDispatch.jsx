import React, { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Mic, Play, Upload, Zap, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * /admin/dispatch · CEREBRO Sovereign Dispatch composer.
 * Admin-only. Requires ELEVENLABS_API_KEY in backend env. Uploads a 1-min
 * voice sample → clones → generates MP3 from text → plays + logs the dispatch.
 */
export default function AdminDispatch() {
  const [status, setStatus] = useState(null);
  const [text, setText] = useState(
    "This is a Sovereign Dispatch. Operation Singularity is live. Converge at suzerain.online."
  );
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [audio, setAudio] = useState(null);
  const [history, setHistory] = useState([]);

  const refresh = async () => {
    try {
      const s = await api.get("/cerebro/status");
      setStatus(s.data);
      const h = await api.get("/cerebro/dispatches");
      setHistory(h.data.dispatches || []);
    } catch (e) {
      toast.error(e?.response?.data?.detail || "CEREBRO status unreachable");
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const doClone = async () => {
    if (!file) return toast.error("Choose a voice sample first (wav/mp3, 30s-90s)");
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("name", "Sovereign");
      fd.append("description", "CEREBRO · Suzerain voice-clone");
      const r = await api.post("/cerebro/clone", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success(`Voice minted · voice_id=${r.data.voice_id}`);
      refresh();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Clone failed");
    } finally {
      setBusy(false);
    }
  };

  const doDispatch = async () => {
    setBusy(true);
    setAudio(null);
    try {
      const r = await api.post("/cerebro/dispatch", { text });
      setAudio(r.data.audio_url);
      toast.success("Sovereign Dispatch minted");
      refresh();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Dispatch failed");
    } finally {
      setBusy(false);
    }
  };

  const keyConfigured = status?.api_key_configured;

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100">
      <Navbar />
      <section className="mx-auto max-w-4xl px-6 py-16" data-testid="admin-dispatch">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-purple-500/30 bg-purple-500/5 mb-5">
          <Mic size={12} className="text-purple-400" />
          <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-purple-400">
            CEREBRO · Sovereign Dispatch
          </span>
        </div>
        <h1 className="font-display font-black text-4xl tracking-tighter text-white">
          The Voice of the Suzerain.
        </h1>
        <p className="mt-3 text-zinc-400">
          One-time: upload a clean 60-second voice sample to mint the sovereign clone. Then every
          dispatch becomes a high-production audio asset for TikTok, X, and Bluesky.
        </p>

        {/* Key status */}
        <div
          className={`mt-8 rounded-xl border p-4 ${
            keyConfigured ? "border-emerald-500/30 bg-emerald-500/5" : "border-amber-500/30 bg-amber-500/5"
          }`}
          data-testid="cerebro-key-status"
        >
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${keyConfigured ? "bg-emerald-400" : "bg-amber-400 animate-pulse"}`}
            />
            <span className="text-[11px] font-mono uppercase tracking-widest">
              {keyConfigured ? "ElevenLabs Active" : "Awaiting ELEVENLABS_API_KEY"}
            </span>
          </div>
          {!keyConfigured && (
            <div className="text-xs text-amber-300/80 mt-2 font-mono">
              Add <code className="bg-black/40 px-1.5 py-0.5 rounded">ELEVENLABS_API_KEY</code> to{" "}
              <code className="bg-black/40 px-1.5 py-0.5 rounded">/app/backend/.env</code> and restart backend.
            </div>
          )}
          {status?.registered_voice?.voice_id && (
            <div className="text-[11px] font-mono text-zinc-400 mt-2">
              Sovereign voice · <span className="text-emerald-400">{status.registered_voice.voice_id}</span>
            </div>
          )}
        </div>

        {/* Clone panel */}
        <div className="mt-6 rounded-xl border border-white/10 bg-zinc-900/30 p-5">
          <div className="font-display font-bold text-lg mb-3 flex items-center gap-2">
            <Upload size={16} /> One-Time Voice Clone
          </div>
          <input
            type="file"
            accept="audio/*"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="block w-full text-xs text-zinc-300 file:mr-3 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-mono file:uppercase file:tracking-widest file:bg-zinc-800 file:text-zinc-200 hover:file:bg-zinc-700"
            data-testid="cerebro-voice-sample-input"
          />
          <Button
            onClick={doClone}
            disabled={busy || !file || !keyConfigured}
            className="mt-3 bg-purple-500 hover:bg-purple-400 text-black font-mono uppercase tracking-widest text-[10px] font-bold"
            data-testid="cerebro-clone-btn"
          >
            Mint Voice Clone
          </Button>
        </div>

        {/* Dispatch panel */}
        <div className="mt-6 rounded-xl border border-white/10 bg-zinc-900/30 p-5">
          <div className="font-display font-bold text-lg mb-3 flex items-center gap-2">
            <Radio size={16} /> Compose Dispatch
          </div>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            className="w-full bg-black/40 border border-white/10 rounded-lg p-3 text-sm text-zinc-100 focus:border-purple-500 focus:outline-none font-mono"
            data-testid="cerebro-dispatch-text"
            maxLength={1800}
          />
          <div className="flex items-center justify-between mt-3">
            <span className="text-[10px] font-mono text-zinc-500">{text.length}/1800</span>
            <Button
              onClick={doDispatch}
              disabled={busy || text.length < 4 || !keyConfigured}
              className="bg-emerald-500 hover:bg-emerald-400 text-black font-mono uppercase tracking-widest text-[10px] font-bold"
              data-testid="cerebro-dispatch-btn"
            >
              <Zap size={12} className="mr-1.5" /> Mint Dispatch
            </Button>
          </div>
          {audio && (
            <div className="mt-4 flex items-center gap-3" data-testid="cerebro-audio-preview">
              <Play size={14} className="text-emerald-400" />
              <audio controls src={audio} className="flex-1 max-w-full" />
              <a
                href={audio}
                download="sovereign-dispatch.mp3"
                className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 hover:underline"
              >
                MP3 ↓
              </a>
            </div>
          )}
        </div>

        {/* History */}
        {history.length > 0 && (
          <div className="mt-6 rounded-xl border border-white/10 bg-zinc-900/30 p-5">
            <div className="font-display font-bold text-lg mb-3">Recent Dispatches</div>
            <ul className="space-y-2 text-sm">
              {history.slice(0, 8).map((d) => (
                <li
                  key={d.id}
                  className="flex items-start gap-3 p-3 rounded-lg bg-black/30 border border-white/5"
                >
                  <span className="text-[10px] font-mono text-zinc-500 shrink-0 pt-1">
                    {new Date(d.created_at).toLocaleTimeString()}
                  </span>
                  <span className="text-zinc-300 flex-1 truncate">{d.text}</span>
                  <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                    {(d.bytes / 1024).toFixed(1)}kb
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
