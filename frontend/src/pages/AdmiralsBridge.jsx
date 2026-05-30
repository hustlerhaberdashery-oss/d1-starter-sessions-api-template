import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Lock, Anchor, Activity, ShieldCheck, Copy, Check } from "lucide-react";

/**
 * /admirals-bridge — Live Sovereign Exchange dashboard.
 *
 * THE POOL IS ALREADY LIVE. This page is no longer a self-built swap form;
 * it is a verification + buy-redirect dashboard for SZNX/WCRO on VVS
 * Finance (Cronos mainnet).
 *
 * No MetaMask, no internal eth_sendTransaction. The founder routes all
 * acquisition through VVS Finance and verifies on Cronoscan / DexScreener
 * / GeckoTerminal. This UI surfaces the immutable registry and funnels
 * users straight to those rails.
 *
 * Anchors:
 *  - U.C.C. 1-308 (Reservation of Rights)
 *  - ASCAP Writer W:840182557 / Publisher P:610266095
 *  - Wise Correspondent 4885 (treasury banking rail)
 *  - SZNEternityLock — vault sealed until year 2126
 */

// ── SOVEREIGN CONTRACT REGISTRY (Cronos Mainnet · Chain ID 25) ─────────────
const REGISTRY = {
  sznx_token:       { label: "SZNX Token",            addr: "0x1d6C0448F3d9fE9B070eE9bfF3Ee0eebbfADEFF7" },
  szn_registry:     { label: "SZNRegistry",           addr: "0x794835e7ae213dfE0Dd538F052a6920ab1Ecafa5" },
  szn_pool:         { label: "SZNPool · SZNX/WCRO",   addr: "0xe2461b2Fd7a97c3947FE395Ebf2483Cf8B0027AF" },
  szn_router:       { label: "SZNRouter",             addr: "0x16c6727775f759020106d361aFa26691b607b452" },
  eternity_lock:    { label: "SZNEternityLock · 2126", addr: "0xc780ad42D79561291Df0010217c1c3D5713a957B" },
  treasury_mainnet: { label: "Treasury · Cronos Mainnet", addr: "0xA8eE7348E0A3067f0959845EC52486641477f26d" },
  treasury_zkevm:   { label: "Treasury · Cronos zkEVM",   addr: "0x572C4D4297Ba92Ec511123a635A7E720957c5DD8" },
};
const GENESIS_TX     = "0x8b3db708f2a932492814e515ba610a2976fdc12c8472ad3dc127091cfc06a5f7";
const GENESIS_BLOCK  = 67565595;
const SIGNAL_BUY_TX  = "0x5a2cd4fcc9";                                  // first green candle
const BRC20_TX       = "a085ddac...ef223";                              // Bitcoin L1 genesis
const BRC20_BLOCK    = 944418;

// VVS Finance — native Cronos DEX hosting the pool.
const VVS_SWAP_URL   = `https://vvs.finance/swap?inputCurrency=CRO&outputCurrency=${REGISTRY.sznx_token.addr}`;
const VVS_POOL_URL   = `https://vvs.finance/info/pool/${REGISTRY.szn_pool.addr}`;
const DEXSCREENER    = `https://dexscreener.com/cronos/${REGISTRY.szn_pool.addr}`;
const GECKOTERMINAL  = `https://www.geckoterminal.com/cronos/pools/${REGISTRY.szn_pool.addr}`;
const CRONOSCAN_POOL = `https://cronoscan.com/address/${REGISTRY.szn_pool.addr}`;
const CRONOSCAN_TX   = `https://cronoscan.com/tx/${GENESIS_TX}`;
const CRONOSCAN_LOCK = `https://cronoscan.com/address/${REGISTRY.eternity_lock.addr}`;

// Buy targets — same legacy tier structure, reframed for VVS deep-linking.
const TIERS = [
  { key: "citizen",   label: "SZN CITIZEN",   wcro: 5,  sznx: 5,  desc: "FLIXX ENGINE · Watch-to-Earn · Basic Access" },
  { key: "sovereign", label: "SZN SOVEREIGN", wcro: 10, sznx: 10, desc: "Full Ecosystem · WATU Africa · AI Oracle" },
  { key: "elite",     label: "SZN ELITE",     wcro: 15, sznx: 15, desc: "All Access · Sovereign Vigil · Law Library · CEREBRO Priority" },
];

function short(a) {
  return a ? `${a.slice(0, 8)}…${a.slice(-6)}` : "—";
}

// Tiny live-pool poller (DexScreener public API, no auth).
function useDexscreenerStats() {
  const [stats, setStats] = useState(null);
  useEffect(() => {
    let alive = true;
    const fetchStats = async () => {
      try {
        const r = await fetch(`https://api.dexscreener.com/latest/dex/pairs/cronos/${REGISTRY.szn_pool.addr}`);
        const d = await r.json();
        const p = d?.pair || (Array.isArray(d?.pairs) ? d.pairs[0] : null);
        if (!p || !alive) return;
        setStats({
          priceUsd: p.priceUsd,
          priceNative: p.priceNative,
          liquidityUsd: p.liquidity?.usd,
          fdv: p.fdv,
          h24Volume: p.volume?.h24,
          h24Change: p.priceChange?.h24,
          txns24:  (p.txns?.h24?.buys || 0) + (p.txns?.h24?.sells || 0),
        });
      } catch (_) { /* DexScreener optional */ }
    };
    fetchStats();
    const t = setInterval(fetchStats, 45000);
    return () => { alive = false; clearInterval(t); };
  }, []);
  return stats;
}

function CopyAddr({ addr, testid }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(addr).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    });
  };
  return (
    <button
      onClick={copy}
      className="inline-flex items-center gap-1.5 text-[11px] text-[#c9a84c] hover:text-[#FFD83D] transition-colors break-all font-mono"
      data-testid={testid}
      title="Copy full address"
    >
      <span className="break-all">{addr}</span>
      {copied ? (
        <Check size={11} className="text-[#00ff88] flex-shrink-0" />
      ) : (
        <Copy size={11} className="opacity-60 flex-shrink-0" />
      )}
    </button>
  );
}

export default function AdmiralsBridge() {
  const stats = useDexscreenerStats();
  const [tier, setTier] = useState(null);

  // Compute the VVS link — append a soft `exactAmount` if tier picked.
  const vvsLink = tier
    ? `${VVS_SWAP_URL}&exactAmount=${TIERS.find((t) => t.key === tier).wcro}&exactField=input`
    : VVS_SWAP_URL;

  return (
    <div
      className="min-h-screen bg-[#0a0a0f] text-[#e8e8f0] font-mono flex flex-col items-center"
      data-testid="admirals-bridge-page"
    >
      {/* ── HEADER ── */}
      <header className="w-full px-6 sm:px-10 py-5 border-b border-[#2a2a3a] bg-[#12121a] flex justify-between items-center flex-wrap gap-3">
        <div>
          <div className="text-base sm:text-lg text-[#c9a84c] tracking-[0.15em] font-bold flex items-center gap-2">
            <Anchor size={18} /> THE ADMIRAL'S BRIDGE
          </div>
          <div className="text-[10px] text-[#666680] tracking-[0.2em] mt-0.5">
            SSP SCEPTER PHOENIX GLOBAL · SZNX SOVEREIGN EXCHANGE · LIVE
          </div>
        </div>
        <div className="flex items-center gap-2 bg-[#00ff8814] border border-[#00ff8833] rounded-full px-3.5 py-1.5 text-[11px] text-[#00ff88]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00ff88] animate-pulse" />
          POOL ACTIVE · CRONOS · BLOCK {GENESIS_BLOCK.toLocaleString()}
        </div>
      </header>

      <main className="w-full max-w-[720px] px-4 sm:px-6 py-10 flex flex-col gap-5">
        {/* ── HERO STATEMENT ── */}
        <div className="rounded-xl border border-[#c9a84c]/30 bg-gradient-to-br from-[#1a1410] via-[#12121a] to-[#0a0a0f] p-6 sm:p-8">
          <div className="text-[11px] tracking-[0.3em] text-[#c9a84c] font-bold uppercase mb-2">
            ⚓ THE BRIDGE IS OPEN
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
            The seed is in the ground.<br />
            <span className="text-[#c9a84c]">The DEX is live on Cronos mainnet.</span>
          </h1>
          <p className="mt-3 text-[13px] text-[#a0a0b0] leading-relaxed">
            SZNX is paired with WCRO — not USDT. The peg is censorship-resistant, anchored to native chain energy. No bank. No permission asked.
          </p>
          <div className="mt-4 text-[10px] tracking-[0.25em] text-[#666680] uppercase flex flex-wrap gap-x-4 gap-y-1">
            <span>U.C.C. 1-308</span>
            <span>·</span>
            <span>ASCAP W:840182557 / P:610266095</span>
            <span>·</span>
            <span>WISE 4885</span>
          </div>
        </div>

        {/* ── LIVE POOL STATS (DexScreener) ── */}
        <div className="bg-[#12121a] border border-[#2a2a3a] rounded-xl p-6" data-testid="bridge-live-pool">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <div className="text-[11px] tracking-[0.25em] text-[#666680] uppercase">⬡ LIVE POOL · SZNX / WCRO</div>
            <a
              href={DEXSCREENER}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[10px] text-[#c9a84c] tracking-[0.2em] hover:text-[#FFD83D]"
              data-testid="bridge-dexscreener-link"
            >
              <Activity size={11} /> DexScreener <ExternalLink size={10} />
            </a>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <Stat label="Price (USD)" value={stats?.priceUsd ? `$${parseFloat(stats.priceUsd).toFixed(6)}` : "—"} testid="stat-price-usd" />
            <Stat label="Price (WCRO)" value={stats?.priceNative ? `${parseFloat(stats.priceNative).toFixed(4)}` : "1.0000"} testid="stat-price-wcro" />
            <Stat label="Liquidity" value={stats?.liquidityUsd ? `$${Math.round(stats.liquidityUsd).toLocaleString()}` : "$~"} testid="stat-liquidity" />
            <Stat label="24h Vol" value={stats?.h24Volume ? `$${Math.round(stats.h24Volume).toLocaleString()}` : "—"} testid="stat-volume" />
          </div>
          <div className="text-[10px] text-[#666680] leading-relaxed">
            Pool opened at <span className="text-[#c9a84c]">1 WCRO ≈ 1 SZNX</span>. Initial seed: 20 SZNX + 20 WCRO. Every drop deepens the ocean — the ratio holds, the price holds.
          </div>
          {stats?.h24Change !== undefined && (
            <div className={`mt-2 text-[11px] font-bold ${parseFloat(stats.h24Change) >= 0 ? "text-[#00ff88]" : "text-[#ff4455]"}`} data-testid="stat-h24-change">
              24h Δ: {parseFloat(stats.h24Change) >= 0 ? "+" : ""}{parseFloat(stats.h24Change).toFixed(2)}%
            </div>
          )}
        </div>

        {/* ── PRIMARY BUY CTA — VVS FINANCE ── */}
        <div className="bg-[#12121a] border border-[#c9a84c]/40 rounded-xl p-6" data-testid="bridge-buy-panel">
          <div className="text-[11px] tracking-[0.25em] text-[#666680] uppercase mb-4">⇄ ACQUIRE SZNX · LIVE RAIL</div>

          {/* Tier picker — sets exactAmount on the VVS link */}
          <div className="text-[10px] text-[#666680] uppercase tracking-widest mb-2">Pick a starting position (optional)</div>
          <div className="grid grid-cols-3 gap-2 mb-5">
            {TIERS.map((t) => {
              const active = tier === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => setTier(active ? null : t.key)}
                  className={`px-3 py-3 rounded-lg border text-left transition-colors ${
                    active
                      ? "border-[#00ff88] bg-[#00ff8814]"
                      : "border-[#2a2a3a] hover:border-[#c9a84c] hover:bg-[#c9a84c0a]"
                  }`}
                  data-testid={`bridge-tier-${t.key}`}
                >
                  <div className="text-[11px] text-[#e8e8f0] font-bold leading-tight">{t.label}</div>
                  <div className="text-[10px] text-[#c9a84c] mt-1 font-bold">{t.wcro} WCRO → {t.sznx} SZNX</div>
                  <div className="text-[9px] text-[#666680] mt-1 leading-tight">{t.desc}</div>
                </button>
              );
            })}
          </div>

          {/* Three external rails */}
          <a
            href={vvsLink}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full py-4 rounded-lg bg-gradient-to-br from-[#c9a84c] to-[#a0782a] text-black hover:opacity-90 transition-opacity text-[13px] tracking-[0.18em] font-bold text-center"
            data-testid="bridge-buy-vvs"
          >
            ⚡ BUY SZNX ON VVS FINANCE {tier ? `· ${TIERS.find((t) => t.key === tier).wcro} WCRO` : ""} →
          </a>
          <div className="mt-2 text-[10px] text-[#666680] text-center leading-relaxed">
            VVS Finance is the native Cronos DEX hosting the SZNX/WCRO pool. Connect any Cronos wallet (Crypto.com DeFi Wallet, Coinbase Wallet, WalletConnect) on the VVS side.
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4">
            <a
              href={DEXSCREENER}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3 rounded-lg border border-[#2a2a3a] hover:border-[#c9a84c] text-center text-[11px] tracking-widest text-[#e8e8f0] hover:text-[#c9a84c] transition-colors"
              data-testid="bridge-view-chart"
            >
              📊 VIEW CHART
            </a>
            <a
              href={CRONOSCAN_POOL}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3 rounded-lg border border-[#2a2a3a] hover:border-[#c9a84c] text-center text-[11px] tracking-widest text-[#e8e8f0] hover:text-[#c9a84c] transition-colors"
              data-testid="bridge-view-cronoscan"
            >
              🔍 VERIFY ON-CHAIN
            </a>
          </div>
        </div>

        {/* ── ETERNITY LOCK SEAL ── */}
        <div className="bg-[#12121a] border border-[#A855F7]/30 rounded-xl p-6" data-testid="bridge-eternity-lock">
          <div className="flex items-center justify-between mb-2">
            <div className="text-[11px] tracking-[0.25em] text-[#A855F7] uppercase font-bold flex items-center gap-2">
              <Lock size={12} /> SZN ETERNITY LOCK
            </div>
            <a
              href={CRONOSCAN_LOCK}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] text-[#666680] hover:text-[#c9a84c] inline-flex items-center gap-1"
            >
              Verify <ExternalLink size={10} />
            </a>
          </div>
          <div className="text-[13px] font-bold text-[#e8e8f0]">Locked until <span className="text-[#A855F7]">Year 2126</span></div>
          <div className="mt-1 text-[10px] text-[#666680]">The bridge cannot be burned. The liquidity is infrastructure. The market is open.</div>
          <div className="mt-3">
            <CopyAddr addr={REGISTRY.eternity_lock.addr} testid="lock-addr" />
          </div>
        </div>

        {/* ── SOVEREIGN CONTRACT REGISTRY ── */}
        <div className="bg-[#12121a] border border-[#2a2a3a] rounded-xl p-6" data-testid="bridge-registry">
          <div className="text-[11px] tracking-[0.25em] text-[#666680] mb-4 uppercase">⬛ SOVEREIGN CONTRACT REGISTRY · CRONOS</div>
          <div className="flex flex-col divide-y divide-[#2a2a3a]">
            {Object.entries(REGISTRY).map(([key, { label, addr }]) => (
              <div key={key} className="py-2.5 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 sm:gap-3">
                <div className="text-[11px] text-[#a0a0b0] tracking-widest uppercase whitespace-nowrap">{label}</div>
                <CopyAddr addr={addr} testid={`registry-${key}`} />
              </div>
            ))}
          </div>

          <div className="h-px bg-[#2a2a3a] my-4" />

          <div className="space-y-2">
            <Row label="GENESIS TX (CRONOS)">
              <a
                href={CRONOSCAN_TX}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] text-[#c9a84c] hover:text-[#FFD83D] font-mono break-all inline-flex items-center gap-1"
                data-testid="genesis-tx-link"
              >
                {short(GENESIS_TX)} <ExternalLink size={10} />
              </a>
            </Row>
            <Row label="GENESIS BLOCK">
              <span className="text-[11px] text-[#c9a84c] font-bold" data-testid="genesis-block">{GENESIS_BLOCK.toLocaleString()}</span>
            </Row>
            <Row label="SIGNAL BUY TX">
              <span className="text-[11px] text-[#00ff88] font-mono">{SIGNAL_BUY_TX}… ✓ first candle</span>
            </Row>
            <Row label="BRC-20 ANCHOR (BTC L1)">
              <span className="text-[11px] text-[#c9a84c] font-mono">{BRC20_TX} · block {BRC20_BLOCK.toLocaleString()}</span>
            </Row>
          </div>
        </div>

        {/* ── EXTERNAL VERIFIERS ── */}
        <div className="bg-[#12121a] border border-[#2a2a3a] rounded-xl p-6" data-testid="bridge-verifiers">
          <div className="text-[11px] tracking-[0.25em] text-[#666680] mb-4 uppercase">⬢ THREE VERIFICATIONS</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <a
              href={CRONOSCAN_POOL}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3 px-4 rounded-lg border border-[#2a2a3a] hover:border-[#c9a84c] transition-colors text-center"
              data-testid="verifier-cronoscan"
            >
              <div className="text-[10px] text-[#666680] tracking-widest uppercase">Vault Proof</div>
              <div className="text-[12px] text-[#c9a84c] font-bold mt-1">Cronoscan</div>
            </a>
            <a
              href={DEXSCREENER}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3 px-4 rounded-lg border border-[#2a2a3a] hover:border-[#c9a84c] transition-colors text-center"
              data-testid="verifier-dexscreener"
            >
              <div className="text-[10px] text-[#666680] tracking-widest uppercase">Chart Birth</div>
              <div className="text-[12px] text-[#c9a84c] font-bold mt-1">DexScreener</div>
            </a>
            <a
              href={GECKOTERMINAL}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3 px-4 rounded-lg border border-[#2a2a3a] hover:border-[#c9a84c] transition-colors text-center"
              data-testid="verifier-geckoterminal"
            >
              <div className="text-[10px] text-[#666680] tracking-widest uppercase">Aggregator</div>
              <div className="text-[12px] text-[#c9a84c] font-bold mt-1">GeckoTerminal</div>
            </a>
          </div>
        </div>

        {/* ── SOVEREIGN SEAL ── */}
        <div className="bg-[#12121a] border border-[#2a2a3a] rounded-xl p-6 text-center" data-testid="bridge-seal">
          <ShieldCheck size={28} className="mx-auto text-[#c9a84c] mb-2" />
          <div className="text-[11px] tracking-[0.3em] text-[#c9a84c] font-bold">AIN'T NO DOUBT</div>
          <div className="text-[11px] text-[#666680] tracking-widest mt-1">U.C.C. 1-308 · ALL RIGHTS RESERVED</div>
          <div className="text-[10px] text-[#666680] mt-3 leading-relaxed">
            W.A. Brown Express Non-Statutory Trust · Foreign Grantor Trust<br />
            SZNX — Certificate of Beneficial Interest · BRC-20 Anchor on BTC L1
          </div>
        </div>

        <Link
          to="/"
          className="text-center text-[11px] text-[#666680] hover:text-[#c9a84c] tracking-[0.2em] py-2"
          data-testid="bridge-back-home"
        >
          ← BACK TO LANDING
        </Link>
      </main>

      <footer className="mt-auto py-6 text-[11px] text-[#666680] tracking-[0.1em] text-center border-t border-[#2a2a3a] w-full">
        THE ADMIRAL'S BRIDGE · SSP SCEPTER PHOENIX GLOBAL<br />
        U.C.C. 1-308 · PRIVATE MEMBERSHIP ASSOCIATION
      </footer>
    </div>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex justify-between items-center text-[12px] gap-3">
      <span className="text-[#666680] text-[10px] tracking-widest uppercase whitespace-nowrap">{label}</span>
      <span className="text-right min-w-0">{children}</span>
    </div>
  );
}

function Stat({ label, value, testid }) {
  return (
    <div className="rounded-lg border border-[#2a2a3a] bg-black/40 px-3 py-2.5">
      <div className="text-[9px] text-[#666680] tracking-widest uppercase">{label}</div>
      <div className="text-[14px] text-[#c9a84c] font-bold mt-0.5 truncate" data-testid={testid}>{value}</div>
    </div>
  );
}
