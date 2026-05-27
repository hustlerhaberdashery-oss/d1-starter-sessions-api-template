import React, { useEffect, useRef, useState } from "react";
import { Activity, Box, Bitcoin, Home, Globe, Lightbulb, Lock, Thermometer, Zap } from "lucide-react";
import { api } from "@/lib/api";

/**
 * <EmpireSurfaces /> — REBUILT (no longer static screenshots).
 * Four functional micro-app tiles, each backed by /api/surfaces/*.
 * These are simplified web equivalents of the mobile-pod surfaces;
 * the production rails (Cloudflare D1, BTCC, ALEXA SDK, Three.js
 * Void Engine) ship from the mobile codebase.
 */
export default function EmpireSurfaces() {
  return (
    <div className="space-y-3" data-testid="empire-surfaces-rebuilt">
      <div className="flex items-end justify-between flex-wrap gap-3 mb-5">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500 mb-1">
            Empire Surfaces · Federated · Rebuilt
          </div>
          <h3 className="font-display font-black text-2xl sm:text-3xl tracking-tighter text-white">
            What the signal built.
          </h3>
        </div>
        <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-600">
          4 live surfaces
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <D1LedgerTile />
        <WalletTile />
        <AlexaTile />
        <SkycapTile />
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════ */
/* TILE 1 · D1 SOVEREIGN LEDGER                                     */
/* ════════════════════════════════════════════════════════════════ */
function D1LedgerTile() {
  const [d, setD] = useState(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const load = () => api.get("/surfaces/d1").then((r) => setD(r.data)).catch(() => {});
    load();
    const i = setInterval(() => setTick((t) => t + 1), 1000);
    const r = setInterval(load, 30000);
    return () => { clearInterval(i); clearInterval(r); };
  }, []);

  const nextIn = d ? Math.max(0, d.next_ping_seconds - tick) : 0;
  const m = Math.floor(nextIn / 60);
  const s = (nextIn % 60).toString().padStart(2, "0");

  return (
    <div
      className="rounded-xl border border-[#22C55E]/30 bg-black overflow-hidden"
      data-testid="surface-d1-ledger"
    >
      <div className="px-4 py-3 bg-gradient-to-r from-[#0A1F0E] to-black border-b border-[#22C55E]/20 flex items-center justify-between">
        <div className="text-[9px] font-mono uppercase tracking-[0.3em] text-[#22C55E] inline-flex items-center gap-2">
          <Activity size={11} className="animate-pulse" />
          D1 SOVEREIGN LEDGER
        </div>
        <div className="text-[9px] font-mono uppercase text-zinc-600">
          {d?.tunnel || "—"}
        </div>
      </div>
      <div className="p-4 font-mono text-xs space-y-1.5">
        <div className="flex justify-between"><span className="text-zinc-500">BLOCK</span><span className="text-[#22C55E] font-black">{d?.block?.toLocaleString() || "—"}</span></div>
        <div className="flex justify-between"><span className="text-zinc-500">REWARD</span><span className="text-zinc-200">+{d?.reward_per_block || 1} SZN / 600s</span></div>
        <div className="flex justify-between"><span className="text-zinc-500">NEXT PING</span><span className="text-cyan-400">{m}:{s}</span></div>
        <div className="flex justify-between"><span className="text-zinc-500">CONFIRMED</span><span className="text-[#22C55E] font-black">{d?.confirmed_sznx?.toLocaleString() || "0"} SZN</span></div>
        <div className="flex justify-between"><span className="text-zinc-500">FREQ</span><span className="text-[#F5C518]">{d?.frequency || 2674}</span></div>
      </div>
      <div className="px-4 pb-3 text-[9px] font-mono uppercase tracking-widest text-zinc-700">
        Cloudflare D1 · live mirror
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════ */
/* TILE 2 · SOVEREIGN WALLET                                        */
/* ════════════════════════════════════════════════════════════════ */
function WalletTile() {
  const [d, setD] = useState(null);
  useEffect(() => { api.get("/surfaces/wallet").then((r) => setD(r.data)).catch(() => {}); }, []);
  return (
    <div
      className="rounded-xl border border-[#F59E0B]/30 bg-gradient-to-br from-[#1F1410] to-black overflow-hidden"
      data-testid="surface-wallet"
    >
      <div className="px-4 py-3 border-b border-[#F59E0B]/20 flex items-center justify-between">
        <div className="text-[9px] font-mono uppercase tracking-[0.3em] text-[#F59E0B] inline-flex items-center gap-2">
          <Bitcoin size={11} />
          SOVEREIGN WALLET
        </div>
        <Lock size={11} className="text-zinc-600" />
      </div>
      <div className="p-4 space-y-2">
        {(d?.rails || []).map((r) => (
          <div key={r.id} className="flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full inline-block" style={{ backgroundColor: r.color }} />
              <span className="font-bold text-white">{r.label}</span>
            </div>
            <span className="font-mono text-[9px] uppercase tracking-widest text-zinc-500">
              {r.status === "live" ? "● LIVE" : "PAIR · MOBILE"}
            </span>
          </div>
        ))}
        <div className="pt-2 mt-2 border-t border-zinc-800 text-[10px] font-mono uppercase tracking-widest text-zinc-500 flex justify-between">
          <span>Hard Cap</span>
          <span className="text-[#F5C518]">21,000,000 SZNX</span>
        </div>
        <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 flex justify-between">
          <span>Chains</span>
          <span className="text-zinc-300">Cronos · Base L2</span>
        </div>
      </div>
      <div className="px-4 pb-3 text-[9px] font-mono uppercase tracking-widest text-zinc-700">
        Non-custodial · pair in mobile pod
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════ */
/* TILE 3 · ALEXA OS · RELAY                                        */
/* ════════════════════════════════════════════════════════════════ */
const ICONS = { lightbulb: Lightbulb, lock: Lock, thermometer: Thermometer };

function AlexaTile() {
  const [d, setD] = useState(null);
  const [room, setRoom] = useState("ALL");
  const [states, setStates] = useState({});

  useEffect(() => {
    api.get("/surfaces/alexa").then((r) => {
      setD(r.data);
      const init = {};
      (r.data.devices || []).forEach((x) => { init[x.id] = x.on; });
      setStates(init);
    }).catch(() => {});
  }, []);

  const toggle = (id) => setStates((s) => ({ ...s, [id]: !s[id] }));
  const visible = (d?.devices || []).filter((x) => room === "ALL" || x.room === room);

  return (
    <div
      className="rounded-xl border border-[#38BDF8]/30 bg-black overflow-hidden"
      data-testid="surface-alexa"
    >
      <div className="px-4 py-3 border-b border-[#38BDF8]/20 flex items-center justify-between">
        <div className="text-[9px] font-mono uppercase tracking-[0.3em] text-[#38BDF8] inline-flex items-center gap-2">
          <Home size={11} />
          ALEXA OS · RELAY
        </div>
        <div className="text-[9px] font-mono uppercase text-[#F59E0B]">● {d?.relay || "—"}</div>
      </div>
      <div className="px-3 py-2 border-b border-zinc-900 flex flex-wrap gap-1">
        {(d?.rooms || []).slice(0, 4).map((r) => (
          <button
            key={r}
            onClick={() => setRoom(r)}
            className={`text-[8px] font-mono uppercase tracking-widest px-2 h-6 rounded border ${
              room === r ? "border-[#38BDF8] text-[#38BDF8]" : "border-zinc-800 text-zinc-500"
            }`}
            data-testid={`alexa-room-${r}`}
          >
            {r}
          </button>
        ))}
      </div>
      <div className="p-3 space-y-1.5 max-h-44 overflow-y-auto">
        {visible.map((dev) => {
          const Ic = ICONS[dev.icon] || Lightbulb;
          const on = !!states[dev.id];
          return (
            <button
              key={dev.id}
              onClick={() => toggle(dev.id)}
              className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded hover:bg-zinc-900/60 transition-colors"
              data-testid={`alexa-device-${dev.id}`}
            >
              <div className="flex items-center gap-2">
                <Ic size={12} className={on ? "text-[#FCD34D]" : "text-zinc-600"} />
                <span className={`text-[11px] font-bold ${on ? "text-white" : "text-zinc-500"}`}>{dev.label}</span>
              </div>
              <span
                className={`inline-block w-7 h-3.5 rounded-full relative transition-colors ${
                  on ? "bg-[#38BDF8]" : "bg-zinc-800"
                }`}
              >
                <span
                  className={`absolute top-0.5 w-2.5 h-2.5 rounded-full bg-white transition-all ${
                    on ? "right-0.5" : "left-0.5"
                  }`}
                />
              </span>
            </button>
          );
        })}
      </div>
      <div className="px-4 pb-3 text-[9px] font-mono uppercase tracking-widest text-zinc-700">
        Smart Home · Fire TV · CEREBRO
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════ */
/* TILE 4 · SKYCAP SPATIAL WEB · canvas yield galaxy                */
/* ════════════════════════════════════════════════════════════════ */
function SkycapTile() {
  const [d, setD] = useState(null);
  const canvasRef = useRef(null);
  const rafRef = useRef(0);

  useEffect(() => {
    api.get("/surfaces/skycap").then((r) => setD(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!d?.nodes || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const dpr = window.devicePixelRatio || 1;
    const resize = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    let t = 0;
    const render = () => {
      t += 0.005;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      const scale = Math.min(w, h) * 0.42;

      // orbital paths (faint)
      ctx.strokeStyle = "rgba(34,197,94,0.15)";
      d.nodes.forEach((n) => {
        const r = Math.hypot(n.x, n.y) * scale;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      });

      // nodes
      d.nodes.forEach((n, i) => {
        const baseAngle = Math.atan2(n.y, n.x);
        const radius = Math.hypot(n.x, n.y) * scale;
        const angle = baseAngle + t * (0.4 + i * 0.05);
        const x = cx + Math.cos(angle) * radius;
        const y = cy + Math.sin(angle) * radius;
        const size = 4 + n.size * 8;
        // glow
        const grad = ctx.createRadialGradient(x, y, 0, x, y, size * 2);
        grad.addColorStop(0, n.color);
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, size * 2, 0, Math.PI * 2);
        ctx.fill();
        // core
        ctx.fillStyle = n.color;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
      });

      rafRef.current = requestAnimationFrame(render);
    };
    rafRef.current = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("resize", resize);
    };
  }, [d]);

  return (
    <div
      className="rounded-xl border border-[#22D3EE]/30 bg-black overflow-hidden"
      data-testid="surface-skycap"
    >
      <div className="px-4 py-3 border-b border-[#22D3EE]/20 flex items-center justify-between">
        <div className="text-[9px] font-mono uppercase tracking-[0.3em] text-[#22D3EE] inline-flex items-center gap-2">
          <Globe size={11} />
          SKYCAP SPATIAL WEB
        </div>
        <Zap size={11} className="text-[#22C55E]" />
      </div>
      <div className="relative">
        <canvas
          ref={canvasRef}
          className="w-full h-44 block"
          data-testid="skycap-canvas"
        />
        <div className="absolute top-2 left-3 text-[8px] font-mono uppercase tracking-widest text-zinc-500">
          {d?.engine}
        </div>
      </div>
      <div className="px-4 py-2 border-t border-zinc-900 grid grid-cols-5 gap-1 text-center text-[9px] font-mono">
        <div><div className="text-red-500 font-black">{d?.stats?.high ?? "—"}</div><div className="text-zinc-600">HIGH</div></div>
        <div><div className="text-orange-400 font-black">{d?.stats?.med ?? "—"}</div><div className="text-zinc-600">MED</div></div>
        <div><div className="text-cyan-400 font-black">{d?.stats?.low ?? "—"}</div><div className="text-zinc-600">LOW</div></div>
        <div><div className="text-[#22C55E] font-black">{d?.stats?.verified ?? "—"}</div><div className="text-zinc-600">VFY</div></div>
        <div><div className="text-[#F5C518] font-black">{d?.stats?.zones_clear ?? "—"}</div><div className="text-zinc-600">CLR</div></div>
      </div>
      <div className="px-4 pb-3 text-[9px] font-mono uppercase tracking-widest text-zinc-700">
        Yield Galaxy · CeFi masked
      </div>
    </div>
  );
}
