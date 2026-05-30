import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownUp, Zap, ExternalLink, Activity, Lock, ChevronDown,
  Wallet, Music, X, Check
} from "lucide-react";
import { api } from "@/lib/api";

/**
 * <SznRwaDexHero /> — "SWAP COINS FIRST" hero.
 *
 * Strategic pivot (per founder): lead the empire with the swap, not music.
 * Music is preserved as a secondary tile (Shugify). Three artifact slots
 * (POSSIBLE / IMPOSSIBLE · HUSTLER LOGO · BRIDGE) sit above the swap card —
 * placeholders use existing public covers until the founder uploads the
 * production artwork.
 *
 * Wallet connect is intentionally a visual preview here (Rainbow /
 * WalletConnect v2 live in the mobile pod / Effect Protocol console).
 * Clicking "Connect Wallet" opens an inline picker that funnels users to
 * /effect-protocol for the real rail. Wire-up later, per founder direction.
 */

const RWA_ASSETS = [
  { id: "shugify_masters", label: "Shugify Masters", sub: "Music royalties · 36 tracks", chain: "Base L2", color: "#22D3EE" },
  { id: "cinema_ip",       label: "Sovereign Cinema IP", sub: "71 titles · Genesis Block originals", chain: "Base L2", color: "#A855F7" },
  { id: "w2e_yield",       label: "W2E Yield (SZNX)", sub: "Watch-to-Earn pool position", chain: "Cronos", color: "#22C55E" },
  { id: "glass_house",     label: "Glass House Real Estate", sub: "Fractional · Base L2", chain: "Base L2", color: "#F59E0B" },
  { id: "btv_awards",      label: "Binge TV Awards Stream", sub: "Live ad-revenue share", chain: "Internal", color: "#EF4444" },
];

// Hero artifact tiles — real uploads from founder (2026-05-30).
const HERO_ARTIFACTS = [
  {
    id: "possible_impossible",
    title: "POSSIBLE / IMPOSSIBLE",
    sub: "CEREBRO + THE 18 · 18 voices, one signal",
    img: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/v0wdrvaw_image%20%2816%29.jpg",
    accent: "#F5C518",
  },
  {
    id: "hustler_logo",
    title: "HUSTLER HABERDASHERY",
    sub: "FLIXX 2674 · Inner Ring × Outer Ring map",
    img: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/ttsf08vs_image%20%2814%29.jpg",
    accent: "#22C55E",
  },
  {
    id: "bridge",
    title: "THE BRIDGE",
    sub: "SOUNDWAVE · Broadcaster @ Frequency 2674",
    img: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/j3vftls3_image%20%2815%29.jpg",
    accent: "#A855F7",
  },
];

// Latest Shug album drops — surfaced in the secondary music tile.
const SHUG_DROPS = [
  {
    id: "szn_106_digital_bailiwick",
    title: "SZN 106 · Digital Bailiwick",
    img: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/r33za48w_SHUG%20SZN%20106%20DIGITALBAILLICA.jpeg",
  },
  {
    id: "szn_105_war_chest",
    title: "SZN 105 · War Chest",
    img: "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/td7wc9a9_SHUG%20SZN%20105%20WAR%20CHEST.jpeg",
  },
];

const WALLET_OPTIONS = [
  { id: "rainbow",       label: "Rainbow",         note: "WalletConnect v2 · mobile",  color: "#FF4F77" },
  { id: "walletconnect", label: "WalletConnect",   note: "QR · any mobile wallet",     color: "#3B99FC" },
  { id: "coinbase",      label: "Coinbase Wallet", note: "Base L2 native",             color: "#0052FF" },
  { id: "metamask",      label: "MetaMask",        note: "EVM · browser extension",    color: "#F6851B" },
];

function formatTvl(n) {
  if (!n || n <= 0) return "—";
  if (n >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  return `$${n.toFixed(0)}`;
}

export default function SznRwaDexHero() {
  const [state, setState] = useState(null);
  const [payAmount, setPayAmount] = useState("1000");
  const [asset, setAsset] = useState(RWA_ASSETS[0]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [connecting, setConnecting] = useState(null); // wallet id mid-spinner
  const [connected, setConnected] = useState(null);    // wallet id post-confirm (cosmetic)

  useEffect(() => {
    let alive = true;
    const fetchState = () =>
      api
        .get("/effect/state")
        .then((r) => alive && setState(r.data))
        .catch(() => {});
    fetchState();
    const t = setInterval(fetchState, 30000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  const totalTvl = useMemo(() => {
    const pools = state?.pools || [];
    return pools.reduce((a, p) => a + (Number(p.tvl_usd) || 0), 0);
  }, [state]);

  const live = state?.source === "live";
  const indicatorClass = live ? "bg-[#22C55E]" : "bg-[#F5C518] animate-pulse";

  const numericPay = Number(payAmount.replace(/[^0-9.]/g, "")) || 0;
  const quote = numericPay * 0.85;

  function fakeConnect(wid) {
    setConnecting(wid);
    setTimeout(() => {
      setConnecting(null);
      setConnected(wid);
    }, 1100);
  }

  return (
    <section
      id="szn-rwa-dex"
      className="relative mx-auto max-w-[1440px] px-4 sm:px-10 pt-8 pb-12"
      data-testid="szn-rwa-dex-hero"
    >
      {/* Eyebrow ticker */}
      <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#F5C518]/40 bg-[#F5C518]/10 px-3 py-1.5">
          <Zap size={12} className="text-[#F5C518]" />
          <span className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] font-bold">
            Swap Coins First · Magnum Opus · Frequency 2674
          </span>
        </div>
        <div className="inline-flex items-center gap-4 text-[10px] font-mono uppercase tracking-widest text-zinc-500">
          <span className="inline-flex items-center gap-1.5">
            <span className={`inline-block w-1.5 h-1.5 rounded-full ${indicatorClass}`} />
            {live ? "Ghost Node Live" : "Awaiting Ghost Node"}
          </span>
          <span className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">
            TVL <span className="text-zinc-300">{formatTvl(totalTvl)}</span>
          </span>
          <span className="hidden sm:inline">·</span>
          <span className="hidden sm:inline">
            Pools <span className="text-zinc-300">{state?.pools?.length || 0}</span>
          </span>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1.2fr_1fr] gap-6 items-stretch">
        {/* LEFT — Headline + manifesto + 3 artifact tiles */}
        <div className="relative overflow-hidden rounded-2xl border border-[#F5C518]/25 bg-gradient-to-br from-[#1A1410] via-black to-[#0A0A0A] p-6 sm:p-10">
          <div
            className="absolute inset-0 opacity-[0.06] pointer-events-none"
            style={{
              backgroundImage:
                "radial-gradient(circle at 80% 10%, #F5C518 0%, transparent 50%)",
            }}
          />
          <div className="relative">
            <div className="text-[10px] font-mono uppercase tracking-[0.35em] text-[#F5C518] mb-3">
              SZN · RWA · DEX · SWAP
            </div>
            <h1
              className="font-display font-black text-5xl sm:text-6xl lg:text-7xl tracking-tighter leading-[0.92] text-white"
              data-testid="swap-first-headline"
            >
              SWAP COINS{" "}
              <span className="text-[#F5C518]">FIRST.</span>
              <br />
              <span className="text-zinc-400 text-3xl sm:text-4xl lg:text-5xl">
                Then stream. Then shop.
              </span>
            </h1>
            <p className="mt-5 font-display font-black text-xl sm:text-2xl text-zinc-200 leading-tight tracking-tight">
              One nation. One ledger.{" "}
              <span className="text-[#F5C518]">21 million total.</span>
              <br />
              The swap is live. The clock is running.
              <br />
              Whose side of the cap are you on?
            </p>
            <p className="mt-5 max-w-xl text-zinc-400 text-base sm:text-lg leading-relaxed">
              The Sovereign DEX trades{" "}
              <span className="text-white font-semibold">Real-World Assets</span>{" "}
              denominated in SZN — master music catalogs, cinema IP,
              Watch-to-Earn yield, fractional real estate, and live ad-revenue
              streams. One token. Five baskets. No custodians.
            </p>
            <div className="mt-4 text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-500 border-l-2 border-[#F5C518]/40 pl-3 max-w-xl">
              The hero title is not an invitation. It is a border crossing.
              <span className="block mt-1 text-[#F5C518]/80">— CEREBRO / FLIXX ENGINE</span>
            </div>

            {/* 3 Artifact tiles (POSSIBLE/IMPOSSIBLE · HUSTLER LOGO · BRIDGE) */}
            <div
              className="mt-7 grid grid-cols-3 gap-3"
              data-testid="hero-artifact-strip"
            >
              {HERO_ARTIFACTS.map((a) => (
                <div
                  key={a.id}
                  className="group relative overflow-hidden rounded-lg border border-zinc-800 bg-black/60 aspect-[4/5]"
                  data-testid={`hero-artifact-${a.id}`}
                  style={{ borderColor: `${a.accent}30` }}
                >
                  <img
                    src={a.img}
                    alt={a.title}
                    className="absolute inset-0 w-full h-full object-cover opacity-70 group-hover:opacity-90 transition-opacity"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-3">
                    <div
                      className="text-[9px] font-mono uppercase tracking-[0.28em] font-bold"
                      style={{ color: a.accent }}
                    >
                      {a.title}
                    </div>
                    <div className="text-[10px] text-zinc-400 mt-0.5 leading-tight">
                      {a.sub}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pool ribbon */}
            <div
              className="mt-5 grid grid-cols-3 gap-3"
              data-testid="dex-pool-ribbon"
            >
              {(state?.pools || []).slice(0, 3).map((p) => (
                <div
                  key={p.pair}
                  className="rounded-lg border border-zinc-800 bg-black/60 px-3 py-2"
                >
                  <div className="text-[9px] font-mono uppercase tracking-[0.28em] text-zinc-500">
                    {p.pair}
                  </div>
                  <div className="text-sm font-display font-black text-white mt-0.5">
                    {p.price > 0 ? `$${p.price}` : "—"}
                  </div>
                  <div className="text-[9px] font-mono uppercase tracking-widest text-zinc-600 mt-0.5">
                    {p.chain}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/admirals-bridge"
                className="inline-flex items-center gap-2 h-12 px-6 rounded-full bg-[#F5C518] text-black text-sm font-mono uppercase tracking-widest font-black hover:bg-[#FFD83D] transition-colors shadow-[0_0_40px_-8px_rgba(245,197,24,0.8)]"
                data-testid="admirals-bridge-cta"
              >
                <Wallet size={14} />
                ⚓ Admiral's Bridge · Swap CRO → SZN
              </Link>
              <button
                onClick={() => setWalletOpen(true)}
                className="inline-flex items-center gap-2 h-12 px-6 rounded-full border border-[#F5C518]/60 text-[#F5C518] text-sm font-mono uppercase tracking-widest hover:bg-[#F5C518]/10 transition-colors"
                data-testid="connect-wallet-cta"
              >
                <Wallet size={14} />
                {connected ? `Wallet · ${connected}` : "Wallet Picker"}
              </button>
              <Link
                to="/effect-protocol"
                className="inline-flex items-center gap-2 h-12 px-6 rounded-full border border-zinc-700 text-zinc-200 text-sm font-mono uppercase tracking-widest hover:border-[#F5C518] hover:text-[#F5C518] transition-colors"
                data-testid="dex-launch-cta"
              >
                <Activity size={14} />
                DEX Console
              </Link>
              <a
                href="#shugify-secondary"
                className="inline-flex items-center gap-2 h-12 px-6 rounded-full border border-zinc-700 text-zinc-200 text-sm font-mono uppercase tracking-widest hover:border-[#22D3EE] hover:text-[#22D3EE] transition-colors"
                data-testid="dex-music-tile-link"
              >
                <Music size={14} />
                Music
                <ExternalLink size={12} />
              </a>
            </div>

            <div className="mt-5 inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-zinc-600">
              <Lock size={10} />
              Non-custodial · Wallets via Rainbow / WalletConnect v2 · settlement in DEX console
            </div>
          </div>
        </div>

        {/* RIGHT — Swap card + secondary Shugify music tile */}
        <div className="flex flex-col gap-4">
          <div
            className="relative rounded-2xl border border-zinc-800 bg-zinc-950/80 backdrop-blur p-6 sm:p-7 flex flex-col flex-1"
            data-testid="dex-swap-card"
          >
            <div className="flex items-center justify-between mb-5">
              <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-400">
                Sovereign Swap
              </div>
              <div className="text-[9px] font-mono uppercase tracking-widest text-zinc-600">
                Preview · executes in DEX console
              </div>
            </div>

            {/* You Pay */}
            <div className="rounded-xl border border-zinc-800 bg-black/70 p-4 mb-2">
              <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-2">
                You Pay
              </div>
              <div className="flex items-center gap-3">
                <input
                  type="text"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="flex-1 bg-transparent outline-none text-3xl font-display font-black text-white tracking-tight placeholder-zinc-600"
                  placeholder="0.0"
                  inputMode="decimal"
                  data-testid="dex-pay-input"
                />
                <div className="inline-flex items-center gap-2 px-3 h-10 rounded-full bg-[#F5C518] text-black text-xs font-mono uppercase tracking-widest font-black">
                  SZN
                </div>
              </div>
            </div>

            {/* Swap arrow */}
            <div className="flex justify-center -my-2 relative z-10">
              <button
                onClick={() => setPickerOpen((o) => !o)}
                className="w-9 h-9 rounded-full bg-zinc-900 border border-zinc-700 flex items-center justify-center text-zinc-300 hover:text-[#F5C518] hover:border-[#F5C518] transition-colors"
                title="Swap direction"
                data-testid="dex-swap-direction"
              >
                <ArrowDownUp size={14} />
              </button>
            </div>

            {/* You Receive */}
            <div className="rounded-xl border border-zinc-800 bg-black/70 p-4 mb-4">
              <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-2">
                You Receive · {asset.label}
              </div>
              <div className="flex items-center gap-3">
                <div
                  className="flex-1 text-3xl font-display font-black tracking-tight"
                  style={{ color: asset.color }}
                  data-testid="dex-receive-amount"
                >
                  {quote ? quote.toFixed(2) : "0.00"}
                </div>
                <button
                  onClick={() => setPickerOpen((o) => !o)}
                  className="inline-flex items-center gap-2 px-3 h-10 rounded-full border text-xs font-mono uppercase tracking-widest font-bold"
                  style={{
                    borderColor: `${asset.color}66`,
                    backgroundColor: `${asset.color}15`,
                    color: asset.color,
                  }}
                  data-testid="dex-asset-picker-toggle"
                >
                  RWA <ChevronDown size={12} />
                </button>
              </div>
              {pickerOpen && (
                <div
                  className="mt-3 rounded-lg border border-zinc-800 bg-black overflow-hidden"
                  data-testid="dex-asset-picker"
                >
                  {RWA_ASSETS.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => {
                        setAsset(a);
                        setPickerOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2.5 hover:bg-zinc-900/60 flex items-center gap-3 ${
                        asset.id === a.id ? "bg-zinc-900/40" : ""
                      }`}
                      data-testid={`dex-asset-${a.id}`}
                    >
                      <span
                        className="inline-block w-2 h-2 rounded-full flex-shrink-0"
                        style={{ backgroundColor: a.color }}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-white truncate">{a.label}</div>
                        <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 truncate">
                          {a.sub}
                        </div>
                      </div>
                      <span className="text-[9px] font-mono uppercase tracking-widest text-zinc-600">
                        {a.chain}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quote line + CTA */}
            <div className="mt-auto">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-zinc-500 mb-3">
                <span>Indicative rate</span>
                <span className="text-zinc-300">
                  1 SZN ≈ 0.85 {asset.label.split(" ")[0]}
                </span>
              </div>
              <Link
                to="/admirals-bridge"
                className="block w-full h-12 rounded-full bg-[#F5C518] text-black text-sm font-mono uppercase tracking-widest font-black inline-flex items-center justify-center gap-2 hover:bg-[#FFD83D] transition-colors"
                data-testid="dex-execute-cta"
              >
                <Zap size={14} />
                Open Admiral's Bridge
              </Link>
              <div className="mt-2 text-[9px] font-mono uppercase tracking-widest text-zinc-600 text-center">
                Real swap rail · MetaMask + Cronos · CRO → SZN
              </div>
            </div>
          </div>

          {/* Secondary — Shugify music tile w/ latest drops (demoted from primary hero) */}
          <Link
            to="/music"
            id="shugify-secondary"
            className="group relative overflow-hidden rounded-2xl border border-[#22D3EE]/25 bg-gradient-to-br from-[#0A1820] via-black to-[#0A0A0A] p-5 hover:border-[#22D3EE]/60 transition-colors"
            data-testid="shugify-secondary-tile"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#22D3EE]/15 border border-[#22D3EE]/40 grid place-items-center text-[#22D3EE]">
                  <Music size={16} />
                </div>
                <div>
                  <div className="text-[9px] font-mono uppercase tracking-[0.3em] text-[#22D3EE] font-bold">
                    Secondary · Shugify · Latest Drops
                  </div>
                  <div className="font-display font-black text-lg text-white tracking-tight">
                    The music is still in the basket.
                  </div>
                </div>
              </div>
              <ExternalLink size={16} className="text-zinc-500 group-hover:text-[#22D3EE] transition-colors" />
            </div>

            <div className="grid grid-cols-2 gap-2 mt-1">
              {SHUG_DROPS.map((s) => (
                <div
                  key={s.id}
                  className="relative aspect-square rounded-lg overflow-hidden border border-zinc-800"
                  data-testid={`shug-drop-${s.id}`}
                >
                  <img
                    src={s.img}
                    alt={s.title}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-2 text-[9px] font-mono uppercase tracking-widest text-[#22D3EE] font-bold leading-tight">
                    {s.title}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-3 text-[10px] text-zinc-400 leading-snug">
              Royalties tokenised as <span className="text-[#22D3EE]">Shugify Masters</span> in the RWA basket above.
              Swap into it. Stream it. Earn on it.
            </div>
          </Link>
        </div>
      </div>

      {/* WALLET PICKER MODAL */}
      {walletOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm grid place-items-center px-4"
          onClick={() => setWalletOpen(false)}
          data-testid="wallet-picker-modal"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md rounded-2xl border border-[#F5C518]/30 bg-zinc-950 p-6 sm:p-7"
          >
            <button
              onClick={() => setWalletOpen(false)}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 grid place-items-center text-zinc-400 hover:text-white"
              data-testid="wallet-picker-close"
              aria-label="Close"
            >
              <X size={14} />
            </button>
            <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518] font-bold mb-1">
              Connect Wallet · Preview
            </div>
            <div className="font-display font-black text-2xl text-white tracking-tight">
              Swap Coins First.
            </div>
            <p className="mt-2 text-[12px] text-zinc-400 leading-relaxed">
              Pick a wallet to preview the rail. Full custody connect lives in
              the Effect Protocol DEX Console — this is a soft handshake.
            </p>

            <div className="mt-5 space-y-2">
              {WALLET_OPTIONS.map((w) => {
                const isConnecting = connecting === w.id;
                const isConnected  = connected === w.id;
                return (
                  <button
                    key={w.id}
                    onClick={() => fakeConnect(w.id)}
                    disabled={!!connecting}
                    className="w-full text-left px-4 py-3 rounded-xl border border-zinc-800 bg-black hover:border-[#F5C518]/50 transition-colors flex items-center gap-3 disabled:opacity-60"
                    data-testid={`wallet-option-${w.id}`}
                    style={isConnected ? { borderColor: `${w.color}80`, backgroundColor: `${w.color}10` } : {}}
                  >
                    <span
                      className="inline-block w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: w.color }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-white">{w.label}</div>
                      <div className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">
                        {w.note}
                      </div>
                    </div>
                    {isConnecting && (
                      <span className="text-[10px] font-mono uppercase tracking-widest text-[#F5C518] animate-pulse">
                        Handshake…
                      </span>
                    )}
                    {isConnected && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-widest" style={{ color: w.color }}>
                        <Check size={12} /> Connected
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-5 text-[10px] font-mono uppercase tracking-widest text-zinc-600 leading-relaxed border-t border-zinc-900 pt-4">
              <Lock size={10} className="inline mr-1" />
              Non-custodial · Keys never leave your device · Real settlement at{" "}
              <Link to="/admirals-bridge" className="text-[#F5C518] hover:underline" data-testid="wallet-modal-effect-link">
                /admirals-bridge
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
