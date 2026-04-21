import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

/**
 * T-1000 Mimetic Poly-Alloy Intro
 * Plays once per session-mount on the dashboard. Pure CSS/SVG — no WebGL deps.
 * Sequence: molten pool → mimetic morph → solidification.
 * Skippable on click or after ~2.6s.
 * Morphs the final status line based on the viewer's Anorak leaderboard rank.
 */
export default function T1000Intro({ onDone }) {
  const { user } = useAuth();
  const [phase, setPhase] = useState(0); // 0 pool · 1 morph · 2 solidify · 3 done
  const [rank, setRank] = useState(null);
  const [topHandle, setTopHandle] = useState(null);

  useEffect(() => {
    api.get("/anorak/leaderboard").then((r) => {
      const rows = r.data?.leaderboard || [];
      if (rows.length) setTopHandle(rows[0].handle);
      if (user?.id) {
        const idx = rows.findIndex((x) => x.user_id === user.id);
        setRank(idx >= 0 ? idx + 1 : null);
      }
    }).catch(() => {});
  }, [user?.id]);

  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 700);
    const t2 = setTimeout(() => setPhase(2), 1700);
    const t3 = setTimeout(() => { setPhase(3); onDone?.(); }, 2800);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [onDone]);

  if (phase === 3) return null;

  const rankLine = () => {
    if (rank === 1) return "// SOVEREIGN RANK #1 · THRONE HELD";
    if (rank && rank <= 3) return `// HIGH COUNCIL · RANK #${rank}`;
    if (rank && rank <= 10) return `// GUNTER · RANK #${rank} OF 10`;
    if (topHandle) return `// THRONE HELD BY ${topHandle.toUpperCase()} · HUNT OPEN`;
    return "// 8 SECTORS LOCKING";
  };

  return (
    <div
      onClick={() => { setPhase(3); onDone?.(); }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black overflow-hidden cursor-pointer"
      data-testid="t1000-intro"
    >
      {/* Chrome backdrop */}
      <div className="absolute inset-0 t1000-chrome" />
      <div className="absolute inset-0 t1000-grain pointer-events-none" />

      {/* Liquid pool / shapes */}
      <svg viewBox="0 0 800 800" className="relative w-[88vmin] h-[88vmin]" aria-hidden>
        <defs>
          <radialGradient id="pool" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="40%" stopColor="#9CC2D8" />
            <stop offset="100%" stopColor="#0F1419" />
          </radialGradient>
          <linearGradient id="silver" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#FAFAFA" />
            <stop offset="50%" stopColor="#7B8FA1" />
            <stop offset="100%" stopColor="#1A1F26" />
          </linearGradient>
          <filter id="goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="14" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -10" />
          </filter>
        </defs>

        <g filter="url(#goo)">
          {/* central pool */}
          <circle cx="400" cy="400" r={phase === 0 ? 90 : phase === 1 ? 220 : 380} fill="url(#pool)"
            style={{ transition: "r 800ms cubic-bezier(.6,0,.3,1)" }} />
          {/* satellite blobs */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const angle = (i / 6) * Math.PI * 2;
            const r = phase === 0 ? 60 : phase === 1 ? 190 : 0;
            const cx = 400 + Math.cos(angle) * r;
            const cy = 400 + Math.sin(angle) * r;
            return (
              <circle key={i} cx={cx} cy={cy}
                r={phase === 0 ? 24 : phase === 1 ? 50 : 0}
                fill="url(#silver)"
                style={{ transition: "all 900ms cubic-bezier(.6,0,.3,1)" }} />
            );
          })}
        </g>

        {/* skeletal grid that materializes on phase 2 */}
        <g opacity={phase === 2 ? 1 : 0} style={{ transition: "opacity 600ms ease" }}>
          {Array.from({ length: 8 }).map((_, i) => {
            const col = i % 4, row = Math.floor(i / 4);
            const x = 80 + col * 165, y = 280 + row * 165;
            return <rect key={i} x={x} y={y} width="140" height="140" fill="none" stroke="#E50914" strokeWidth="2" opacity="0.6"/>;
          })}
        </g>
      </svg>

      {/* Phase status line */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 text-center text-[#9CC2D8] font-mono text-xs uppercase tracking-[0.4em] select-none" data-testid="t1000-phase-text">
        {phase === 0 && "// MOLTEN POOL"}
        {phase === 1 && "// MIMETIC MORPHING"}
        {phase === 2 && rankLine()}
      </div>
      <div className="absolute top-6 right-8 text-[10px] font-mono text-white/40 tracking-widest">CLICK TO SKIP</div>
    </div>
  );
}
