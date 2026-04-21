import React, { useEffect, useState } from "react";
import { api, formatApiError } from "@/lib/api";
import { Wallet, Loader2, CheckCircle2, ExternalLink, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

/**
 * SovereignCheckout — one-click USDC-on-Base checkout via injected wallet.
 *
 * Flow:
 *   1. Detect window.ethereum (Coinbase Wallet / MetaMask / Rainbow-browser).
 *   2. Ensure the wallet is on Base Mainnet (chainId 8453 · 0x2105). If not,
 *      request `wallet_switchEthereumChain`; fall back to `wallet_addEthereumChain`.
 *   3. Build raw ERC-20 `transfer(address,uint256)` calldata for the USDC contract
 *      (selector 0xa9059cbb + padded treasury + padded amount in 6-decimal units).
 *   4. Call `eth_sendTransaction` → user approves in wallet → we get a tx hash.
 *   5. Submit the hash to `/api/base/verify-tx` which reads the on-chain receipt,
 *      confirms the Transfer→treasury log, and records it (credits LEDGER_OF_KALDUN).
 *   6. POST `/api/anorak/event { type: "shopify_purchase" }` → credits FAHRENHEIT_451.
 *
 * Props
 *   product       · { id, handle?, title, price? | priceUsdc? }   required
 *   treasury      · Base treasury address (0x…40)                 required
 *   onSuccess     · (tx_hash) => void                              optional
 */

const BASE_CHAIN_ID_HEX = "0x2105"; // 8453
const BASE_USDC_CONTRACT = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";
const TRANSFER_SELECTOR = "0xa9059cbb"; // keccak256("transfer(address,uint256)")[:4]

const padHex = (hex, bytes = 32) => hex.replace(/^0x/i, "").toLowerCase().padStart(bytes * 2, "0");

const parsePriceUsdc = (p) => {
  if (typeof p?.priceUsdc === "number") return p.priceUsdc;
  if (typeof p?.price === "number") return p.price;
  if (typeof p?.price === "string") {
    const m = p.price.match(/[\d.]+/);
    if (m) return Number(m[0]);
  }
  return null;
};

const encodeUsdcTransfer = (to, amountUsdc) => {
  // USDC has 6 decimals. Convert to integer units safely without float drift.
  const [whole, frac = ""] = String(amountUsdc).split(".");
  const fracPadded = (frac + "000000").slice(0, 6);
  const integer = BigInt(whole || "0") * 1000000n + BigInt(fracPadded || "0");
  const amountHex = integer.toString(16);
  return (
    TRANSFER_SELECTOR +
    padHex(to, 32) +
    padHex(amountHex, 32)
  );
};

export default function SovereignCheckout({ product, treasury, onSuccess }) {
  const [status, setStatus] = useState("IDLE"); // IDLE | SWITCHING | PENDING | CONFIRMING | SUCCESS | ERROR
  const [txHash, setTxHash] = useState(null);
  const [errMsg, setErrMsg] = useState("");
  const [hasWallet, setHasWallet] = useState(false);

  useEffect(() => {
    setHasWallet(typeof window !== "undefined" && !!window.ethereum);
  }, []);

  const price = parsePriceUsdc(product);

  const ensureBaseChain = async () => {
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: BASE_CHAIN_ID_HEX }],
      });
    } catch (e) {
      if (e?.code === 4902 || /unrecognized|not (been )?added/i.test(e?.message || "")) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: BASE_CHAIN_ID_HEX,
              chainName: "Base",
              nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
              rpcUrls: ["https://mainnet.base.org"],
              blockExplorerUrls: ["https://basescan.org"],
            },
          ],
        });
      } else {
        throw e;
      }
    }
  };

  const handleBasePay = async () => {
    setErrMsg("");
    if (!window.ethereum) {
      setErrMsg("No injected wallet detected. Install Coinbase Wallet or MetaMask.");
      return;
    }
    if (!treasury || !/^0x[a-fA-F0-9]{40}$/.test(treasury)) {
      setErrMsg("Treasury address unavailable. Refresh and retry.");
      return;
    }
    if (!price || price <= 0) {
      setErrMsg("Product price missing. Cannot build transfer.");
      return;
    }

    try {
      setStatus("SWITCHING");
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      const payer = accounts[0];
      await ensureBaseChain();

      setStatus("PENDING");
      const data = encodeUsdcTransfer(treasury, price);
      const hash = await window.ethereum.request({
        method: "eth_sendTransaction",
        params: [
          {
            from: payer,
            to: BASE_USDC_CONTRACT,
            value: "0x0",
            data,
          },
        ],
      });
      setTxHash(hash);
      toast.success("Signed · awaiting on-chain confirmation");

      // Poll-verify with light backoff (Base typically confirms in ~2s)
      setStatus("CONFIRMING");
      let verified = null;
      let lastErr = null;
      for (let i = 0; i < 10; i++) {
        await new Promise((r) => setTimeout(r, 2500));
        try {
          const { data: resp } = await api.post("/base/verify-tx", { tx_hash: hash });
          verified = resp;
          break;
        } catch (e) {
          lastErr = e;
          const s = e?.response?.status;
          // 404 = tx not mined yet → keep polling. Anything else = hard stop.
          if (s && s !== 404) break;
        }
      }
      if (!verified) {
        throw lastErr || new Error("Could not verify within the polling window.");
      }

      // Credit FAHRENHEIT_451 JADE progress
      try {
        await api.post("/anorak/event", {
          type: "shopify_purchase",
          reference: product?.handle || product?.id,
        });
      } catch {
        /* non-fatal */
      }
      window.dispatchEvent(new Event("anorak:refresh"));

      setStatus("SUCCESS");
      toast.success(`Payment secured · ${verified.amount} USDC on Base`);
      onSuccess?.(hash);
    } catch (e) {
      const msg =
        e?.response?.data?.detail
          ? formatApiError(e.response.data.detail)
          : e?.code === 4001
          ? "Transaction rejected in wallet"
          : e?.message || "Transaction failed";
      setErrMsg(msg);
      setStatus("ERROR");
    }
  };

  if (!hasWallet) {
    return (
      <div
        className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-[11px] font-mono text-amber-300/90 flex items-start gap-2"
        data-testid="sovereign-checkout-no-wallet"
      >
        <AlertTriangle size={14} className="mt-0.5 shrink-0" />
        <div>
          No injected wallet detected. Install{" "}
          <a href="https://www.coinbase.com/wallet" target="_blank" rel="noreferrer" className="underline">
            Coinbase Wallet
          </a>{" "}
          or{" "}
          <a href="https://metamask.io/download" target="_blank" rel="noreferrer" className="underline">
            MetaMask
          </a>{" "}
          to pay with one click, or use the manual tx-hash verify flow below.
        </div>
      </div>
    );
  }

  if (status === "SUCCESS") {
    return (
      <div
        className="rounded-lg border border-emerald-500/50 bg-emerald-900/20 p-5 text-center"
        data-testid="sovereign-checkout-success"
      >
        <CheckCircle2 size={28} className="mx-auto text-emerald-400 mb-2" />
        <div className="font-display font-black text-lg text-emerald-300 tracking-widest">
          PAYMENT SECURED ON BASE
        </div>
        <div className="mt-2 text-[11px] font-mono text-white/70 break-all">
          tx · {(txHash || "").slice(0, 10)}…{(txHash || "").slice(-8)}
        </div>
        {txHash && (
          <a
            href={`https://basescan.org/tx/${txHash}`}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-300 hover:text-emerald-200 underline"
          >
            <ExternalLink size={12} /> View on BaseScan
          </a>
        )}
      </div>
    );
  }

  const label =
    status === "SWITCHING"
      ? "Requesting wallet…"
      : status === "PENDING"
      ? "Sign in wallet…"
      : status === "CONFIRMING"
      ? "Confirming on Base…"
      : `Pay ${price ?? "—"} USDC · 1-click`;

  return (
    <div className="space-y-2" data-testid="sovereign-checkout">
      <button
        type="button"
        onClick={handleBasePay}
        disabled={status !== "IDLE" && status !== "ERROR"}
        aria-label={`Pay ${price ?? ""} USDC on Base Mainnet with injected wallet`}
        className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-gradient-to-r from-[#0052FF] to-[#0038B8] hover:from-[#1A6CFF] hover:to-[#0042C8] text-white font-mono uppercase tracking-[0.15em] text-xs transition disabled:opacity-70 disabled:cursor-wait relative overflow-hidden"
        data-testid="sovereign-checkout-pay"
      >
        {status === "IDLE" || status === "ERROR" ? (
          <Wallet size={14} />
        ) : (
          <Loader2 size={14} className="animate-spin" />
        )}
        <span>{label}</span>
        <div className="absolute top-0 right-0 bg-[#4D8BFF] w-1.5 h-1.5 rounded-bl-full" aria-hidden />
      </button>
      {status === "ERROR" && errMsg && (
        <div
          className="text-[10px] font-mono text-red-400 leading-relaxed"
          data-testid="sovereign-checkout-error"
        >
          {errMsg}
        </div>
      )}
      {status === "CONFIRMING" && txHash && (
        <div className="text-[10px] font-mono text-white/50 break-all">
          Awaiting receipt for {txHash.slice(0, 12)}…
        </div>
      )}
    </div>
  );
}
