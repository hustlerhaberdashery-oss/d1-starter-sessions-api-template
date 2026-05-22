import React, { useRef, useState } from "react";
import { Camera, Upload, Send, Loader2, Volume2 } from "lucide-react";
import { api } from "@/lib/api";

/**
 * <CouncilScanner />
 *
 * Sovereign Vision Uplink — web equivalent of the mobile CerebroScanner.
 * Drops an image (UCC filings, blueprints, ledgers, etc.) into the selected
 * Council seat. Claude Sonnet vision → text verdict + voice (canonical master,
 * ElevenLabs TTS, or Web Speech fallback).
 *
 * Inherits `entity` + `onSpeak` from <Cerebro /> so the same voice pipeline
 * fires when the verdict returns.
 */
export default function CouncilScanner({ entity, entityMeta, onSpeak, muted }) {
  const [imgDataUrl, setImgDataUrl] = useState(null);
  const [imgB64, setImgB64] = useState(null);
  const [mimeType, setMimeType] = useState("image/jpeg");
  const [query, setQuery] = useState(
    "Examine this artefact. Identify elements, signatures, metadata, and declare its sovereign validity from your seat."
  );
  const [verdict, setVerdict] = useState("// STANDBY FOR DOCUMENT SCAN UPLINK");
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState(null);
  const fileRef = useRef(null);
  const cameraRef = useRef(null);

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 8 * 1024 * 1024) {
      setError("Image too large (max 8MB).");
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      setImgDataUrl(dataUrl);
      // Strip data: prefix → raw base64
      const comma = String(dataUrl).indexOf(",");
      setImgB64(comma >= 0 ? String(dataUrl).slice(comma + 1) : String(dataUrl));
      setMimeType(f.type || "image/jpeg");
      setVerdict("// IMAGE STAGED. READY FOR TRANSMISSION");
    };
    reader.onerror = () => setError("Failed to read image.");
    reader.readAsDataURL(f);
  };

  const transmit = async () => {
    if (!imgB64 || scanning) return;
    setScanning(true);
    setError(null);
    setVerdict(`// OPENING CHANNEL TO [${entity}]… PROCESSING DATA STRUCTURES…`);
    try {
      const r = await api.post("/cerebro/scan", {
        entity,
        image_b64: imgB64,
        query: query.trim() || undefined,
        synthesize: true,
      });
      const d = r.data;
      const audioUrl = d.audio_data_url || d.voice_url || null;
      setVerdict(`[${d.label || d.entity} VERDICT]\n\n${d.reply}`);
      if (!muted && onSpeak) onSpeak(audioUrl, d.reply, d.label || d.entity);
    } catch (err) {
      const detail = err?.response?.data?.detail || "Vision uplink unreachable.";
      setError(detail);
      setVerdict(`// TRANSMISSION FAILED: ${detail}`);
    } finally {
      setScanning(false);
    }
  };

  const color = entityMeta?.color || "#F5C518";

  return (
    <div
      className="rounded-xl border bg-zinc-950/80 p-4 sm:p-5"
      style={{ borderColor: `${color}33` }}
      data-testid="council-scanner"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="text-[10px] font-mono uppercase tracking-[0.3em]" style={{ color }}>
          ▸ Optical Scan Terminal · Node: {entityMeta?.label || entity}
        </div>
      </div>

      {/* Image preview / placeholder */}
      <div
        className="h-44 sm:h-52 rounded-lg border border-zinc-800 bg-zinc-900/60 flex items-center justify-center overflow-hidden mb-3"
        data-testid="scanner-frame"
      >
        {imgDataUrl ? (
          <img src={imgDataUrl} alt="staged artefact" className="max-h-full max-w-full object-contain" />
        ) : (
          <div className="text-zinc-600 font-mono text-xs">NO VISUAL FEED ATTACHED</div>
        )}
      </div>

      {/* Hidden inputs */}
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={onFile}
        data-testid="scanner-file-input"
      />
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={onFile}
        data-testid="scanner-camera-input"
      />

      {/* Query box */}
      <textarea
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        rows={2}
        placeholder="Optional: ask a specific question about the artefact…"
        className="w-full text-xs bg-zinc-900/60 border border-zinc-800 rounded-md p-2 mb-3 outline-none placeholder-zinc-600"
        data-testid="scanner-query"
      />

      {/* Action row */}
      <div className="grid grid-cols-3 gap-2 mb-3">
        <button
          onClick={() => fileRef.current?.click()}
          className="h-10 rounded-md border border-zinc-800 bg-zinc-900/60 hover:bg-zinc-800 text-[11px] font-mono uppercase tracking-widest text-zinc-200 inline-flex items-center justify-center gap-2"
          data-testid="scanner-load-btn"
        >
          <Upload size={12} /> Load Doc
        </button>
        <button
          onClick={() => cameraRef.current?.click()}
          className="h-10 rounded-md border border-zinc-800 bg-zinc-900/60 hover:bg-zinc-800 text-[11px] font-mono uppercase tracking-widest text-zinc-200 inline-flex items-center justify-center gap-2"
          data-testid="scanner-camera-btn"
        >
          <Camera size={12} /> Camera
        </button>
        <button
          onClick={transmit}
          disabled={!imgB64 || scanning}
          className="h-10 rounded-md text-[11px] font-mono uppercase tracking-widest font-black inline-flex items-center justify-center gap-2 disabled:opacity-30 disabled:cursor-not-allowed"
          style={{ backgroundColor: color, color: "#000" }}
          data-testid="scanner-transmit-btn"
        >
          {scanning ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}
          {scanning ? "Scanning" : "Transmit"}
        </button>
      </div>

      {/* Verdict console */}
      <div
        className="rounded-md bg-black border-l-2 p-3 min-h-[100px] max-h-64 overflow-y-auto"
        style={{ borderLeftColor: color }}
        data-testid="scanner-verdict"
      >
        <pre className="text-[11px] font-mono leading-relaxed whitespace-pre-wrap text-green-400">
          {verdict}
        </pre>
      </div>

      {error && (
        <div className="mt-2 text-xs font-mono text-red-400" data-testid="scanner-error">
          {error}
        </div>
      )}

      <div className="mt-2 text-[9px] font-mono uppercase tracking-widest text-zinc-600 flex items-center gap-2">
        <Volume2 size={9} /> Verdict speaks in {entityMeta?.label || entity}'s voice when transmitted.
      </div>
    </div>
  );
}
