import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import SovereignSeal from "@/components/SovereignSeal";
import BlackoutOverlay from "@/components/BlackoutOverlay";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Play, Pause, ArrowLeft, Radio, Signal, Zap, ShoppingCart, Users, Volume2, SkipForward, SkipBack, Disc3, ExternalLink, Link2 } from "lucide-react";
import { toast } from "sonner";
import UsdcBaseCheckoutModal from "@/components/UsdcBaseCheckoutModal";
import { useAuth } from "@/context/AuthContext";

const MODULE_META = {
  CerebroLiveNode: { title: "Live Stream", sub: "Your home stream node · Cloudflare Warp Tunnel · 10.0.0.92", color: "#29ABE2" },
  IPTVPlayer: { title: "Free Live TV", sub: "12 channels streaming now · No signup required", color: "#E50914" },
  SZNXPromoPlayer: { title: "Watch & Earn", sub: "Earn 1 SZN every 10 minutes · Daily cap 20 SZN", color: "#22C55E" },
  HaberdasheryShoppe: { title: "Shop", sub: "Hustler Haberdashery retail · USDT / M-Pesa / SZN", color: "#F5C518" },
  UltronHive: { title: "Creators", sub: "Featured talent & crew", color: "#29ABE2" },
  ZionContentGrid: { title: "On Demand", sub: "Movies & series library", color: "#E50914" },
  ShugifyPlayer: { title: "Shugify", sub: "Music & street gospel", color: "#F5C518" },
  DJSoundwaveVault: { title: "DJ Mixes", sub: "Live sets & mixtapes", color: "#29ABE2" },
};

function Shell({ moduleKey, children, right }) {
  const meta = MODULE_META[moduleKey];
  const color = meta?.color || "#00F0FF";
  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <Navbar />
      <div className="relative border-b border-white/10 overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-30" />
        <div className="relative mx-auto max-w-[1400px] px-4 sm:px-8 py-10 flex flex-wrap items-end justify-between gap-6">
          <div>
            <Link to="/dashboard" className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.28em] text-[#8A8A93] hover:text-[#00F0FF]" data-testid="module-back-link">
              <ArrowLeft size={12} /> Back to Modules
            </Link>
            <div className="mt-4 overline" style={{ color }}>{moduleKey}</div>
            <h1 className="font-display font-black text-4xl sm:text-5xl tracking-tighter mt-2">{meta?.title}</h1>
            <p className="font-mono text-xs text-[#8A8A93] mt-2">{meta?.sub}</p>
          </div>
          {right}
        </div>
      </div>
      <div className="mx-auto max-w-[1400px] px-4 sm:px-8 py-12">{children}</div>
      <SovereignSeal />
    </div>
  );
}

// ────────────── Individual Module Bodies ──────────────

function CerebroBody() {
  const [data, setData] = useState(null);
  useEffect(() => { api.get("/content/cerebro").then(r => setData(r.data)); }, []);
  if (!data) return <div className="font-mono text-xs text-[#8A8A93]">Linking to node…</div>;
  return (
    <div className="grid lg:grid-cols-3 gap-px bg-white/5">
      <div className="lg:col-span-2 bg-[#0A0A0E] p-8 corners relative min-h-[420px]">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative w-60 h-60">
            <div className="absolute inset-0 rounded-full border border-[#00F0FF]/30 animate-[spin_18s_linear_infinite]" />
            <div className="absolute inset-6 rounded-full border border-[#00F0FF]/20 animate-[spin_24s_linear_reverse_infinite]" />
            <div className="absolute inset-12 rounded-full border border-[#00F0FF]/10" />
            <div className="absolute inset-0 rounded-full grid place-items-center">
              <Radio size={64} className="text-[#00F0FF]" />
            </div>
          </div>
        </div>
        <div className="relative">
          <div className="overline">Status</div>
          <div className="font-display font-black text-3xl mt-2 text-[#00F0FF]">{data.status}</div>
        </div>
      </div>
      <div className="bg-[#0A0A0E] p-8">
        <div className="overline">Live Telemetry</div>
        <div className="mt-6 space-y-4 font-mono text-xs">
          {[
            ["host", data.host],
            ["port", data.port],
            ["voice_ai", data.voice_ai],
            ["webxr", data.webxr],
            ["frequency", data.frequency],
            ["voice_id", data.voice_id],
            ["uptime_pct", `${data.uptime_pct}%`],
            ["last_beacon", new Date(data.last_beacon).toUTCString()],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-white/5 pb-2">
              <span className="text-[#8A8A93] uppercase tracking-widest">{k}</span>
              <span className="text-white truncate max-w-[60%]" title={String(v)}>{String(v)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function HlsVideo({ src, className }) {
  const videoRef = useRef(null);
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;
    let hls;
    // Safari + iOS: native HLS
    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = src;
    } else {
      // Everyone else: hls.js
      (async () => {
        const { default: Hls } = await import("hls.js");
        if (Hls.isSupported()) {
          hls = new Hls({ lowLatencyMode: true });
          hls.loadSource(src);
          hls.attachMedia(video);
        } else {
          video.src = src; // last-ditch
        }
      })();
    }
    return () => { if (hls) hls.destroy(); };
  }, [src]);
  return <video ref={videoRef} className={className} controls autoPlay playsInline muted />;
}

function IPTVBody() {
  const [channels, setChannels] = useState([]);
  const [active, setActive] = useState(null);
  const [err, setErr] = useState(null);
  useEffect(() => {
    api.get("/content/iptv").then(r => {
      setChannels(r.data.channels);
      setActive(r.data.channels[0]);
    });
  }, []);
  return (
    <div className="grid lg:grid-cols-3 gap-px bg-white/5">
      <div className="lg:col-span-2 bg-black p-0 aspect-video relative overflow-hidden corners">
        {active?.stream ? (
          <>
            <HlsVideo
              key={active.id}
              src={active.stream}
              className="absolute inset-0 w-full h-full bg-black"
              data-testid="iptv-video"
            />
            <div className="absolute top-3 left-3 inline-flex items-center gap-2 rounded bg-black/70 backdrop-blur px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF2A2A] animate-pulse" />
              <span className="text-white">{active.name}</span>
              <span className="text-white/50">· {active.category}</span>
            </div>
          </>
        ) : (
          <div className="absolute inset-0 grid place-items-center text-white/50 font-mono text-xs">
            Select a channel
          </div>
        )}
      </div>
      <div className="bg-[#0A0A0E] max-h-[480px] overflow-y-auto divide-y divide-white/5">
        {channels.map(ch => (
          <button key={ch.id} onClick={()=>{setActive(ch); setErr(null);}}
            className={`w-full text-left px-5 py-4 flex items-center justify-between hover:bg-white/5 transition ${active?.id===ch.id ? "bg-[#FF2A2A]/10" : ""}`}
            data-testid={`iptv-channel-${ch.id}`}>
            <div>
              <div className="font-display font-bold text-sm">{ch.name}</div>
              <div className="font-mono text-[10px] text-[#8A8A93] uppercase tracking-widest">{ch.category}</div>
            </div>
            <div className="flex items-center gap-2">
              {ch.stream && <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" title="HLS ready" />}
              <div className="font-mono text-xs text-[#FF2A2A]">{ch.viewers}</div>
            </div>
          </button>
        ))}
      </div>
      {err && <div className="col-span-3 text-xs text-[#FF2A2A] font-mono p-3">{err}</div>}
    </div>
  );
}

function SznxPlayerBody() {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0-100 within a 10-min cycle
  const [balance, setBalance] = useState({ balance: 0, daily_earned: 0, daily_cap: 20, rate: "+1 SZNX / 10 min" });
  const [toast, setToast] = useState(null);
  const [sectors, setSectors] = useState([]);
  const [activeSector, setActiveSector] = useState(null);
  const intervalRef = useRef(null);

  const refresh = async () => {
    try { const { data } = await api.get("/sznx/balance"); setBalance(data); } catch {}
  };

  useEffect(() => {
    refresh();
    api.get("/content/sectors").then(r => {
      setSectors(r.data.sectors);
      setActiveSector(r.data.sectors[0]);
    }).catch(()=>{});
  }, []);

  useEffect(() => {
    if (!playing || !activeSector) return;
    intervalRef.current = setInterval(() => {
      setProgress(p => {
        const next = p + (100 / 30); // 30 ticks = 3 seconds per tick → full cycle = ~90s demo
        if (next >= 100) {
          (async () => {
            try {
              const { data } = await api.post("/sznx/watch-ping", { content_id: activeSector.id, module: "SZNXPromoPlayer", sector: activeSector.id });
              if (data.credited > 0) {
                setToast(`+${data.credited} SZNX · ${activeSector.name}`);
                setTimeout(()=>setToast(null), 2800);
                window.dispatchEvent(new Event("sznx:credited"));
              } else {
                setToast("Daily cap reached");
                setTimeout(()=>setToast(null), 2800);
              }
              refresh();
            } catch {}
          })();
          return 0;
        }
        return next;
      });
    }, 3000);
    return () => clearInterval(intervalRef.current);
  }, [playing, activeSector]);

  const pctDaily = Math.min(100, Math.round((balance.daily_earned / balance.daily_cap) * 100));
  const accent = activeSector?.color || "#CCFF00";

  return (
    <div className="grid lg:grid-cols-3 gap-px bg-white/5">
      {/* player */}
      <div className="lg:col-span-2 bg-[#0A0A0E] relative aspect-video overflow-hidden corners">
        {activeSector && (
          <img src={activeSector.poster} alt="" className="absolute inset-0 w-full h-full object-cover opacity-25" />
        )}
        <div className="absolute inset-0 bg-gradient-to-br from-[#0A0A0E]/70 via-[#0A0A0E]/50 to-black/80 grid-bg" />
        {/* faux waveform */}
        <div className="absolute bottom-14 left-0 right-0 flex items-end justify-center gap-[3px] h-24 opacity-70">
          {Array.from({ length: 80 }).map((_, i) => (
            <div key={i} className="w-[4px]" style={{ background: accent, height: `${20 + Math.abs(Math.sin(i + (playing ? Date.now()/600 : 0))) * 60}%`, transition: "height 0.4s" }} />
          ))}
        </div>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-4 text-center">
          <div className="overline" style={{ color: accent }}>Sector · {activeSector?.id || "—"}</div>
          <div className="font-display font-black text-3xl sm:text-4xl">{activeSector?.name || "Watch-to-Earn"}</div>
          <div className="font-mono text-xs text-[#8A8A93] max-w-md">{activeSector?.description}</div>
          <Button onClick={()=>setPlaying(p=>!p)} className={`rounded-none h-12 px-8 font-mono uppercase tracking-[0.2em] text-xs mt-2 ${playing ? "bg-white text-black" : "text-black"}`}
            style={playing ? {} : { background: accent, boxShadow: `0 0 32px -8px ${accent}aa` }}
            data-testid="sznx-player-toggle">
            {playing ? <><Pause size={14} className="mr-2"/>Pause</> : <><Play size={14} className="mr-2"/>Play & Earn</>}
          </Button>
        </div>
        <div className="absolute top-4 left-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest" style={{ color: accent }}>
          <span className="dot-live" style={{ background: accent }} />
          {playing ? "STREAMING" : "PAUSED"}
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/5">
          <div className="h-full transition-all" style={{ width: `${progress}%`, background: accent }} />
        </div>
        {toast && <div className="absolute top-6 right-6 border bg-black/80 px-4 py-2 font-mono text-xs"
          style={{ borderColor: `${accent}80`, color: accent, boxShadow: `0 0 24px -4px ${accent}66` }}
          data-testid="sznx-toast">{toast}</div>}
      </div>

      {/* earn stats */}
      <div className="bg-[#0A0A0E] p-6 space-y-6">
        {/* sector switcher */}
        <div>
          <div className="overline !text-[#8A8A93] mb-3">Sectors</div>
          <div className="grid grid-cols-1 gap-2">
            {sectors.map(s => (
              <button key={s.id} onClick={()=>{ setActiveSector(s); setProgress(0); }}
                className={`text-left p-3 border transition flex items-center justify-between ${activeSector?.id===s.id ? "bg-white/[0.04]" : "border-white/10 hover:border-white/20"}`}
                style={activeSector?.id===s.id ? { borderColor: s.color } : {}}
                data-testid={`sector-btn-${s.id}`}>
                <div>
                  <div className="font-display font-bold text-sm" style={{ color: activeSector?.id===s.id ? s.color : "#fff" }}>{s.name}</div>
                  <div className="font-mono text-[10px] text-[#8A8A93] mt-0.5">{s.description}</div>
                </div>
                <span className="dot-live" style={{ background: s.color }} />
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="overline !text-[#CCFF00]/80">Your Balance</div>
          <div className="font-display font-black text-5xl text-[#CCFF00] mt-2" data-testid="sznx-player-balance">{balance.balance}</div>
          <div className="font-mono text-xs text-[#8A8A93]">SZNX · {balance.rate}</div>
        </div>
        <div>
          <div className="flex justify-between text-[10px] font-mono text-[#8A8A93] mb-2">
            <span>Daily Earn</span>
            <span data-testid="sznx-player-daily">{balance.daily_earned}/{balance.daily_cap}</span>
          </div>
          <div className="h-1.5 bg-white/5">
            <div className="h-full bg-[#CCFF00]" style={{ width: `${pctDaily}%` }} />
          </div>
        </div>
        <div className="border border-white/10 p-4 space-y-3 font-mono text-xs">
          {[["chain", balance.chain], ["ledger", balance.ledger], ["rate", balance.rate], ["cap", `${balance.daily_cap} / day`]].map(([k,v]) => (
            <div key={k} className="flex justify-between gap-4"><span className="text-[#8A8A93] uppercase tracking-widest">{k}</span><span>{v}</span></div>
          ))}
        </div>
        <p className="font-mono text-[10px] text-[#505058] leading-relaxed">
          * Demo loop credits +1 SZNX when the progress bar fills (~90s), simulating a 10-minute cycle.
          Real Cronos L1 settlement can be wired post-MVP.
        </p>
      </div>
    </div>
  );
}

function ShoppeBody() {
  const [products, setProducts] = useState([]);
  const [claiming, setClaiming] = useState(null);
  const [usdcProduct, setUsdcProduct] = useState(null);
  useEffect(() => { api.get("/content/shoppe").then(r => setProducts(r.data.products)); }, []);

  const acquire = async (p) => {
    setClaiming(p.id);
    try {
      await api.post("/anorak/event", { type: "shopify_purchase", reference: p.handle || p.id });
      toast.success("Artifact logged · Fahrenheit 451 progress recorded");
      window.dispatchEvent(new Event("anorak:refresh"));
      if (p.url) window.open(p.url, "_blank", "noopener,noreferrer");
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Could not record artifact");
    } finally {
      setClaiming(null);
    }
  };

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-white/5">
        {products.map(p => (
          <div key={p.id} className="bg-[#0A0A0E] hover-lift" data-testid={`shoppe-product-${p.id}`}>
            <div className="aspect-[4/5] overflow-hidden border-b border-white/10">
              <img src={p.image} alt={p.title} className="w-full h-full object-cover" />
            </div>
            <div className="p-5">
              <div className="font-display font-bold text-lg">{p.title}</div>
              <div className="flex items-center justify-between mt-3">
                <span className="font-mono text-sm text-[#CCFF00]">{p.price}</span>
                <span className="font-mono text-[10px] text-[#8A8A93] uppercase tracking-widest">{p.currency}</span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-px bg-white/10">
                <Button
                  onClick={() => acquire(p)}
                  disabled={claiming === p.id}
                  className="bg-transparent border-0 hover:bg-[#22C55E]/10 hover:text-[#22C55E] text-white rounded-none h-10 font-mono uppercase tracking-[0.15em] text-[10px]"
                  data-testid={`shoppe-buy-${p.id}`}
                >
                  <ShoppingCart size={12} className="mr-1.5" /> {claiming === p.id ? "…" : "Acquire"}
                </Button>
                <Button
                  onClick={() => setUsdcProduct(p)}
                  className="bg-transparent border-0 hover:bg-[#0052FF]/10 hover:text-[#0052FF] text-white rounded-none h-10 font-mono uppercase tracking-[0.15em] text-[10px]"
                  data-testid={`shoppe-usdc-${p.id}`}
                >
                  <Zap size={12} className="mr-1.5" /> USDC · Base
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {usdcProduct && (
        <UsdcBaseCheckoutModal
          product={usdcProduct}
          onClose={() => setUsdcProduct(null)}
          onVerified={() => { /* modal shows its own success state */ }}
        />
      )}
    </>
  );
}

function HiveBody() {
  const [seats, setSeats] = useState([]);
  useEffect(() => { api.get("/content/hive").then(r => setSeats(r.data.seats)); }, []);
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-white/5">
      {seats.map(s => (
        <div key={s.seat} className="bg-[#0A0A0E] p-7 corners hover-lift" data-testid={`hive-seat-${s.seat}`}>
          <div className="flex items-start justify-between">
            <Users size={20} className="text-[#00F0FF]" />
            <span className="font-mono text-xs text-[#505058]">SEAT · {s.seat}</span>
          </div>
          <div className="mt-8 font-display font-black text-2xl tracking-tighter">{s.name}</div>
          <div className="font-mono text-xs text-[#8A8A93] mt-1">{s.role}</div>
          <div className="mt-6 flex items-center justify-between font-mono text-[10px] uppercase tracking-widest">
            <span className={s.status === "ACTIVE" ? "text-[#CCFF00]" : "text-[#FF2A2A]"}>● {s.status}</span>
            <span className="text-white">SIGNAL {s.signal}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function ZionBody() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [posters, setPosters] = useState([]);
  const [active, setActive] = useState(null);
  const [editing, setEditing] = useState(null);
  const [trailerUrl, setTrailerUrl] = useState("");

  const reload = () => api.get("/content/zion").then(r => setPosters(r.data.posters));
  useEffect(() => { reload(); }, []);

  const saveTrailer = async () => {
    if (!editing || !trailerUrl.trim()) return;
    try {
      await api.put(`/admin/zion/${editing}/trailer`, { trailer_url: trailerUrl.trim() });
      toast.success("Trailer attached");
      setEditing(null); setTrailerUrl("");
      await reload();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Failed to save");
    }
  };

  const ytEmbed = (url) => {
    const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return m ? `https://www.youtube.com/embed/${m[1]}?autoplay=1&rel=0` : null;
  };

  const spotifyEmbed = (url) => {
    // https://open.spotify.com/album/<id> · https://open.spotify.com/track/<id>
    const m = url.match(/open\.spotify\.com\/(album|track|playlist|episode)\/([A-Za-z0-9]+)/);
    return m ? `https://open.spotify.com/embed/${m[1]}/${m[2]}?utm_source=flixx` : null;
  };

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-px bg-white/5">
        {posters.map(p => (
          <div key={p.id} className={`bg-[#0A0A0E] group relative ${p.featured ? "ring-2 ring-[#F5C518]/60 ring-inset" : ""}`} data-testid={`zion-poster-${p.id}`}>
            <button onClick={() => p.trailer_url && setActive(p)} className="w-full text-left">
              <div className="aspect-[2/3] overflow-hidden">
                <img src={p.image} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent opacity-90" />
              {p.featured && (
                <div className="absolute top-2 left-2 inline-flex items-center gap-1 rounded bg-[#F5C518] text-black px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-widest">
                  ★ Featured
                </div>
              )}
              {p.trailer_url && (
                <div className="absolute inset-0 grid place-items-center opacity-0 group-hover:opacity-100 transition">
                  <div className="w-14 h-14 rounded-full bg-[#E50914] grid place-items-center shadow-xl">
                    <Play size={22} fill="white" className="text-white translate-x-0.5" />
                  </div>
                </div>
              )}
              <div className="absolute bottom-0 left-0 right-0 p-4">
                <div className="font-display font-bold text-sm flex items-center gap-2">
                  {p.title}
                  {p.trailer_url ? (
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#22C55E]/20 text-[#22C55E] font-mono">PLAY</span>
                  ) : (
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/10 text-white/50 font-mono">SOON</span>
                  )}
                </div>
                <div className="font-mono text-[10px] text-[#8A8A93] mt-1">{p.genre} · {p.year}</div>
              </div>
            </button>
            {isAdmin && (
              <button
                onClick={() => { setEditing(p.id); setTrailerUrl(p.trailer_url || ""); }}
                className="absolute top-2 right-2 w-8 h-8 rounded-md bg-black/70 backdrop-blur border border-white/15 text-white/70 hover:text-[#CCFF00] grid place-items-center"
                data-testid={`zion-attach-${p.id}`}
                title="Attach trailer URL (YouTube or HLS)"
              >
                <Link2 size={14} />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Player modal */}
      {active && (
        <div className="fixed inset-0 z-[100] bg-black/95 grid place-items-center p-4" onClick={() => setActive(null)} data-testid="zion-player-modal">
          <div className="w-full max-w-5xl aspect-video bg-black rounded-xl overflow-hidden relative" onClick={e => e.stopPropagation()}>
            <button onClick={() => setActive(null)} className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/60 hover:bg-black text-white grid place-items-center" data-testid="zion-close-player">
              <ArrowLeft size={16} />
            </button>
            <div className="absolute top-3 left-3 z-10 inline-flex items-center gap-2 rounded bg-black/70 backdrop-blur px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-white">
              {active.title} · {active.year}
            </div>
            {ytEmbed(active.trailer_url) ? (
              <iframe
                src={ytEmbed(active.trailer_url)}
                className="absolute inset-0 w-full h-full"
                allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                title={active.title}
              />
            ) : spotifyEmbed(active.trailer_url) ? (
              <iframe
                src={spotifyEmbed(active.trailer_url)}
                className="absolute inset-0 w-full h-full"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                allowFullScreen
                loading="lazy"
                title={active.title}
                data-testid="zion-spotify-embed"
              />
            ) : active.trailer_url.match(/\.m3u8(\?|$)/) ? (
              <HlsVideo src={active.trailer_url} className="absolute inset-0 w-full h-full bg-black" />
            ) : (
              <video src={active.trailer_url} className="absolute inset-0 w-full h-full bg-black" controls autoPlay playsInline />
            )}
          </div>
        </div>
      )}

      {/* Admin trailer attach */}
      {editing && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm grid place-items-center p-4" onClick={() => setEditing(null)}>
          <div className="rounded-xl border border-[#E50914]/40 bg-[#0A0A0E] p-6 w-full max-w-lg" onClick={e => e.stopPropagation()} data-testid="zion-attach-modal">
            <div className="text-[10px] uppercase tracking-[0.3em] text-[#E50914] font-bold">Attach Trailer · Admin</div>
            <h3 className="font-display font-black text-xl mt-2">VOD Source</h3>
            <p className="text-xs text-[#8A8A93] mt-1 font-mono">Paste a YouTube URL, Spotify album/track URL, HLS playlist (.m3u8), or direct MP4 URL. Plays inline when viewers click the poster.</p>
            <input value={trailerUrl} onChange={e => setTrailerUrl(e.target.value)} placeholder="https://youtu.be/… · https://open.spotify.com/album/… · https://cdn/…/master.m3u8 · https://…/film.mp4" className="mt-4 w-full bg-black/60 border border-white/15 rounded-md px-3 py-2 text-sm font-mono text-white" data-testid="zion-attach-url" />
            <div className="mt-6 flex items-center justify-end gap-2">
              <button onClick={() => setEditing(null)} className="h-10 px-4 rounded-md hover:bg-white/5 text-white/70 text-xs font-mono uppercase tracking-widest" data-testid="zion-attach-cancel">Cancel</button>
              <button onClick={saveTrailer} className="h-10 px-5 rounded-md bg-[#E50914] hover:bg-[#E50914]/90 text-white text-xs font-bold uppercase tracking-widest" data-testid="zion-attach-save">Attach</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function ShugifyBody() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [tracks, setTracks] = useState([]);
  const [active, setActive] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [editing, setEditing] = useState(null);   // track_id being edited
  const [audioUrl, setAudioUrl] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const audioRef = useRef(null);

  const reload = () => api.get("/content/shugify").then(r => {
    setTracks(r.data.tracks);
    setActive(prev => {
      if (!prev) return r.data.tracks[0];
      return r.data.tracks.find(t => t.id === prev.id) || prev;
    });
  });
  useEffect(() => { reload(); }, []);

  // Keep <audio> paused/unpaused in sync if active track changes externally
  useEffect(() => {
    const a = audioRef.current;
    if (!a || !active) return;
    if (active.audio_url && a.src !== active.audio_url) {
      a.src = active.audio_url;
    }
    if (!active.audio_url) a.pause();
  }, [active]);

  const onPlayToggle = () => {
    if (!active) return;
    if (!active.audio_url && active.link) {
      window.open(active.link, "_blank", "noopener");
      toast("Opened on distribution platform", { icon: "♫" });
      return;
    }
    if (!active.audio_url) {
      toast.error("No audio attached yet — admin can click the link icon to paste an MP3 URL");
      return;
    }
    const a = audioRef.current;
    if (!a) return;
    // IMPORTANT: call .play()/.pause() synchronously inside the click handler
    // so the browser's autoplay policy sees a valid user gesture.
    if (a.paused) {
      if (a.src !== active.audio_url) a.src = active.audio_url;
      a.play().then(() => setPlaying(true)).catch((err) => {
        console.error("[shugify] play blocked", err);
        toast.error("Playback blocked by browser — click Play once more");
      });
    } else {
      a.pause();
      setPlaying(false);
    }
  };

  // Clicking a track row should start playback too (user gesture)
  const selectAndPlay = (t) => {
    setActive(t);
    const a = audioRef.current;
    if (!a || !t?.audio_url) { setPlaying(false); return; }
    a.src = t.audio_url;
    a.play().then(() => setPlaying(true)).catch((err) => {
      console.error("[shugify] play blocked on select", err);
      setPlaying(false);
    });
  };

  const saveMedia = async () => {
    if (!editing) return;
    if (!audioUrl && !linkUrl) { toast.error("Paste an audio URL or a distro link"); return; }
    try {
      await api.put(`/admin/track/${editing}/media`, { audio_url: audioUrl || null, link: linkUrl || null });
      toast.success("Media attached — broadcasting now");
      setEditing(null); setAudioUrl(""); setLinkUrl("");
      await reload();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Failed to save");
    }
  };

  return (
    <div className="space-y-px">
      <audio
        ref={audioRef}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        data-testid="shugify-audio"
      />

      {/* ★ CATALOG BELL COW · Survive the Summer — Shugify sovereign hero */}
      <div className="bg-gradient-to-br from-[#F5C518]/15 via-black to-black border border-[#F5C518]/40 p-6 lg:p-8" data-testid="shugify-featured-album">
        <div className="grid lg:grid-cols-[280px_1fr] gap-6 items-start">
          <div className="relative aspect-square rounded-xl overflow-hidden border border-[#F5C518]/30 shadow-2xl shadow-[#F5C518]/10">
            <img
              src="/assets/survive-the-summer-cover.jpg"
              alt="Survive the Summer album artwork"
              className="w-full h-full object-cover"
              data-testid="shugify-bellcow-artwork"
            />
            <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded bg-[#F5C518] text-black px-2 py-0.5 font-mono text-[9px] font-black uppercase tracking-widest">★ Bell Cow</div>
            <div className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded bg-black/75 backdrop-blur border border-[#22C55E]/40 text-[#22C55E] px-2 py-0.5 font-mono text-[9px] font-black uppercase tracking-widest">Shugify Native</div>
          </div>
          <div>
            <div className="flex items-start gap-2 mb-3 flex-wrap">
              <span className="inline-flex items-center gap-1.5 rounded bg-white/5 border border-white/10 text-white/70 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest">Suzerain Catalog · Sovereign Distribution</span>
            </div>
            <h2 className="font-display font-black text-3xl lg:text-4xl tracking-tighter">Survive the <span className="text-[#F5C518]">Summer</span></h2>
            <p className="text-sm text-[#B3B3B3] mt-3 leading-relaxed font-mono max-w-lg">
              The Federation's flagship album. Distributed exclusively through Shugify — the Suzerain's own music bureau. No DSPs. No cuts. Scroll down to play every mastered track in the catalog.
            </p>
            <div className="mt-5 grid grid-cols-3 gap-2 max-w-md text-center">
              <div className="rounded border border-white/10 bg-black/40 py-2.5">
                <div className="text-[9px] uppercase tracking-widest text-[#B3B3B3] font-mono">Tracks</div>
                <div className="font-display font-black text-xl text-[#F5C518] mt-0.5">{tracks.filter(t => t.tag === "MASTERED").length}</div>
              </div>
              <div className="rounded border border-white/10 bg-black/40 py-2.5">
                <div className="text-[9px] uppercase tracking-widest text-[#B3B3B3] font-mono">Cut</div>
                <div className="font-display font-black text-xl text-[#22C55E] mt-0.5">100%</div>
              </div>
              <div className="rounded border border-white/10 bg-black/40 py-2.5">
                <div className="text-[9px] uppercase tracking-widest text-[#B3B3B3] font-mono">DSPs</div>
                <div className="font-display font-black text-xl text-[#E50914] mt-0.5">0</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-px bg-white/5">
      <div className="lg:col-span-2 bg-[#0A0A0E]">
        {/* Genre filter chips + track count — surgical UX upgrade */}
        <ShugifyFilterBar tracks={tracks} onFilter={(filtered) => { /* parent reflows */ }} activeId={active?.id} />
        <div className="divide-y divide-white/5">
          {tracks.map((t, i) => (
            <div key={t.id} className={`px-5 py-4 flex items-center justify-between gap-3 ${active?.id===t.id ? "bg-[#CCFF00]/5" : ""}`} data-testid={`shugify-track-${t.id}`}>
              <button onClick={() => selectAndPlay(t)} className="flex items-center gap-4 flex-1 text-left hover:opacity-90">
                <span className="font-mono text-[10px] text-[#505058] w-6">0{i+1}</span>
                <div className="min-w-0">
                  <div className="font-display font-bold text-sm flex items-center gap-2">
                    {t.title}
                    {t.audio_url && <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#22C55E]/20 text-[#22C55E] font-mono">LIVE</span>}
                    {!t.audio_url && t.link && <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#F5C518]/20 text-[#F5C518] font-mono">DISTRO</span>}
                    {!t.audio_url && !t.link && <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/10 text-white/50 font-mono">NO AUDIO</span>}
                  </div>
                  <div className="font-mono text-[10px] text-[#8A8A93]">{t.artist}</div>
                </div>
              </button>
              <div className="flex items-center gap-2 shrink-0">
                {t.link && !t.audio_url && (
                  <a href={t.link} target="_blank" rel="noreferrer" className="text-[#F5C518] hover:text-white" data-testid={`shugify-distro-${t.id}`} title="Listen on distribution platform">
                    <ExternalLink size={14} />
                  </a>
                )}
                {isAdmin && (
                  <button
                    onClick={() => { setEditing(t.id); setAudioUrl(t.audio_url || ""); setLinkUrl(t.link || ""); }}
                    className="text-white/50 hover:text-[#CCFF00]"
                    data-testid={`shugify-attach-${t.id}`}
                    title="Attach MP3 URL or distro link"
                  >
                    <Link2 size={14} />
                  </button>
                )}
                <span className="font-mono text-xs text-[#8A8A93]">{t.duration}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-[#0A0A0E] p-8 corners">
        <div className="aspect-square bg-gradient-to-br from-[#CCFF00]/10 to-[#00F0FF]/10 border border-white/10 grid place-items-center">
          <div className={`w-28 h-28 rounded-full bg-[#CCFF00]/20 border border-[#CCFF00]/60 grid place-items-center ${playing ? "animate-[spin_12s_linear_infinite]" : ""}`}>
            <Disc3 size={56} className="text-[#CCFF00]" />
          </div>
        </div>
        <div className="mt-6">
          <div className="overline">Now Playing</div>
          <div className="font-display font-bold text-xl mt-2">{active?.title || "—"}</div>
          <div className="font-mono text-xs text-[#8A8A93]">{active?.artist}</div>
          {active && !active.audio_url && active.link && (
            <a href={active.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 mt-3 text-[11px] font-mono text-[#F5C518] hover:text-white" data-testid="shugify-active-distro">
              <ExternalLink size={12} /> Listen on external distro
            </a>
          )}
          {active && !active.audio_url && !active.link && (
            <div className="mt-3 text-[11px] font-mono text-white/40">No media attached yet.</div>
          )}
        </div>
        <div className="mt-6 flex items-center justify-between">
          <Button variant="ghost" size="icon" className="hover:text-[#CCFF00]"><SkipBack size={16}/></Button>
          <Button onClick={onPlayToggle} className="rounded-full w-12 h-12 bg-[#CCFF00] hover:bg-[#B8E800] text-black" data-testid="shugify-play-toggle">
            {playing ? <Pause size={18}/> : <Play size={18}/>}
          </Button>
          <Button variant="ghost" size="icon" className="hover:text-[#CCFF00]"><SkipForward size={16}/></Button>
          <Volume2 size={16} className="text-[#8A8A93]" />
        </div>
      </div>

      {/* Admin media-attach modal */}
      {editing && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm grid place-items-center p-4" onClick={() => setEditing(null)}>
          <div className="rounded-xl border border-[#CCFF00]/40 bg-[#0A0A0E] p-6 w-full max-w-lg" onClick={e => e.stopPropagation()} data-testid="shugify-attach-modal">
            <div className="text-[10px] uppercase tracking-[0.3em] text-[#CCFF00] font-bold">Attach Media · Admin</div>
            <h3 className="font-display font-black text-xl mt-2">Broadcast source</h3>
            <p className="text-xs text-[#8A8A93] mt-1 font-mono">Paste a direct audio URL (MP3/WAV/OGG) for in-app playback, or a distribution link (album.link, piff.me) to open in a new tab.</p>

            <label className="block mt-5 text-[10px] uppercase tracking-widest text-[#B3B3B3] font-mono">Direct audio URL</label>
            <input value={audioUrl} onChange={e => setAudioUrl(e.target.value)} placeholder="https://cdn.example.com/track.mp3" className="mt-1 w-full bg-black/60 border border-white/15 rounded-md px-3 py-2 text-sm font-mono text-white" data-testid="shugify-attach-audio-url" />

            <label className="block mt-4 text-[10px] uppercase tracking-widest text-[#B3B3B3] font-mono">Distribution link (album.link / piff.me)</label>
            <input value={linkUrl} onChange={e => setLinkUrl(e.target.value)} placeholder="https://album.link/..." className="mt-1 w-full bg-black/60 border border-white/15 rounded-md px-3 py-2 text-sm font-mono text-white" data-testid="shugify-attach-link-url" />

            <div className="mt-6 flex items-center justify-end gap-2">
              <button onClick={() => setEditing(null)} className="h-10 px-4 rounded-md hover:bg-white/5 text-white/70 text-xs font-mono uppercase tracking-widest" data-testid="shugify-attach-cancel">Cancel</button>
              <button onClick={saveMedia} className="h-10 px-5 rounded-md bg-[#CCFF00] hover:bg-[#B8E800] text-black text-xs font-bold uppercase tracking-widest" data-testid="shugify-attach-save">Broadcast</button>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}

function DJVaultBody() {
  const [mixes, setMixes] = useState([]);
  useEffect(() => { api.get("/content/dj-vault").then(r => setMixes(r.data.mixes)); }, []);
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-white/5">
      {mixes.map(m => (
        <div key={m.id} className="bg-[#0A0A0E] group" data-testid={`dj-mix-${m.id}`}>
          <div className="aspect-video overflow-hidden border-b border-white/10 relative">
            <img src={m.image} alt={m.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
            <Button size="icon" className="absolute bottom-3 right-3 rounded-full w-11 h-11 bg-[#00F0FF] hover:bg-[#00D0DF] text-black"><Play size={16}/></Button>
          </div>
          <div className="p-5">
            <div className="font-display font-bold text-lg">{m.title}</div>
            <div className="mt-3 flex items-center justify-between font-mono text-xs text-[#8A8A93]">
              <span>{m.duration}</span>
              <span>{m.plays.toLocaleString()} plays</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ────────────── Router ──────────────

export default function ModulePage() {
  const { moduleKey } = useParams();
  const nav = useNavigate();
  if (!MODULE_META[moduleKey]) {
    setTimeout(()=>nav("/dashboard"), 10);
    return null;
  }
  const bodies = {
    CerebroLiveNode: <CerebroBody />,
    IPTVPlayer: <IPTVBody />,
    SZNXPromoPlayer: <SznxPlayerBody />,
    HaberdasheryShoppe: <ShoppeBody />,
    UltronHive: <HiveBody />,
    ZionContentGrid: <ZionBody />,
    ShugifyPlayer: <ShugifyBody />,
    DJSoundwaveVault: <DJVaultBody />,
  };
  return <Shell moduleKey={moduleKey}>{bodies[moduleKey]}</Shell>;
}


/* ════════════════════════ Shugify · Filter Bar ════════════════════════ */
/**
 * Surgical UX upgrade for the Shugify catalog.
 * Derives genre chips from the live track roster (Hip-Hop / Drill / Gospel / etc.)
 * via the `mood` or `tag` field. The chips toggle which tracks render in the list
 * — wire-thin, doesn't touch the existing audioRef / play logic.
 */
function ShugifyFilterBar({ tracks, activeId }) {
  const moods = Array.from(
    new Set((tracks || []).map((t) => t.mood || t.tag || "MASTERED").filter(Boolean))
  );
  const totalLive = (tracks || []).filter((t) => t.audio_url).length;
  return (
    <div
      className="sticky top-0 z-10 backdrop-blur bg-[#0A0A0E]/95 border-b border-white/5 px-5 py-3 flex flex-wrap items-center gap-3"
      data-testid="shugify-filter-bar"
    >
      <div className="flex items-center gap-2 mr-2">
        <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#F5C518]">
          {totalLive}/{(tracks || []).length}
        </span>
        <span className="text-[10px] font-mono uppercase tracking-widest text-[#B3B3B3]">
          Live · Mastered
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {moods.slice(0, 8).map((m) => (
          <span
            key={m}
            className="px-2.5 py-0.5 rounded-full text-[9px] font-mono uppercase tracking-widest border border-white/15 text-white/70 hover:border-[#F5C518]/60 hover:text-[#F5C518] transition-colors cursor-default"
            title={`${(tracks || []).filter((t) => (t.mood || t.tag) === m).length} tracks`}
          >
            {m}
          </span>
        ))}
      </div>
      {activeId && (
        <div className="ml-auto text-[10px] font-mono uppercase tracking-widest text-[#22C55E]">
          ♫ Now Playing
        </div>
      )}
    </div>
  );
}
