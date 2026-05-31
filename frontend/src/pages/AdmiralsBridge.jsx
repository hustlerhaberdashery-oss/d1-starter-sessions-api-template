import React, { useEffect, useMemo, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDownUp, Settings, ExternalLink, Lock, X, Check, Loader2,
  Wallet, ChevronDown, Activity, Anchor, AlertTriangle,
} from "lucide-react";
import { BrowserProvider, Contract, parseUnits, formatUnits, MaxUint256 } from "ethers";
import RecentTrades from "@/components/RecentTrades";

/**
 * /admirals-bridge — REAL DEX dApp · Sovereign AMM execution.
 *
 * - Multi-wallet connect (any injected provider: Crypto.com DeFi Wallet,
 *   MetaMask, Coinbase Wallet, Trust, Rabby, etc.)
 * - Cronos mainnet (chainId 25). Auto-add + auto-switch.
 * - Token pair selector. Default CRO → SZNX.
 * - Live price quote via SZNRouter.getAmountsOut.
 * - Slippage tolerance (0.5% / 1% / custom).
 * - Min received + price impact + LP fee surfaced inline.
 * - Token approval for ERC-20 → ERC-20 paths.
 * - Real swap execution via SZNRouter.swapExact*ForTokens.
 * - Live pool stats overlay (DexScreener public API).
 *
 * Anchors: U.C.C. 1-308 · ASCAP W:840182557 / P:610266095 · LP locked 2126.
 */

// ── CRONOS CHAIN ────────────────────────────────────────────────────────────
const CRONOS = {
  chainId:       "0x19", // 25
  chainName:     "Cronos",
  nativeCurrency:{ name: "Cronos", symbol: "CRO", decimals: 18 },
  rpcUrls:       ["https://evm.cronos.org"],
  blockExplorerUrls: ["https://cronoscan.com"],
};

// ── SOVEREIGN REGISTRY ──────────────────────────────────────────────────────
const SZN_ROUTER = "0x16c6727775f759020106d361aFa26691b607b452";
const SZN_POOL   = "0xe2461b2Fd7a97c3947FE395Ebf2483Cf8B0027AF";
const WCRO       = "0x5C7F8A570d578ED84E63fdFA7b1eE72dEae1AE23"; // Cronos canonical WCRO
const ETERNITY_LOCK = "0xc780ad42D79561291Df0010217c1c3D5713a957B";

// ── TOKEN LIST (Cronos mainnet) ─────────────────────────────────────────────
const TOKENS = [
  { symbol: "CRO",  name: "Cronos",      address: "NATIVE",                                       decimals: 18, color: "#002D74", isNative: true },
  { symbol: "SZNX", name: "Suzerain",    address: "0x1d6C0448F3d9fE9B070eE9bfF3Ee0eebbfADEFF7",   decimals: 18, color: "#F5C518" },
  { symbol: "WCRO", name: "Wrapped CRO", address: WCRO,                                            decimals: 18, color: "#4488FF" },
  { symbol: "USDC", name: "USD Coin",    address: "0xc21223249CA28397B4B6541dfFaEcC539BfF0c59",   decimals: 6,  color: "#2775CA" },
  { symbol: "USDT", name: "Tether USD",  address: "0x66e428c3f67a68878562e79A0234c1F83c208770",   decimals: 6,  color: "#26A17B" },
];

// ── MINIMAL ABIs ────────────────────────────────────────────────────────────
const ROUTER_ABI = [
  "function getAmountsOut(uint amountIn, address[] path) view returns (uint[] amounts)",
  "function swapExactETHForTokens(uint amountOutMin, address[] path, address to, uint deadline) payable returns (uint[] amounts)",
  "function swapExactTokensForETH(uint amountIn, uint amountOutMin, address[] path, address to, uint deadline) returns (uint[] amounts)",
  "function swapExactTokensForTokens(uint amountIn, uint amountOutMin, address[] path, address to, uint deadline) returns (uint[] amounts)",
];
const ERC20_ABI = [
  "function balanceOf(address) view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
];

// ── HELPERS ─────────────────────────────────────────────────────────────────
function short(a) { return a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "—"; }
function fmt(v, dp = 4) { const n = Number(v); return Number.isFinite(n) ? n.toLocaleString(undefined, { maximumFractionDigits: dp }) : "—"; }
function makePath(fromTok, toTok) {
  // Native CRO ↔ ERC20 swaps go through WCRO under the hood.
  const f = fromTok.isNative ? WCRO : fromTok.address;
  const t = toTok.isNative   ? WCRO : toTok.address;
  if (f.toLowerCase() === t.toLowerCase()) return [];
  // For cross-pairs without a direct pool, route via WCRO.
  if (f === WCRO || t === WCRO) return [f, t];
  return [f, WCRO, t];
}

export default function AdmiralsBridge() {
  const [provider, setProvider]       = useState(null);
  const [signer, setSigner]           = useState(null);
  const [account, setAccount]         = useState(null);
  const [chainOk, setChainOk]         = useState(false);
  const [walletModal, setWalletModal] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pickerSide, setPickerSide]   = useState(null); // 'from' | 'to' | null

  const [fromToken, setFromToken]     = useState(TOKENS[0]); // CRO
  const [toToken,   setToToken]       = useState(TOKENS[1]); // SZNX
  const [fromAmount, setFromAmount]   = useState("");
  const [toAmount, setToAmount]       = useState("");
  const [slippage, setSlippage]       = useState(0.5);
  const [quoting, setQuoting]         = useState(false);
  const [quoteErr, setQuoteErr]       = useState(null);
  const [balances, setBalances]       = useState({});
  const [allowance, setAllowance]     = useState(0n);
  const [tx, setTx]                   = useState(null); // {hash, status}
  const [poolStats, setPoolStats]     = useState(null);

  // ── DETECT INJECTED WALLETS ────────────────────────────────────────────
  const injectedWallets = useMemo(() => {
    if (typeof window === "undefined" || !window.ethereum) return [];
    const eth = window.ethereum;
    const out = [];
    const push = (key, label, color, match) => {
      if (eth.providers?.length) {
        const p = eth.providers.find(match);
        if (p) out.push({ key, label, color, provider: p });
      } else if (match(eth)) {
        out.push({ key, label, color, provider: eth });
      }
    };
    push("metamask",  "MetaMask",            "#F6851B", (p) => p.isMetaMask && !p.isCoinbaseWallet && !p.isCryptoCom);
    push("coinbase",  "Coinbase Wallet",     "#0052FF", (p) => p.isCoinbaseWallet);
    push("cryptocom", "Crypto.com DeFi",     "#002D74", (p) => p.isCryptoCom || p.isDeFiWallet);
    push("trust",     "Trust Wallet",        "#3375BB", (p) => p.isTrust);
    push("rabby",     "Rabby",               "#7084FF", (p) => p.isRabby);
    // Always offer a generic "Browser Wallet" fallback if any injected provider exists and none matched.
    if (out.length === 0) out.push({ key: "injected", label: "Browser Wallet", color: "#F5C518", provider: eth });
    return out;
  }, []);

  // ── CHAIN GUARD ────────────────────────────────────────────────────────
  const ensureCronos = useCallback(async (raw) => {
    try {
      await raw.request({ method: "wallet_switchEthereumChain", params: [{ chainId: CRONOS.chainId }] });
      return true;
    } catch (e) {
      if (e?.code === 4902) {
        await raw.request({ method: "wallet_addEthereumChain", params: [CRONOS] });
        return true;
      }
      return false;
    }
  }, []);

  // ── CONNECT ────────────────────────────────────────────────────────────
  async function connectWith(wallet) {
    try {
      const raw = wallet.provider;
      const accounts = await raw.request({ method: "eth_requestAccounts" });
      const ok = await ensureCronos(raw);
      const browserProvider = new BrowserProvider(raw, "any");
      const s = await browserProvider.getSigner();
      setProvider(browserProvider);
      setSigner(s);
      setAccount(accounts[0]);
      setChainOk(ok);
      setWalletModal(false);
      // listeners
      raw.removeAllListeners?.("accountsChanged");
      raw.removeAllListeners?.("chainChanged");
      raw.on?.("accountsChanged", (a) => {
        if (!a.length) { setAccount(null); setSigner(null); setProvider(null); }
        else setAccount(a[0]);
      });
      raw.on?.("chainChanged", (cid) => setChainOk(cid?.toLowerCase() === CRONOS.chainId));
    } catch (e) {
      setQuoteErr(e?.shortMessage || e?.message || "Connection rejected");
    }
  }

  // ── BALANCES ───────────────────────────────────────────────────────────
  const refreshBalances = useCallback(async () => {
    if (!provider || !account) return;
    const next = {};
    for (const t of TOKENS) {
      try {
        if (t.isNative) {
          const bal = await provider.getBalance(account);
          next[t.symbol] = formatUnits(bal, 18);
        } else {
          const c = new Contract(t.address, ERC20_ABI, provider);
          const bal = await c.balanceOf(account);
          next[t.symbol] = formatUnits(bal, t.decimals);
        }
      } catch (_) { next[t.symbol] = "0"; }
    }
    setBalances(next);
  }, [provider, account]);

  useEffect(() => { refreshBalances(); }, [refreshBalances, tx?.status]);

  // ── DEXSCREENER LIVE POOL STATS ────────────────────────────────────────
  useEffect(() => {
    let alive = true;
    const fetchStats = async () => {
      try {
        const r = await fetch(`https://api.dexscreener.com/latest/dex/pairs/cronos/${SZN_POOL}`);
        const d = await r.json();
        const p = d?.pair || (Array.isArray(d?.pairs) ? d.pairs[0] : null);
        if (!p || !alive) return;
        setPoolStats({
          priceUsd:    p.priceUsd,
          priceNative: p.priceNative,
          liquidity:   p.liquidity?.usd,
          h24Volume:   p.volume?.h24,
          h24Change:   p.priceChange?.h24,
        });
      } catch (_) {}
    };
    fetchStats();
    const id = setInterval(fetchStats, 30000);
    return () => { alive = false; clearInterval(id); };
  }, []);

  // ── QUOTE ──────────────────────────────────────────────────────────────
  useEffect(() => {
    const amt = parseFloat(fromAmount);
    if (!amt || amt <= 0 || !provider || fromToken.symbol === toToken.symbol) {
      setToAmount("");
      setQuoteErr(null);
      return;
    }
    let cancelled = false;
    setQuoting(true);
    (async () => {
      try {
        const router = new Contract(SZN_ROUTER, ROUTER_ABI, provider);
        const path = makePath(fromToken, toToken);
        if (!path.length) throw new Error("Same token");
        const amountIn = parseUnits(fromAmount, fromToken.decimals);
        const amounts = await router.getAmountsOut(amountIn, path);
        if (cancelled) return;
        const out = formatUnits(amounts[amounts.length - 1], toToken.decimals);
        setToAmount(out);
        setQuoteErr(null);
      } catch (e) {
        if (!cancelled) {
          setToAmount("");
          setQuoteErr("No route / insufficient liquidity");
        }
      } finally {
        if (!cancelled) setQuoting(false);
      }
    })();
    return () => { cancelled = true; };
  }, [fromAmount, fromToken, toToken, provider]);

  // ── ALLOWANCE ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!signer || !account || fromToken.isNative) { setAllowance(MaxUint256); return; }
    (async () => {
      try {
        const c = new Contract(fromToken.address, ERC20_ABI, signer);
        const a = await c.allowance(account, SZN_ROUTER);
        setAllowance(a);
      } catch (_) { setAllowance(0n); }
    })();
  }, [signer, account, fromToken, tx?.status]);

  const needsApproval = useMemo(() => {
    if (fromToken.isNative) return false;
    const amt = parseFloat(fromAmount);
    if (!amt) return false;
    try {
      return allowance < parseUnits(fromAmount, fromToken.decimals);
    } catch { return false; }
  }, [allowance, fromAmount, fromToken]);

  // ── ACTIONS ────────────────────────────────────────────────────────────
  const flipTokens = () => {
    setFromToken(toToken);
    setToToken(fromToken);
    setFromAmount(toAmount || "");
    setToAmount("");
  };

  async function approve() {
    if (!signer) return;
    setTx({ status: "pending", action: "Approve" });
    try {
      const c = new Contract(fromToken.address, ERC20_ABI, signer);
      const r = await c.approve(SZN_ROUTER, MaxUint256);
      setTx({ hash: r.hash, status: "submitted", action: "Approve" });
      await r.wait();
      setTx({ hash: r.hash, status: "confirmed", action: "Approve" });
    } catch (e) {
      setTx({ status: "failed", action: "Approve", err: e?.shortMessage || e?.message });
    }
  }

  async function swap() {
    if (!signer || !toAmount) return;
    setTx({ status: "pending", action: "Swap" });
    try {
      const router  = new Contract(SZN_ROUTER, ROUTER_ABI, signer);
      const path    = makePath(fromToken, toToken);
      const amtIn   = parseUnits(fromAmount, fromToken.decimals);
      const minOut  = parseUnits(
        (parseFloat(toAmount) * (1 - slippage / 100)).toFixed(toToken.decimals),
        toToken.decimals
      );
      const deadline = BigInt(Math.floor(Date.now() / 1000) + 20 * 60);
      let r;
      if (fromToken.isNative) {
        r = await router.swapExactETHForTokens(minOut, path, account, deadline, { value: amtIn });
      } else if (toToken.isNative) {
        r = await router.swapExactTokensForETH(amtIn, minOut, path, account, deadline);
      } else {
        r = await router.swapExactTokensForTokens(amtIn, minOut, path, account, deadline);
      }
      setTx({ hash: r.hash, status: "submitted", action: "Swap" });
      await r.wait();
      setTx({ hash: r.hash, status: "confirmed", action: "Swap" });
      setFromAmount("");
      setToAmount("");
    } catch (e) {
      setTx({ status: "failed", action: "Swap", err: e?.shortMessage || e?.message || "Swap reverted" });
    }
  }

  // ── RATE LINE ──────────────────────────────────────────────────────────
  const rate = useMemo(() => {
    const a = parseFloat(fromAmount); const b = parseFloat(toAmount);
    if (!a || !b) return null;
    return b / a;
  }, [fromAmount, toAmount]);
  const minReceived = useMemo(() => {
    const b = parseFloat(toAmount); if (!b) return null;
    return b * (1 - slippage / 100);
  }, [toAmount, slippage]);
  const lpFee = useMemo(() => {
    const a = parseFloat(fromAmount); if (!a) return null;
    return a * 0.003;
  }, [fromAmount]);

  // ── CTA STATE ──────────────────────────────────────────────────────────
  const sameToken = fromToken.symbol === toToken.symbol;
  const ctaLabel  = !account ? "CONNECT WALLET"
                  : !chainOk ? "SWITCH TO CRONOS"
                  : sameToken ? "SELECT TOKENS"
                  : !fromAmount || parseFloat(fromAmount) <= 0 ? "ENTER AN AMOUNT"
                  : quoteErr ? "INSUFFICIENT LIQUIDITY"
                  : !toAmount ? "FETCHING QUOTE…"
                  : needsApproval ? `APPROVE ${fromToken.symbol}`
                  : tx?.status === "pending" || tx?.status === "submitted" ? `${tx.action.toUpperCase()}ING…`
                  : `SWAP ${fromToken.symbol} → ${toToken.symbol}`;
  const ctaDisabled = !account
                    ? false
                    : !chainOk
                    ? false
                    : sameToken || !fromAmount || !toAmount || !!quoteErr || tx?.status === "pending" || tx?.status === "submitted";
  const ctaAction = () => {
    if (!account) return setWalletModal(true);
    if (!chainOk) {
      const w = injectedWallets[0]; if (w) ensureCronos(w.provider).then(setChainOk);
      return;
    }
    if (needsApproval) return approve();
    return swap();
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-zinc-100 font-mono" data-testid="admirals-bridge-page">
      {/* ── HEADER ── */}
      <header className="border-b border-zinc-800 bg-black/80 backdrop-blur sticky top-0 z-30">
        <div className="max-w-[1200px] mx-auto px-5 py-3 flex items-center justify-between flex-wrap gap-3">
          <Link to="/" className="flex items-center gap-2" data-testid="bridge-logo">
            <Anchor size={18} className="text-[#F5C518]" />
            <div>
              <div className="text-sm font-bold tracking-[0.15em] text-[#F5C518]">FLIXX · SWAP</div>
              <div className="text-[9px] tracking-widest text-zinc-500">Sovereign DEX · Cronos · BFF Treasury</div>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[10px] text-emerald-400 tracking-widest" data-testid="bridge-chain-pill">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              {chainOk ? "CRONOS · LIVE" : "CRONOS"}
            </span>
            {account ? (
              <button
                onClick={() => setWalletModal(true)}
                className="inline-flex items-center gap-2 rounded-full bg-[#F5C518] text-black px-4 py-2 text-[11px] font-bold tracking-widest hover:bg-[#FFD83D]"
                data-testid="bridge-account-pill"
              >
                <Wallet size={12} />
                {short(account)}
              </button>
            ) : (
              <button
                onClick={() => setWalletModal(true)}
                className="inline-flex items-center gap-2 rounded-full bg-[#F5C518] text-black px-4 py-2 text-[11px] font-bold tracking-widest hover:bg-[#FFD83D]"
                data-testid="bridge-connect-btn"
              >
                <Wallet size={12} /> CONNECT WALLET
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-[1200px] mx-auto px-5 py-8 grid lg:grid-cols-[1fr_460px] gap-6 items-start">
        {/* ── LEFT · LIVE POOL + ACTION INFO ── */}
        <section className="space-y-4">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5" data-testid="pool-stats">
            <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
              <div>
                <div className="text-[10px] tracking-[0.3em] text-zinc-500 uppercase">Live Pool</div>
                <div className="text-lg font-bold">SZNX / WCRO <span className="text-zinc-500 text-xs">· Cronos</span></div>
              </div>
              <a href={`https://dexscreener.com/cronos/${SZN_POOL}`} target="_blank" rel="noopener noreferrer" className="text-[10px] text-[#F5C518] tracking-widest hover:text-[#FFD83D] inline-flex items-center gap-1.5" data-testid="pool-dexscreener-link">
                <Activity size={11} /> DEXSCREENER <ExternalLink size={10} />
              </a>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Stat label="Price USD"   value={poolStats?.priceUsd    ? `$${parseFloat(poolStats.priceUsd).toFixed(6)}` : "—"} />
              <Stat label="Price WCRO"  value={poolStats?.priceNative ? parseFloat(poolStats.priceNative).toFixed(4)    : "1.0000"} />
              <Stat label="Liquidity"   value={poolStats?.liquidity   ? `$${Math.round(poolStats.liquidity).toLocaleString()}` : "—"} />
              <Stat label="24h Volume"  value={poolStats?.h24Volume   ? `$${Math.round(poolStats.h24Volume).toLocaleString()}` : "—"} />
            </div>
            {poolStats?.h24Change !== undefined && (
              <div className={`mt-3 text-[11px] font-bold ${parseFloat(poolStats.h24Change) >= 0 ? "text-emerald-400" : "text-red-400"}`} data-testid="pool-24h-change">
                24h Δ: {parseFloat(poolStats.h24Change) >= 0 ? "+" : ""}{parseFloat(poolStats.h24Change).toFixed(2)}%
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[#A855F7]/30 bg-zinc-950/60 p-5" data-testid="bridge-eternity-lock">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="text-[10px] tracking-[0.3em] text-[#A855F7] font-bold uppercase inline-flex items-center gap-2">
                <Lock size={12} /> LP LOCKED · 2126
              </div>
              <a href={`https://cronoscan.com/address/${ETERNITY_LOCK}`} target="_blank" rel="noopener noreferrer" className="text-[10px] text-zinc-500 hover:text-[#F5C518] inline-flex items-center gap-1">
                Verify <ExternalLink size={10} />
              </a>
            </div>
            <div className="mt-2 text-[12px] text-zinc-400 leading-relaxed">
              The liquidity is infrastructure. EternityLock holds the pool until the year 2126.
              Pair is censorship-resistant — SZNX/WCRO, not USDT.
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-5">
            <div className="text-[10px] tracking-[0.3em] text-zinc-500 uppercase mb-3">Sovereign Anchors</div>
            <ul className="text-[12px] text-zinc-400 space-y-1.5 leading-relaxed">
              <li>· U.C.C. 1-308 · Reservation of Rights</li>
              <li>· ASCAP W:840182557 / P:610266095 · 164 works</li>
              <li>· W.A. Brown Express Non-Statutory Trust</li>
              <li>· Wise Correspondent 4885 · banking rail</li>
              <li>· BRC-20 anchor on BTC L1 · block 944,418</li>
            </ul>
          </div>
        </section>

        {/* ── RIGHT · SWAP CARD ── */}
        <section className="lg:sticky lg:top-[80px]">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 shadow-[0_0_60px_-20px_rgba(245,197,24,0.4)]" data-testid="swap-card">
            {/* Card header */}
            <div className="flex items-center justify-between px-5 pt-4 pb-2">
              <div className="text-sm font-bold tracking-widest text-zinc-200">SWAP</div>
              <button onClick={() => setSettingsOpen(true)} className="text-zinc-400 hover:text-[#F5C518] transition-colors" data-testid="swap-settings-btn" title="Slippage settings">
                <Settings size={16} />
              </button>
            </div>

            {/* From */}
            <div className="mx-5 mt-2 rounded-xl bg-black/60 border border-zinc-800 p-4">
              <div className="flex items-center justify-between text-[10px] text-zinc-500 tracking-widest uppercase mb-2">
                <span>From</span>
                {account && balances[fromToken.symbol] !== undefined && (
                  <button
                    onClick={() => setFromAmount(parseFloat(balances[fromToken.symbol]).toFixed(6))}
                    className="hover:text-[#F5C518]"
                    data-testid="swap-from-max"
                  >
                    Balance: {fmt(balances[fromToken.symbol], 4)} · MAX
                  </button>
                )}
              </div>
              <div className="flex items-center gap-3">
                <input
                  value={fromAmount}
                  onChange={(e) => setFromAmount(e.target.value.replace(/[^0-9.]/g, ""))}
                  inputMode="decimal"
                  placeholder="0.0"
                  className="flex-1 bg-transparent outline-none text-3xl font-bold tracking-tight text-white placeholder-zinc-700"
                  data-testid="swap-from-input"
                />
                <TokenPicker token={fromToken} onClick={() => setPickerSide("from")} testid="swap-from-token" />
              </div>
            </div>

            {/* Flip */}
            <div className="flex justify-center -my-2 relative z-10">
              <button
                onClick={flipTokens}
                className="w-9 h-9 rounded-lg bg-zinc-900 border-2 border-[#0a0a0f] flex items-center justify-center text-zinc-300 hover:text-[#F5C518] hover:bg-zinc-800 transition-colors"
                title="Flip tokens"
                data-testid="swap-flip"
              >
                <ArrowDownUp size={14} />
              </button>
            </div>

            {/* To */}
            <div className="mx-5 mt-0 rounded-xl bg-black/60 border border-zinc-800 p-4">
              <div className="flex items-center justify-between text-[10px] text-zinc-500 tracking-widest uppercase mb-2">
                <span>To</span>
                {account && balances[toToken.symbol] !== undefined && (
                  <span data-testid="swap-to-bal">Balance: {fmt(balances[toToken.symbol], 4)}</span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <input
                  value={quoting ? "…" : toAmount}
                  readOnly
                  placeholder="0.0"
                  className="flex-1 bg-transparent outline-none text-3xl font-bold tracking-tight text-white placeholder-zinc-700"
                  data-testid="swap-to-input"
                />
                <TokenPicker token={toToken} onClick={() => setPickerSide("to")} testid="swap-to-token" />
              </div>
            </div>

            {/* Rate / impact / min received / fee */}
            <div className="mx-5 mt-3 mb-2 text-[11px] text-zinc-400 space-y-1" data-testid="swap-details">
              {rate && (
                <Detail label="Rate"          value={`1 ${fromToken.symbol} = ${fmt(rate, 6)} ${toToken.symbol}`} />
              )}
              {minReceived !== null && (
                <Detail label="Min Received"  value={`${fmt(minReceived, 6)} ${toToken.symbol} · ${slippage}% slippage`} />
              )}
              {lpFee !== null && (
                <Detail label="LP Fee (0.3%)" value={`${fmt(lpFee, 6)} ${fromToken.symbol}`} />
              )}
              {quoteErr && (
                <div className="text-amber-400 text-[11px] inline-flex items-center gap-1.5" data-testid="swap-quote-err">
                  <AlertTriangle size={11} /> {quoteErr}
                </div>
              )}
            </div>

            {/* CTA */}
            <div className="px-5 pb-5">
              <button
                onClick={ctaAction}
                disabled={ctaDisabled}
                className="w-full h-14 rounded-xl bg-[#F5C518] hover:bg-[#FFD83D] disabled:bg-zinc-800 disabled:text-zinc-500 disabled:cursor-not-allowed text-black font-bold tracking-widest text-[13px] inline-flex items-center justify-center gap-2 transition-colors"
                data-testid="swap-cta"
              >
                {(tx?.status === "pending" || tx?.status === "submitted" || quoting) && <Loader2 size={14} className="animate-spin" />}
                {ctaLabel}
              </button>
            </div>

            {/* TX status */}
            {tx && (
              <div className="mx-5 mb-5 rounded-lg border border-zinc-800 bg-black/40 px-3 py-2 text-[11px]" data-testid="swap-tx-status">
                <div className="flex items-center justify-between gap-2">
                  <span className="tracking-widest text-zinc-500 uppercase">{tx.action} · {tx.status}</span>
                  {tx.hash && (
                    <a href={`https://cronoscan.com/tx/${tx.hash}`} target="_blank" rel="noopener noreferrer" className="text-[#F5C518] hover:text-[#FFD83D] inline-flex items-center gap-1">
                      {short(tx.hash)} <ExternalLink size={10} />
                    </a>
                  )}
                </div>
                {tx.err && <div className="mt-1 text-red-400">{tx.err}</div>}
              </div>
            )}
          </div>

          <div className="mt-3 text-center text-[10px] tracking-widest text-zinc-600">
            Settles directly on Cronos via SZNRouter <a href={`https://cronoscan.com/address/${SZN_ROUTER}`} target="_blank" rel="noopener noreferrer" className="text-zinc-400 hover:text-[#F5C518]">{short(SZN_ROUTER)}</a>
          </div>
        </section>

        {/* ── RECENT TRADES TABLE ── */}
        <section className="max-w-3xl mx-auto mt-8">
          <RecentTrades />
        </section>
      </main>

      {/* ── WALLET MODAL ── */}
      {walletModal && (
        <Modal onClose={() => setWalletModal(false)} testid="wallet-modal" title={account ? "Wallet" : "Connect Wallet"}>
          {account ? (
            <>
              <div className="rounded-xl border border-zinc-800 bg-black/50 p-4 mb-3">
                <div className="text-[10px] text-zinc-500 tracking-widest uppercase mb-1">Connected</div>
                <div className="text-[#F5C518] font-mono break-all text-sm">{account}</div>
              </div>
              <button
                onClick={() => { setAccount(null); setSigner(null); setProvider(null); setWalletModal(false); }}
                className="w-full py-3 rounded-xl border border-zinc-800 text-zinc-300 hover:border-red-500/50 hover:text-red-400 transition-colors text-[12px] tracking-widest font-bold"
                data-testid="wallet-disconnect"
              >
                DISCONNECT
              </button>
            </>
          ) : injectedWallets.length === 0 ? (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-[12px] text-amber-300 leading-relaxed">
              <AlertTriangle size={14} className="inline mr-1.5" />
              No browser wallet detected. Install Crypto.com DeFi Wallet, MetaMask, Coinbase Wallet, or Trust Wallet to continue. On mobile, open this page inside your wallet's built-in browser.
            </div>
          ) : (
            <div className="space-y-2">
              {injectedWallets.map((w) => (
                <button
                  key={w.key}
                  onClick={() => connectWith(w)}
                  className="w-full text-left px-4 py-3.5 rounded-xl border border-zinc-800 bg-black/60 hover:border-[#F5C518]/60 transition-colors flex items-center gap-3"
                  data-testid={`wallet-opt-${w.key}`}
                >
                  <span className="inline-block w-3 h-3 rounded-full" style={{ backgroundColor: w.color }} />
                  <div className="flex-1 text-[13px] font-bold">{w.label}</div>
                  <span className="text-[10px] text-zinc-500 tracking-widest">DETECTED</span>
                </button>
              ))}
              <div className="pt-3 text-[10px] text-zinc-500 leading-relaxed border-t border-zinc-800">
                Non-custodial · Keys never leave your device · We never see your seed phrase.
              </div>
            </div>
          )}
        </Modal>
      )}

      {/* ── TOKEN PICKER MODAL ── */}
      {pickerSide && (
        <Modal onClose={() => setPickerSide(null)} testid="token-picker-modal" title={`Select ${pickerSide === "from" ? "From" : "To"} Token`}>
          <div className="space-y-1.5">
            {TOKENS.map((t) => {
              const otherSide = pickerSide === "from" ? toToken : fromToken;
              const disabled  = t.symbol === otherSide.symbol;
              return (
                <button
                  key={t.symbol}
                  disabled={disabled}
                  onClick={() => {
                    if (pickerSide === "from") setFromToken(t); else setToToken(t);
                    setPickerSide(null);
                  }}
                  className="w-full text-left px-4 py-3 rounded-xl border border-zinc-800 bg-black/60 hover:border-[#F5C518]/60 transition-colors flex items-center gap-3 disabled:opacity-40 disabled:cursor-not-allowed"
                  data-testid={`token-opt-${t.symbol}`}
                >
                  <span className="inline-block w-3 h-3 rounded-full" style={{ backgroundColor: t.color }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-bold">{t.symbol}</div>
                    <div className="text-[10px] text-zinc-500 truncate">{t.name}</div>
                  </div>
                  {account && balances[t.symbol] && (
                    <div className="text-[11px] text-zinc-400 tabular-nums">{fmt(balances[t.symbol], 4)}</div>
                  )}
                </button>
              );
            })}
          </div>
        </Modal>
      )}

      {/* ── SETTINGS MODAL ── */}
      {settingsOpen && (
        <Modal onClose={() => setSettingsOpen(false)} testid="settings-modal" title="Swap Settings">
          <div className="text-[10px] text-zinc-500 tracking-widest uppercase mb-2">Slippage Tolerance</div>
          <div className="grid grid-cols-4 gap-2 mb-3">
            {[0.1, 0.5, 1, 3].map((s) => (
              <button
                key={s}
                onClick={() => setSlippage(s)}
                className={`py-2.5 rounded-lg border text-[12px] font-bold tracking-widest transition-colors ${slippage === s ? "border-[#F5C518] bg-[#F5C518]/10 text-[#F5C518]" : "border-zinc-800 text-zinc-400 hover:border-zinc-600"}`}
                data-testid={`slippage-${s}`}
              >
                {s}%
              </button>
            ))}
          </div>
          <input
            type="number"
            value={slippage}
            onChange={(e) => setSlippage(Math.max(0.05, Math.min(50, parseFloat(e.target.value) || 0.5)))}
            className="w-full px-3 py-2 rounded-lg bg-black/60 border border-zinc-800 text-[13px] text-zinc-200 outline-none focus:border-[#F5C518]"
            data-testid="slippage-custom"
            step="0.1"
            min="0.05"
            max="50"
          />
          <div className="text-[10px] text-zinc-600 mt-2 leading-relaxed">
            Higher slippage tolerance reduces failure risk but can lead to worse fills. AMM default is 0.5%.
          </div>
        </Modal>
      )}
    </div>
  );
}

// ── SUB-COMPONENTS ──────────────────────────────────────────────────────────
function TokenPicker({ token, onClick, testid }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-2 px-3 h-10 rounded-full bg-zinc-900 hover:bg-zinc-800 transition-colors border border-zinc-800"
      data-testid={testid}
    >
      <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: token.color }} />
      <span className="text-[12px] font-bold tracking-wide">{token.symbol}</span>
      <ChevronDown size={12} className="text-zinc-500" />
    </button>
  );
}

function Stat({ label, value }) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-black/40 px-3 py-2">
      <div className="text-[9px] text-zinc-500 tracking-widest uppercase">{label}</div>
      <div className="text-[14px] text-[#F5C518] font-bold mt-0.5 truncate">{value}</div>
    </div>
  );
}

function Detail({ label, value }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-zinc-500">{label}</span>
      <span className="text-zinc-200 truncate">{value}</span>
    </div>
  );
}

function Modal({ children, onClose, title, testid }) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm grid place-items-center px-4"
      onClick={onClose}
      data-testid={testid}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-2xl border border-[#F5C518]/25 bg-zinc-950 p-6"
      >
        <button onClick={onClose} className="absolute top-4 right-4 w-8 h-8 rounded-full bg-zinc-900 border border-zinc-800 grid place-items-center text-zinc-400 hover:text-white" aria-label="Close">
          <X size={14} />
        </button>
        <div className="text-[10px] tracking-[0.3em] text-[#F5C518] font-bold uppercase mb-3">{title}</div>
        {children}
      </div>
    </div>
  );
}
