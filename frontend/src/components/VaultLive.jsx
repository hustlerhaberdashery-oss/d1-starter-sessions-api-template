import React, { useEffect, useRef, useState } from "react";
import { X, Play, Loader2, Server, RefreshCw, AlertTriangle } from "lucide-react";

/**
 * <VaultLive /> — Live grid of the founder's self-hosted Jellyfin
 * libraries (SUZERAIN-FLIXX). All items stream in-app through the
 * `/api/jellyfin/proxy/*` route so the Cloudflare tunnel + API key
 * never leak to the client.
 *
 * Props:
 *   filterNames?: string[]  — case-insensitive substrings to filter
 *                              libraries by name. If omitted, ALL
 *                              libraries are rendered.
 *   title?: string          — section heading
 *   subtitle?: string
 *   testidPrefix?: string   — test-id namespace
 */
const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL ||
  (typeof window !== "undefined" ? window.location.origin : "");

// Shared promise cache so multiple <VaultLive /> instances on the same page
// only fire ONE Jellyfin request. The Cloudflare tunnel to the founder's Mac
// is slow (~15s) — duplicate calls would race + sometimes time out.
let _vaultPromise = null;
let _vaultData = null;
function fetchVault(force = false) {
  if (force) { _vaultPromise = null; _vaultData = null; }
  if (_vaultData) return Promise.resolve(_vaultData);
  if (_vaultPromise) return _vaultPromise;
  _vaultPromise = fetch(`${BACKEND_URL}/api/jellyfin/vault?per_library=30`)
    .then(async (r) => {
      const data = await r.json();
      if (!r.ok) throw new Error(data.detail || `HTTP ${r.status}`);
      _vaultData = data;
      return data;
    })
    .catch((e) => {
      _vaultPromise = null;
      throw e;
    });
  return _vaultPromise;
}

export default function VaultLive({
  filterNames,
  title = "Live Vault · Suzerain Flixx",
  subtitle = "Every title streams in-app · sovereign tunnel · no third-party players",
  testidPrefix = "vault",
  maxItems = 0, // 0 = show all; positive = cap items rendered per section
}) {
  const [vault, setVault] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState(null);

  const load = async (force = false) => {
    setLoading(true);
    setErr("");
    try {
      const data = await fetchVault(force);
      setVault(data);
    } catch (e) {
      setErr(e.message || "Vault unreachable");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const libs = (vault?.libraries || []).filter((l) => {
    if (!filterNames || !filterNames.length) return (l.items || []).length > 0;
    const nm = (l.name || "").toLowerCase();
    return filterNames.some((f) => nm.includes(f.toLowerCase())) && (l.items || []).length > 0;
  });

  return (
    <section
      className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-12"
      data-testid={`${testidPrefix}-section`}
    >
      <div className="flex items-end justify-between mb-6 border-b border-zinc-800 pb-3 gap-4">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] font-bold mb-1 flex items-center gap-2">
            <Server size={11} /> {vault?.server?.name || "Suzerain Flixx"} · Jellyfin {vault?.server?.version || ""}
          </div>
          <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tighter text-white">{title}</h2>
          <p className="text-[12px] text-zinc-400 mt-1 max-w-2xl">{subtitle}</p>
        </div>
        <button
          onClick={() => load(true)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-600 text-[10px] font-mono uppercase tracking-widest disabled:opacity-50"
          data-testid={`${testidPrefix}-refresh`}
        >
          {loading ? <Loader2 size={11} className="animate-spin" /> : <RefreshCw size={11} />}
          Refresh
        </button>
      </div>

      {err && (
        <div className="mb-5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-300 px-4 py-2 text-[12px] inline-flex items-start gap-2" data-testid={`${testidPrefix}-error`}>
          <AlertTriangle size={13} className="mt-0.5 shrink-0" /> {err}
        </div>
      )}

      {!loading && !err && libs.length === 0 && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-8 text-center text-zinc-400" data-testid={`${testidPrefix}-empty`}>
          <Server size={28} className="mx-auto mb-3 text-zinc-600" />
          <div className="font-mono uppercase tracking-widest text-[12px] mb-1">No matching libraries on the vault yet</div>
          <div className="text-[11px] text-zinc-500">
            Add a library on your Suzerain-Flixx Jellyfin server matching
            <span className="text-zinc-300"> {(filterNames || []).join(", ") || "any name"}</span> and it will appear here in seconds.
          </div>
        </div>
      )}

      {loading && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="aspect-[2/3] rounded-xl bg-zinc-950 border border-zinc-800 animate-pulse" />
          ))}
        </div>
      )}

      {libs.map((lib) => {
        const renderItems = maxItems > 0 ? (lib.items || []).slice(0, maxItems) : (lib.items || []);
        return (
        <div key={lib.id} className="mb-10 last:mb-0">
          <div className="flex items-baseline justify-between mb-3">
            <h3 className="font-display font-bold text-lg sm:text-xl text-white tracking-tight">
              {lib.name}
            </h3>
            <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
              {maxItems > 0 && lib.total > maxItems
                ? `${maxItems} of ${lib.total}`
                : `${lib.total} title${lib.total === 1 ? "" : "s"}`} · {lib.type}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
            {renderItems.map((it) => (
              <button
                key={it.id}
                onClick={() => setActive(it)}
                className="group relative aspect-[2/3] rounded-xl overflow-hidden border border-zinc-800 hover:border-[#F5C518] bg-gradient-to-br from-zinc-800 via-zinc-900 to-black transition"
                data-testid={`${testidPrefix}-item-${it.id}`}
              >
                <PosterImg item={it} />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent opacity-90 group-hover:opacity-95" />
                <div className="absolute inset-0 flex items-end p-3">
                  <div className="w-full">
                    <div className="text-[11px] font-bold text-white leading-tight line-clamp-2">{it.name}</div>
                    <div className="text-[9px] font-mono uppercase tracking-widest text-zinc-400 mt-0.5">
                      {it.type}{it.year ? ` · ${it.year}` : ""}
                    </div>
                  </div>
                </div>
                <div className="absolute top-2 right-2 w-8 h-8 rounded-full bg-[#F5C518] text-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition">
                  <Play size={13} fill="currentColor" />
                </div>
              </button>
            ))}
          </div>
        </div>
        );
      })}

      {active && (
        <VaultPlayer
          item={active}
          onClose={() => setActive(null)}
          testid={`${testidPrefix}-player`}
        />
      )}
    </section>
  );
}

function VaultPlayer({ item, onClose, testid }) {  const ref = useRef(null);
  const isVideo = ["movie", "episode", "video", "musicvideo"].includes((item.type || "").toLowerCase());
  const isAudio = ["audio", "song", "musicalbum"].includes((item.type || "").toLowerCase());
  const streamUrl = `${BACKEND_URL}${item.stream}`;

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      data-testid={testid}
    >
      <div
        className="relative w-full max-w-5xl rounded-xl overflow-hidden border border-zinc-800 bg-black"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-zinc-800 bg-zinc-950">
          <div>
            <div className="font-display font-bold text-base text-white">{item.name}</div>
            <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
              {item.type}{item.year ? ` · ${item.year}` : ""}{item.duration_seconds ? ` · ${Math.round(item.duration_seconds/60)}m` : ""}
            </div>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-white" data-testid={`${testid}-close`}>
            <X size={18} />
          </button>
        </div>

        {isVideo && (
          <video
            ref={ref}
            controls
            autoPlay
            playsInline
            className="w-full max-h-[75vh] bg-black"
            src={streamUrl}
            data-testid={`${testid}-video`}
          />
        )}
        {isAudio && (
          <div className="p-10 flex flex-col items-center gap-4">
            <img
              src={`${BACKEND_URL}${item.poster}`}
              alt={item.name}
              className="w-48 h-48 rounded-xl object-cover"
              onError={(e) => { e.currentTarget.style.display = "none"; }}
            />
            <audio ref={ref} controls autoPlay src={streamUrl} className="w-full max-w-md" data-testid={`${testid}-audio`} />
          </div>
        )}
        {!isVideo && !isAudio && (
          <div className="p-10 text-center text-zinc-400">
            <a href={streamUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 h-11 px-6 rounded-full bg-[#F5C518] text-black font-mono uppercase tracking-widest text-[11px] font-black hover:bg-[#FFD83D]" data-testid={`${testid}-download`}>
              <Play size={12} /> Open · {item.type}
            </a>
            <div className="mt-3 text-[10px] font-mono uppercase tracking-widest text-zinc-600">
              In-app reader pending · download streams through the sovereign tunnel
            </div>
          </div>
        )}

        {item.overview && (
          <div className="px-5 py-4 border-t border-zinc-800 text-[12px] text-zinc-400 leading-relaxed">
            {item.overview}
          </div>
        )}
      </div>
    </div>
  );
}


// Hash-named items (Jellyfin file UUIDs without metadata) get a clean glyph.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SEED_PALETTE = ["#F5C518", "#E50914", "#22D3EE", "#A855F7", "#22C55E", "#F97316", "#0EA5E9", "#FCD34D"];

function PosterImg({ item }) {
  const [failed, setFailed] = useState(false);
  if (!failed) {
    return (
      <img
        src={`${BACKEND_URL}${item.poster}`}
        alt={item.name}
        loading="lazy"
        className="absolute inset-0 w-full h-full object-cover"
        onError={() => setFailed(true)}
      />
    );
  }
  // Fallback: gradient + glyph derived from the title
  const displayName = (item.name || "").trim();
  const isUuid = UUID_RE.test(displayName);
  const glyph = (isUuid ? "·" : displayName.charAt(0) || "·").toUpperCase();
  const seedIdx = (displayName.charCodeAt(0) || 0) % SEED_PALETTE.length;
  const accent = SEED_PALETTE[seedIdx];
  return (
    <div
      className="absolute inset-0 flex items-center justify-center"
      style={{ background: `radial-gradient(circle at 30% 20%, ${accent}55, #0a0a0a 70%)` }}
      aria-hidden="true"
    >
      <span className="font-display font-black text-7xl text-white/15 select-none">{glyph}</span>
    </div>
  );
}
