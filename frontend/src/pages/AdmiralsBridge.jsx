import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";

/**
 * /admirals-bridge — Faithful React port of the founder's
 * "Admiral's Bridge" HTML/JS swap spec.
 *
 * Stack:
 *  - MetaMask (window.ethereum) direct integration — no WalletConnect lib
 *  - Cronos Chain (id 25 / 0x19) add + switch
 *  - Direct treasury wallet transfer (eth_sendTransaction)
 *  - Ghost Node verification at GHOST_NODE/verify-payment
 *  - Tier auto-fill (50 / 100 / 150 SZN @ 1 CRO = 10 SZN)
 *
 * ⚠️ KNOWN CONFIG GAPS (drill mode until founder fixes):
 *  1. TREASURY_WALLET is a Solana address (base58, 44 chars). EVM
 *     transactions WILL be rejected by MetaMask. Replace with a
 *     0x… Cronos address before going live.
 *  2. SZN_TOKEN_ADDR is still a placeholder; SZN balance reads
 *     will not work until a real ERC-20 contract is wired in.
 */

// ── CONFIG ──────────────────────────────────────────────────────────────────
const CRONOS_CHAIN_ID = "0x19"; // 25 — Cronos Mainnet EVM
const CRONOS_RPC      = "https://evm.cronos.org";
const CRONOS_NAME     = "Cronos";
const CRONOS_SYMBOL   = "CRO";
const CRONOS_EXPLORER = "https://cronoscan.com";
// SZN ERC-20 contract (founder-provided · settles on Cronos)
const SZN_TOKEN_ADDR  = "0x53082F1083c0Ce7a5e313098A52917bC54737d97";
// Founder treasury wallets:
//   · Cronos Mainnet EVM  → primary swap destination
//   · Cronos zkEVM        → kept as alternate route (chain id 388 / 0x184)
const TREASURY_WALLET       = "0xA8eE7348E0A3067f0959845EC52486641477f26d";
const TREASURY_WALLET_ZKEVM = "0x572C4D4297Ba92Ec511123a635A7E720957c5DD8";
const SZN_RATE        = 10; // 1 CRO = 10 SZN
const GHOST_NODE      = "https://szn-ghost-node.suzerainworkersdev.workers.dev";

const TIERS = [
  { key: "citizen",   label: "SZN CITIZEN",   cro: 5,  szn: 50,  desc: "FLIXX ENGINE · Watch-to-Earn · Basic Access" },
  { key: "sovereign", label: "SZN SOVEREIGN", cro: 10, szn: 100, desc: "Full Ecosystem · WATU Africa · AI Oracle · Payment Requests" },
  { key: "elite",     label: "SZN ELITE",     cro: 15, szn: 150, desc: "All Access · Sovereign Vigil · Law Library · Priority CEREBRO" },
];

function shortAddr(a) {
  return a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "—";
}

// Solana addresses are base58 ~32–44 chars (no 0x). EVM is 0x + 40 hex chars.
function isEvmAddress(a) {
  return typeof a === "string" && /^0x[a-fA-F0-9]{40}$/.test(a);
}

export default function AdmiralsBridge() {
  const [connected, setConnected]     = useState(null);
  const [croBalance, setCroBalance]   = useState("—");
  const [memberStatus, setMemberStatus] = useState("—");
  const [croInput, setCroInput]       = useState("");
  const [activeTier, setActiveTier]   = useState(null);
  const [submitting, setSubmitting]   = useState(false);
  const [logLines, setLogLines]       = useState([
    { ts: new Date().toLocaleTimeString(), type: "info", msg: "// Awaiting wallet connection..." },
  ]);

  const log = useCallback((msg, type = "info") => {
    setLogLines((prev) => [
      { ts: new Date().toLocaleTimeString(), type, msg },
      ...prev,
    ].slice(0, 30));
  }, []);

  const sznOutput = (parseFloat(croInput) || 0) * SZN_RATE;

  // ── METAMASK GUARD ───────────────────────────────────────────────────────
  const hasMM = typeof window !== "undefined" && !!window.ethereum;

  // ── REFRESH BALANCES ─────────────────────────────────────────────────────
  const refreshBalances = useCallback(async (addr) => {
    const a = addr || connected;
    if (!a || !window.ethereum) return;
    try {
      const balHex = await window.ethereum.request({
        method: "eth_getBalance",
        params: [a, "latest"],
      });
      const cro = (parseInt(balHex, 16) / 1e18).toFixed(4);
      setCroBalance(`${cro} CRO`);
    } catch (_) { /* optional */ }
    try {
      const r = await fetch(`${GHOST_NODE}/status?user=${a}`);
      const d = await r.json();
      setMemberStatus(d.access === "GRANTED" ? "ACTIVE MEMBER ✓" : "NOT A MEMBER YET");
    } catch (_) { /* Ghost Node optional */ }
  }, [connected]);

  // ── ADD CRONOS ───────────────────────────────────────────────────────────
  async function addCronosNetwork() {
    if (!hasMM) return log("MetaMask not detected. Install MetaMask to continue.", "error");
    try {
      await window.ethereum.request({
        method: "wallet_addEthereumChain",
        params: [{
          chainId: CRONOS_CHAIN_ID,
          chainName: CRONOS_NAME,
          nativeCurrency: { name: "Cronos", symbol: CRONOS_SYMBOL, decimals: 18 },
          rpcUrls: [CRONOS_RPC],
          blockExplorerUrls: [CRONOS_EXPLORER],
        }],
      });
      log("Cronos Chain added to MetaMask.", "success");
    } catch (e) {
      log(`Chain add failed: ${e.message}`, "error");
    }
  }

  async function switchToCronos() {
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: CRONOS_CHAIN_ID }],
      });
    } catch (e) {
      if (e.code === 4902) await addCronosNetwork();
    }
  }

  // ── CONNECT ──────────────────────────────────────────────────────────────
  async function connectWallet() {
    if (!hasMM) return log("MetaMask not detected. Install MetaMask to continue.", "error");
    try {
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      const addr = accounts[0];
      setConnected(addr);
      await switchToCronos();
      await refreshBalances(addr);
      log(`Wallet connected: ${addr}`, "success");
    } catch (e) {
      log(`Connection failed: ${e.message}`, "error");
    }
  }

  // ── EXECUTE SWAP ─────────────────────────────────────────────────────────
  async function executeSwap() {
    if (!connected) return log("Connect wallet first.", "error");
    const cro = parseFloat(croInput);
    if (!cro || cro <= 0) return log("Enter a CRO amount.", "error");

    // Pre-flight: guard against the Solana address bug
    if (!isEvmAddress(TREASURY_WALLET)) {
      log("ABORT — Treasury wallet is not an EVM address. Replace TREASURY_WALLET with a 0x… Cronos address before swapping.", "error");
      return;
    }

    setSubmitting(true);
    log("Submitting transaction...", "info");
    try {
      const valueHex = "0x" + Math.floor(cro * 1e18).toString(16);
      const txHash = await window.ethereum.request({
        method: "eth_sendTransaction",
        params: [{
          from: connected,
          to:   TREASURY_WALLET,
          value: valueHex,
          gas:  "0x5208",
        }],
      });
      log(`TX submitted: ${txHash}`, "success");
      log("Verifying on Ghost Node...", "info");
      await verifyPayment(txHash, connected);
    } catch (e) {
      log(`Transaction failed: ${e.message}`, "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function verifyPayment(signature, userId) {
    try {
      const r = await fetch(`${GHOST_NODE}/verify-payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signature, user_id: userId, tier: activeTier ? `szn_${activeTier}` : "szn_citizen" }),
      });
      const d = await r.json();
      if (d.status === "SUCCESS") {
        log("ACCESS GRANTED — Welcome to the Sovereign Stack.", "success");
        await refreshBalances();
      } else {
        log("Verification pending. TX may take 30–60s to confirm.", "info");
      }
    } catch (_) {
      log("Ghost Node unreachable. Retry verification in 60s.", "error");
    }
  }

  // ── TIER PICK ────────────────────────────────────────────────────────────
  function pickTier(t) {
    setActiveTier(t.key);
    setCroInput(String(t.cro));
    log(`Tier selected: ${t.label} — ${t.cro} CRO → ${t.szn} SZN`, "info");
  }

  // ── AUTO-RECONNECT ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!hasMM) return;
    let alive = true;
    window.ethereum.request({ method: "eth_accounts" }).then((accounts) => {
      if (!alive || !accounts.length) return;
      setConnected(accounts[0]);
      refreshBalances(accounts[0]);
    }).catch(() => {});
    const onAcct = (accounts) => {
      if (accounts.length) {
        setConnected(accounts[0]);
        refreshBalances(accounts[0]);
      } else {
        setConnected(null);
        setCroBalance("—");
        setMemberStatus("—");
      }
    };
    window.ethereum.on?.("accountsChanged", onAcct);
    return () => {
      alive = false;
      window.ethereum.removeListener?.("accountsChanged", onAcct);
    };
  }, [hasMM, refreshBalances]);

  const treasuryWarn = !isEvmAddress(TREASURY_WALLET);
  const tokenWarn    = !isEvmAddress(SZN_TOKEN_ADDR);

  return (
    <div
      className="min-h-screen bg-[#0a0a0f] text-[#e8e8f0] font-mono flex flex-col items-center"
      data-testid="admirals-bridge-page"
    >
      {/* ── HEADER ── */}
      <header className="w-full px-6 sm:px-10 py-5 border-b border-[#2a2a3a] bg-[#12121a] flex justify-between items-center">
        <div>
          <div className="text-base sm:text-lg text-[#c9a84c] tracking-[0.15em] font-bold">
            ⚓ THE ADMIRAL'S BRIDGE
          </div>
          <div className="text-[10px] text-[#666680] tracking-[0.2em] mt-0.5">
            SSP SCEPTER PHOENIX GLOBAL · SZN SOVEREIGN EXCHANGE
          </div>
        </div>
        <div className="flex items-center gap-2 bg-[#00ff8814] border border-[#00ff8833] rounded-full px-3.5 py-1.5 text-[11px] text-[#00ff88]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00ff88] animate-pulse" />
          CRONOS CHAIN
        </div>
      </header>

      <main className="w-full max-w-[520px] px-4 sm:px-5 py-10 flex flex-col gap-5">
        {/* ⚠️ CONFIG WARNINGS */}
        {(treasuryWarn || tokenWarn) && (
          <div
            className="bg-[#ff445515] border border-[#ff445555] rounded-xl p-4 text-[11px] leading-relaxed"
            data-testid="bridge-config-warning"
          >
            <div className="text-[#ff4455] font-bold tracking-[0.2em] mb-2">
              ⚠ DRILL MODE · CONFIG GAPS
            </div>
            {treasuryWarn && (
              <div className="text-[#e8e8f0] mb-1.5">
                <span className="text-[#ff4455]">▸</span> Treasury wallet is not an EVM address.
                Swaps will abort until <code className="text-[#c9a84c]">TREASURY_WALLET</code> is replaced with a <code>0x…</code> Cronos address.
              </div>
            )}
            {tokenWarn && (
              <div className="text-[#e8e8f0]">
                <span className="text-[#ff4455]">▸</span> <code className="text-[#c9a84c]">SZN_TOKEN_ADDR</code> is still a placeholder. SZN balance reads will not return real data.
              </div>
            )}
          </div>
        )}

        {/* ── WALLET PANEL ── */}
        <div className="bg-[#12121a] border border-[#2a2a3a] rounded-xl p-6">
          <div className="text-[11px] tracking-[0.25em] text-[#666680] mb-4 uppercase">⬡ WALLET STATUS</div>
          <div className="flex flex-col gap-3">
            <Row label="CONNECTION">
              <span
                className={`font-bold ${connected ? "text-[#00ff88]" : "text-[#ff4455]"}`}
                data-testid="bridge-conn-status"
              >
                {connected ? "CONNECTED" : "DISCONNECTED"}
              </span>
            </Row>
            <Row label="ADDRESS">
              <span className="text-[#c9a84c] font-bold" data-testid="bridge-wallet-addr">
                {shortAddr(connected)}
              </span>
            </Row>
            <Row label="CRO BALANCE">
              <span className="text-[#c9a84c] font-bold" data-testid="bridge-cro-balance">
                {croBalance}
              </span>
            </Row>
            <Row label="SZN BALANCE">
              <span className="text-[#c9a84c] font-bold" data-testid="bridge-szn-status">
                {memberStatus}
              </span>
            </Row>
          </div>
          <div className="h-px bg-[#2a2a3a] my-4" />
          <button
            onClick={addCronosNetwork}
            className="w-full py-3.5 rounded-lg bg-transparent border border-[#0064ff66] text-[#4488ff] hover:bg-[#0064ff19] transition-colors text-[13px] tracking-[0.15em] font-bold mb-2.5"
            data-testid="bridge-add-cronos"
          >
            + ADD CRONOS CHAIN TO METAMASK
          </button>
          <button
            onClick={connectWallet}
            className="w-full py-4 rounded-lg bg-gradient-to-br from-[#c9a84c] to-[#a0782a] text-black hover:opacity-85 transition-opacity text-[13px] tracking-[0.15em] font-bold"
            data-testid="bridge-connect-btn"
          >
            {connected ? "WALLET CONNECTED" : "CONNECT WALLET"}
          </button>
          {!hasMM && (
            <div className="mt-2 text-[10px] text-[#ff4455] text-center" data-testid="bridge-no-mm">
              MetaMask not detected. Install MetaMask to continue.
            </div>
          )}
        </div>

        {/* ── SWAP PANEL ── */}
        <div className="bg-[#12121a] border border-[#2a2a3a] rounded-xl p-6">
          <div className="text-[11px] tracking-[0.25em] text-[#666680] mb-4 uppercase">⇄ ACQUIRE SZN TOKEN</div>

          {/* You Pay */}
          <div className="bg-white/[0.03] border border-[#2a2a3a] rounded-lg p-4 mb-2">
            <div className="text-[10px] text-[#666680] tracking-[0.15em] mb-2.5">YOU PAY</div>
            <div className="flex items-center gap-3">
              <input
                type="number"
                value={croInput}
                onChange={(e) => setCroInput(e.target.value)}
                placeholder="0.0"
                inputMode="decimal"
                className="flex-1 bg-transparent outline-none text-2xl font-mono text-[#e8e8f0]"
                data-testid="bridge-cro-input"
              />
              <span className="bg-[#0064ff19] border border-[#0064ff4d] rounded-full px-3.5 py-1.5 text-[12px] text-[#4488ff] font-bold whitespace-nowrap">
                CRO
              </span>
            </div>
            <div className="flex justify-between text-[11px] text-[#666680] mt-2">
              <span>Cronos</span>
              <span>Balance: <span className="text-[#e8e8f0]">{croBalance}</span></span>
            </div>
          </div>

          <div className="text-center text-[#c9a84c] opacity-60 my-1">↓</div>

          {/* You Receive */}
          <div className="bg-white/[0.03] border border-[#2a2a3a] rounded-lg p-4 mb-3">
            <div className="text-[10px] text-[#666680] tracking-[0.15em] mb-2.5">YOU RECEIVE</div>
            <div className="flex items-center gap-3">
              <input
                type="number"
                value={sznOutput || ""}
                placeholder="0.0"
                readOnly
                className="flex-1 bg-transparent outline-none text-2xl font-mono text-[#e8e8f0]"
                data-testid="bridge-szn-output"
              />
              <span className="bg-[#c9a84c26] border border-[#c9a84c4d] rounded-full px-3.5 py-1.5 text-[12px] text-[#c9a84c] font-bold whitespace-nowrap">
                SZN
              </span>
            </div>
            <div className="text-right text-[11px] text-[#666680] mt-1">
              Rate: 1 CRO = {SZN_RATE} SZN
            </div>
          </div>

          <button
            onClick={executeSwap}
            disabled={!connected || submitting}
            className="w-full py-4 rounded-lg bg-gradient-to-br from-[#00ff88] to-[#00bb66] text-black hover:opacity-85 transition-opacity text-[13px] tracking-[0.15em] font-bold disabled:bg-[#2a2a3a] disabled:from-[#2a2a3a] disabled:to-[#2a2a3a] disabled:text-[#666680] disabled:cursor-not-allowed"
            data-testid="bridge-swap-btn"
          >
            {submitting
              ? "PROCESSING..."
              : connected
              ? "ACQUIRE SZN"
              : "CONNECT WALLET TO SWAP"}
          </button>

          <div className="h-px bg-[#2a2a3a] my-3.5" />
          <div
            className="text-[11px] leading-relaxed min-h-[40px]"
            data-testid="bridge-tx-log"
          >
            {logLines.map((l, i) => (
              <div
                key={i}
                className={
                  l.type === "success"
                    ? "text-[#00ff88]"
                    : l.type === "error"
                    ? "text-[#ff4455]"
                    : "text-[#c9a84c]"
                }
              >
                [{l.ts}] {l.msg}
              </div>
            ))}
          </div>
        </div>

        {/* ── TIERS ── */}
        <div className="bg-[#12121a] border border-[#2a2a3a] rounded-xl p-6">
          <div className="text-[11px] tracking-[0.25em] text-[#666680] mb-4 uppercase">⬛ MEMBERSHIP TIERS — SELECT TO AUTO-FILL</div>
          <div className="flex flex-col gap-2.5">
            {TIERS.map((t) => {
              const isActive = activeTier === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => pickTier(t)}
                  className={`flex justify-between items-center px-4 py-3.5 rounded-lg border bg-white/[0.02] transition-colors text-left ${
                    isActive
                      ? "border-[#00ff88] bg-[#00ff8814]"
                      : "border-[#2a2a3a] hover:border-[#c9a84c] hover:bg-[#c9a84c0d]"
                  }`}
                  data-testid={`bridge-tier-${t.key}`}
                >
                  <div className="min-w-0">
                    <div className="text-[13px] text-[#e8e8f0]">{t.label}</div>
                    <div className="text-[10px] text-[#666680] mt-0.5">{t.desc}</div>
                  </div>
                  <div className="text-[13px] text-[#c9a84c] whitespace-nowrap ml-3">
                    {t.szn} SZN
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── TREASURY INFO ── */}
        <div className="bg-[#12121a] border border-[#2a2a3a] rounded-xl p-6">
          <div className="text-[11px] tracking-[0.25em] text-[#666680] mb-4 uppercase">⬡ SOVEREIGN TREASURY</div>

          <div className="text-[10px] text-[#666680] mb-1 tracking-widest">TREASURY · CRONOS MAINNET</div>
          <div
            className="text-[11px] text-[#c9a84c] break-all leading-relaxed mb-3"
            data-testid="bridge-treasury-addr"
          >
            {TREASURY_WALLET}
          </div>

          <div className="text-[10px] text-[#666680] mb-1 tracking-widest">TREASURY · CRONOS zkEVM</div>
          <div
            className="text-[11px] text-[#c9a84c] break-all leading-relaxed mb-3"
            data-testid="bridge-treasury-zkevm"
          >
            {TREASURY_WALLET_ZKEVM}
          </div>

          <div className="text-[10px] text-[#666680] mb-1 tracking-widest">SZN ERC-20 CONTRACT</div>
          <div
            className="text-[11px] text-[#c9a84c] break-all leading-relaxed"
            data-testid="bridge-szn-contract"
          >
            {SZN_TOKEN_ADDR}
          </div>

          <div className="h-px bg-[#2a2a3a] my-3.5" />
          <Row label="TOKEN">
            <span className="text-[11px] text-[#c9a84c] font-bold">SZN — Certificate of Beneficial Interest</span>
          </Row>
          <div className="h-1" />
          <Row label="TRUST">
            <span className="text-[11px] text-[#c9a84c] font-bold">W.A. Brown Express Non-Statutory Trust</span>
          </Row>
          <div className="h-1" />
          <Row label="DECLARATION">
            <span className="text-[11px] text-[#c9a84c] font-bold">U.C.C. 1-308</span>
          </Row>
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
        U.C.C. 1-308 · ALL RIGHTS RESERVED · PRIVATE MEMBERSHIP ASSOCIATION
      </footer>
    </div>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex justify-between items-center text-[13px]">
      <span className="text-[#666680] text-[12px]">{label}</span>
      <span>{children}</span>
    </div>
  );
}
