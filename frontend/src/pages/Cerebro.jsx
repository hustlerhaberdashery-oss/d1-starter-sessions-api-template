import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Send, Mic, MicOff, Volume2, VolumeX, Loader2, ScanLine, Brain, Trash2, Sparkles } from "lucide-react";
import { api } from "@/lib/api";
import CouncilScanner from "@/components/CouncilScanner";

// Persistent anonymous thread id — keyed in localStorage so the Council
// remembers the visitor across page reloads / browser restarts.
const THREAD_KEY = "cerebro_thread_id";
function getOrCreateThreadId() {
  if (typeof window === "undefined") return null;
  let id = window.localStorage.getItem(THREAD_KEY);
  if (!id) {
    id =
      (window.crypto?.randomUUID && window.crypto.randomUUID()) ||
      `t_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
    try {
      window.localStorage.setItem(THREAD_KEY, id);
    } catch {
      /* noop */
    }
  }
  return id;
}

/**
 * /cerebro — Council Chat
 *
 * Five-entity sovereign dispatch. Each pick swaps system prompt + voice
 * master. Web Speech API enables push-to-talk mic input. On reply, the
 * matching voice master auto-plays so the panel feels alive.
 */
export default function Cerebro() {
  const [entities, setEntities] = useState([]);
  const [entity, setEntity] = useState("CEREBRO");
  const [messages, setMessages] = useState([]); // {role,text,entity,voice_url}
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState(null);
  const [showScanner, setShowScanner] = useState(false);
  const [memoryCount, setMemoryCount] = useState(0);
  const [actorLabel, setActorLabel] = useState(null);
  const [citizenRank, setCitizenRank] = useState(null);
  const [isCitizen, setIsCitizen] = useState(false);
  const [yieldMultiplier, setYieldMultiplier] = useState(1.0);
  const threadId = useMemo(() => getOrCreateThreadId(), []);
  const audioRef = useRef(null);
  const recogRef = useRef(null);
  const scrollRef = useRef(null);

  // Hydrate prior thread when entity changes + persist last-summoned entity
  useEffect(() => {
    if (!threadId) return;
    try { window.localStorage.setItem("cerebro_last_entity", entity); } catch { /* noop */ }
    api
      .get(`/cerebro/thread?entity=${entity}&thread_id=${threadId}`)
      .then((r) => {
        const turns = r.data.turns || [];
        const hydrated = turns.map((t) => ({
          role: t.role,
          text: t.text,
          entity: t.role === "assistant" ? entity : undefined,
        }));
        setMessages(hydrated);
        setMemoryCount(turns.length);
      })
      .catch(() => {
        setMessages([]);
        setMemoryCount(0);
      });
  }, [entity, threadId]);

  // Fetch entities once
  useEffect(() => {
    api
      .get("/cerebro/council")
      .then((r) => setEntities(r.data.entities || []))
      .catch(() => setError("Council offline."));
  }, []);

  // Auto-scroll chat
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  // Web Speech setup
  useEffect(() => {
    const SR =
      typeof window !== "undefined" &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SR) return;
    const rec = new SR();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = "en-US";
    rec.onresult = (e) => {
      const text = Array.from(e.results).map((r) => r[0].transcript).join(" ").trim();
      if (text) {
        setDraft(text);
        // Slight delay so user can see what was heard before send
        setTimeout(() => sendMessage(text), 250);
      }
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recogRef.current = rec;
    return () => {
      try {
        rec.abort();
      } catch {
        /* noop */
      }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const active = useMemo(
    () => entities.find((e) => e.id === entity) || entities[0],
    [entities, entity]
  );

  const speak = (audioUrl, fallbackText, fallbackVoice) => {
    if (muted) return;
    // Priority 1: data: URL or canonical voice master
    if (audioUrl && audioRef.current) {
      try {
        audioRef.current.src = audioUrl;
        audioRef.current.play().catch(() => speakWeb(fallbackText, fallbackVoice));
        return;
      } catch {
        /* fall through to Web Speech */
      }
    }
    // Priority 2: Web Speech fallback
    speakWeb(fallbackText, fallbackVoice);
  };

  const speakWeb = (text, voiceHint) => {
    if (muted || !text) return;
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.95;
      u.pitch = 0.9;
      // Best-effort voice match by name hint (e.g. "Hercules", "Daniel")
      const voices = window.speechSynthesis.getVoices();
      if (voiceHint && voices.length) {
        const match = voices.find(
          (v) => v.name.toLowerCase().includes(String(voiceHint).toLowerCase())
        );
        if (match) u.voice = match;
      }
      window.speechSynthesis.speak(u);
    } catch {
      /* noop */
    }
  };

  const sendMessage = async (rawText) => {
    const text = (rawText ?? draft).trim();
    if (!text || sending) return;
    setError(null);
    setDraft("");
    setSending(true);
    setMessages((m) => [...m, { role: "user", text }]);
    try {
      const r = await api.post("/cerebro/chat", { entity, message: text, synthesize: true, thread_id: threadId });
      const reply = r.data;
      const audioUrl = reply.audio_data_url || reply.voice_url || null;
      setMemoryCount(reply.memory_turns || 0);
      if (reply.actor_label) setActorLabel(reply.actor_label);
      if (typeof reply.is_citizen === "boolean") setIsCitizen(reply.is_citizen);
      if (reply.citizen_rank) setCitizenRank(reply.citizen_rank);
      if (reply.yield_multiplier) {
        setYieldMultiplier(reply.yield_multiplier);
        try { window.localStorage.setItem("flixx_yield_multiplier", String(reply.yield_multiplier)); } catch { /* noop */ }
      }
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: reply.reply,
          entity: reply.entity,
          label: reply.label,
          voice_url: audioUrl,
        },
      ]);
      speak(audioUrl, reply.reply, reply.label);
    } catch (err) {
      const detail = err?.response?.data?.detail || "Council unreachable.";
      setError(detail);
      setMessages((m) => [...m, { role: "assistant", text: detail, entity: "SYSTEM" }]);
    } finally {
      setSending(false);
    }
  };

  const toggleListen = () => {
    const rec = recogRef.current;
    if (!rec) return;
    if (listening) {
      try {
        rec.stop();
      } catch {
        /* noop */
      }
      setListening(false);
    } else {
      try {
        rec.start();
        setListening(true);
      } catch {
        setListening(false);
      }
    }
  };

  const onKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearMemory = async () => {
    if (!threadId) return;
    if (!window.confirm(`Wipe ${entity}'s memory of this conversation?`)) return;
    try {
      await api.delete(`/cerebro/thread?entity=${entity}&thread_id=${threadId}`);
      setMessages([]);
      setMemoryCount(0);
    } catch {
      setError("Could not clear memory.");
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-100 flex flex-col">
      {/* Header */}
      <div className="sticky top-0 z-30 backdrop-blur-xl bg-black/80 border-b border-white/10">
        <div className="mx-auto max-w-4xl px-4 sm:px-8 h-14 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-zinc-400 hover:text-white"
            data-testid="cerebro-back"
          >
            <ArrowLeft size={14} />
            Hustler Haberdashery
          </Link>
          <div className="font-display font-black uppercase tracking-[0.22em] text-[13px]" style={{ color: active?.color || "#F5C518" }}>
            Council Chat
          </div>
          <div className="flex items-center gap-2">
            {isCitizen && (
              <div
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-gradient-to-r from-[#FCD34D] via-[#F5C518] to-[#FCD34D] text-black text-[10px] font-mono uppercase tracking-widest font-black"
                title="Full Sovereign Citizen · Tier 5 unlocked"
                data-testid="cerebro-citizen-badge"
              >
                <Sparkles size={11} />
                ♛ Citizen
              </div>
            )}
            {!isCitizen && citizenRank && citizenRank !== "INITIATE · 0/5" && (
              <div
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/10 text-[#22D3EE] text-[10px] font-mono uppercase tracking-widest"
                title="Awakening progress"
                data-testid="cerebro-rank-badge"
              >
                {citizenRank}
              </div>
            )}
            <Link
              to="/council-arena"
              className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-[#F5C518]/50 text-[#F5C518] text-[10px] font-mono uppercase tracking-widest hover:bg-[#F5C518]/10"
              title="Open the gamefi Council Arena"
              data-testid="cerebro-arena-link"
            >
              <Sparkles size={11} />
              Arena
            </Link>
            {memoryCount > 0 && (
              <div
                className="hidden sm:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full border border-[#22C55E]/40 bg-[#22C55E]/10 text-[#22C55E] text-[10px] font-mono uppercase tracking-widest"
                title="Memory turns retained for this seat"
                data-testid="cerebro-memory-badge"
              >
                <Brain size={11} />
                {memoryCount} turns
              </div>
            )}
            {memoryCount > 0 && (
              <button
                onClick={clearMemory}
                className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-zinc-700 text-zinc-400 hover:border-red-500/60 hover:text-red-400 transition-colors"
                title="Clear memory for this seat"
                data-testid="cerebro-clear-memory"
              >
                <Trash2 size={12} />
              </button>
            )}
            <button
              onClick={() => setShowScanner((s) => !s)}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full border text-[10px] font-mono uppercase tracking-widest transition-colors ${
                showScanner
                  ? "bg-[#F5C518] text-black border-transparent"
                  : "border-zinc-700 text-zinc-300 hover:border-[#F5C518]/60 hover:text-[#F5C518]"
              }`}
              title="Optical scan terminal"
              data-testid="cerebro-scanner-toggle"
            >
              <ScanLine size={12} />
              Scan
            </button>
            <button
              onClick={() => setMuted((m) => !m)}
              className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-zinc-700 hover:border-[#F5C518]/60 text-zinc-300 hover:text-[#F5C518] transition-colors"
              title={muted ? "Unmute" : "Mute"}
              data-testid="cerebro-mute"
            >
              {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
          </div>
        </div>
      </div>

      {/* Entity picker */}
      <div className="mx-auto max-w-4xl w-full px-4 sm:px-8 pt-6" data-testid="cerebro-entity-picker">
        <div className="flex items-center justify-between mb-2">
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500">
            Council Seats · {entities.length}
          </div>
          {active && (
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
              Voice:{" "}
              <span style={{ color: active.color }}>
                {active.voice_url
                  ? "Canonical Master"
                  : active.synthesizes_reply
                  ? "ElevenLabs / Web Speech"
                  : "Web Speech"}
              </span>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto pr-1">
          {entities.map((e) => (
            <button
              key={e.id}
              onClick={() => setEntity(e.id)}
              className={`px-3 h-9 rounded-full text-[11px] font-mono uppercase tracking-widest font-bold border transition-colors ${
                entity === e.id
                  ? "bg-zinc-50 text-black border-transparent"
                  : "bg-zinc-900/50 text-zinc-300 border-zinc-700 hover:border-zinc-400"
              }`}
              style={entity === e.id ? { backgroundColor: e.color, color: "#000" } : {}}
              data-testid={`cerebro-entity-${e.id}`}
            >
              {e.label}
            </button>
          ))}
        </div>
        {active && (
          <div className="mt-2 text-xs text-zinc-500 font-mono">
            <span style={{ color: active.color }}>●</span> {active.subtitle}
            {actorLabel && (
              <span className="ml-3 text-zinc-600">· speaking to {actorLabel}</span>
            )}
          </div>
        )}
      </div>

      {/* Optical scan terminal (toggled) */}
      {showScanner && (
        <div className="mx-auto max-w-4xl w-full px-4 sm:px-8 mt-5">
          <CouncilScanner
            entity={entity}
            entityMeta={active}
            onSpeak={speak}
            muted={muted}
          />
        </div>
      )}

      {/* Chat scroll */}
      <div
        ref={scrollRef}
        className="flex-1 mx-auto max-w-4xl w-full px-4 sm:px-8 py-6 overflow-y-auto"
        data-testid="cerebro-chat-scroll"
      >
        {messages.length === 0 && !sending && (
          <div className="text-center py-20" data-testid="cerebro-empty">
            <div className="font-display font-black text-3xl sm:text-4xl text-white tracking-tighter mb-3">
              The Council awaits.
            </div>
            <div className="text-sm text-zinc-500">
              Pick a seat above. Type, or press the mic to speak. The Council answers in voice.
            </div>
          </div>
        )}
        <div className="space-y-3">
          {messages.map((m, i) => (
            <Bubble key={i} m={m} entity={active} onSpeak={speak} muted={muted} />
          ))}
          {sending && (
            <div className="flex items-center gap-2 text-zinc-500 text-sm font-mono px-2" data-testid="cerebro-thinking">
              <Loader2 size={14} className="animate-spin" />
              {active?.label} is forming a reply…
            </div>
          )}
        </div>
      </div>

      {/* Composer */}
      <div className="sticky bottom-0 bg-gradient-to-t from-black via-black/95 to-transparent pt-6 pb-5">
        <div className="mx-auto max-w-4xl px-4 sm:px-8">
          {error && (
            <div className="mb-2 text-xs font-mono text-red-400" data-testid="cerebro-error">
              {error}
            </div>
          )}
          <div className="flex items-end gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 backdrop-blur p-2">
            <button
              onClick={toggleListen}
              disabled={!recogRef.current}
              className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${
                listening
                  ? "bg-red-500 text-white animate-pulse"
                  : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700 disabled:opacity-30 disabled:cursor-not-allowed"
              }`}
              title={recogRef.current ? "Push to talk" : "Mic not supported"}
              data-testid="cerebro-mic"
            >
              {listening ? <MicOff size={16} /> : <Mic size={16} />}
            </button>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKey}
              placeholder={`Address ${active?.label || "the Council"}…`}
              rows={1}
              className="flex-1 bg-transparent resize-none outline-none text-sm placeholder-zinc-500 py-2 px-1 max-h-32"
              data-testid="cerebro-input"
            />
            <button
              onClick={() => sendMessage()}
              disabled={!draft.trim() || sending}
              className="flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center transition-colors disabled:opacity-30"
              style={{ backgroundColor: active?.color || "#F5C518", color: "#000" }}
              data-testid="cerebro-send"
            >
              <Send size={16} />
            </button>
          </div>
          <div className="mt-2 text-[10px] font-mono text-zinc-600 text-center">
            Voice: Claude Sonnet 4.5 via Emergent LLM · Voice masters · ElevenLabs · Frequency 2674
          </div>
        </div>
      </div>

      {/* hidden audio element */}
      <audio ref={audioRef} preload="none" className="hidden" data-testid="cerebro-audio" />
    </div>
  );
}

function Bubble({ m, entity, onSpeak, muted }) {
  const isUser = m.role === "user";
  const color = entity?.color || "#F5C518";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-3 ${
          isUser ? "bg-zinc-800 text-zinc-100" : "bg-zinc-900/80 border border-zinc-800"
        }`}
        data-testid={`cerebro-bubble-${m.role}`}
      >
        {!isUser && (
          <div className="flex items-center justify-between gap-3 mb-1">
            <div className="text-[10px] font-mono uppercase tracking-widest font-bold" style={{ color }}>
              {m.entity || entity?.label}
            </div>
            {m.voice_url && !muted && (
              <button
                onClick={() => onSpeak(m.voice_url, m.text, m.label || entity?.label)}
                className="text-[9px] font-mono uppercase tracking-widest text-zinc-500 hover:text-white inline-flex items-center gap-1"
                title="Replay voice"
              >
                <Volume2 size={10} /> Play
              </button>
            )}
          </div>
        )}
        <div className="text-sm leading-relaxed whitespace-pre-wrap">{m.text}</div>
      </div>
    </div>
  );
}
