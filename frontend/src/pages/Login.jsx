import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Navbar from "@/components/Navbar";
import { formatApiError, describeAxiosError, TOKEN_KEY } from "@/lib/api";
import { toast } from "sonner";

export default function Login() {
  const { login, guest } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [guestLoading, setGuestLoading] = useState(false);
  const [diag, setDiag] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setDiag("");
    setLoading(true);
    try {
      await login(email, password);
      toast.success("Welcome back, Suzerain.");
      nav("/dashboard");
    } catch (err) {
      const msg = describeAxiosError(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const tryGuest = async () => {
    setError("");
    setDiag("");
    setGuestLoading(true);
    try {
      await guest();
      toast.success("Gate opened. Welcome, citizen.");
      nav("/dashboard");
    } catch (err) {
      const msg = describeAxiosError(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setGuestLoading(false);
    }
  };

  const clearAndRetry = () => {
    try { localStorage.removeItem(TOKEN_KEY); } catch {}
    setError("");
    setDiag("");
    toast.info("Stale session cleared. Try signing in again.");
  };

  // Direct fetch self-test — bypasses axios entirely so the user can see
  // whether the actual network path to the backend is even reachable.
  const runDiagnostic = async () => {
    setDiag("Pinging backend...");
    // Use the SAME resolved backend the rest of the app uses — that way the
    // diagnostic actually tests the live API path (Worker-fronted on prod hosts).
    const base = (typeof window !== "undefined" && window.location?.origin) || "";
    const sovereign = ["suzerain.online", "www.suzerain.online", "thehustlerhaberdashery.com", "www.thehustlerhaberdashery.com"];
    const host = (typeof window !== "undefined" && window.location?.host) || "";
    const apiBase = sovereign.includes(host) ? base : (process.env.REACT_APP_BACKEND_URL || base);
    const url = `${apiBase}/health`;
    try {
      const r = await fetch(url, { method: "GET", cache: "no-store" });
      setDiag(`✓ Backend reachable · HTTP ${r.status} · ${url}`);
    } catch (e) {
      setDiag(`✗ Backend UNREACHABLE · ${url} · ${e?.message || e}. Check browser extensions (uBlock / Privacy Badger), VPN, or corporate firewall.`);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white">
      <Navbar />
      <div className="relative grid-bg">
        <div className="mx-auto max-w-md px-6 py-20">
          <div className="text-[11px] uppercase tracking-[0.3em] text-[#E50914] font-bold mb-3">Welcome back</div>
          <h1 className="font-display font-black text-4xl tracking-tighter mb-2">Sign In</h1>
          <p className="text-sm text-[#B3B3B3] mb-6">Pick up where you left off — or skip the gate.</p>

          {/* ONE-CLICK GUEST — top of the page so previews don't bounce */}
          <button
            onClick={tryGuest}
            disabled={guestLoading}
            className="w-full mb-5 h-12 rounded-md bg-[#F5C518] hover:bg-[#FFD83D] text-black text-sm font-mono uppercase tracking-widest font-black disabled:opacity-60 inline-flex items-center justify-center gap-2 transition-colors"
            data-testid="login-guest-btn"
          >
            {guestLoading ? "Opening the gate…" : "▸ Continue as Guest · No Signup"}
          </button>
          <div className="text-center text-[10px] font-mono uppercase tracking-widest text-zinc-600 mb-5">
            or sign in with email
          </div>

          <form onSubmit={submit} className="space-y-5 rounded-xl border border-white/10 bg-[#141414] p-8" data-testid="login-form">
            <div>
              <Label htmlFor="email" className="text-xs font-semibold text-[#B3B3B3]">Email</Label>
              <Input id="email" type="email" required value={email} onChange={(e)=>setEmail(e.target.value)}
                className="mt-2 bg-[#0A0A0A] border-white/10 rounded-md h-11 focus-visible:ring-[#29ABE2] focus-visible:ring-offset-0 focus-visible:border-[#29ABE2]"
                data-testid="login-email-input" />
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <Label htmlFor="password" className="text-xs font-semibold text-[#B3B3B3]">Password</Label>
                <Link to="/forgot-password" className="text-[11px] text-[#F5C518] hover:underline font-mono" data-testid="login-forgot-link">Forgot password?</Link>
              </div>
              <Input id="password" type="password" required value={password} onChange={(e)=>setPassword(e.target.value)}
                className="bg-[#0A0A0A] border-white/10 rounded-md h-11 focus-visible:ring-[#29ABE2] focus-visible:ring-offset-0 focus-visible:border-[#29ABE2]"
                data-testid="login-password-input" />
            </div>
            {error && (
              <div className="rounded-md border border-[#E50914]/40 bg-[#E50914]/10 px-3 py-2 text-xs text-[#FF9090]" data-testid="login-error">
                <div className="font-mono break-words">{error}</div>
                <div className="mt-2 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={clearAndRetry}
                    className="text-[10px] font-mono uppercase tracking-widest text-[#F5C518] hover:underline"
                    data-testid="login-clear-session-btn"
                  >▸ Clear session and retry</button>
                  <button
                    type="button"
                    onClick={runDiagnostic}
                    className="text-[10px] font-mono uppercase tracking-widest text-cyan-300 hover:underline"
                    data-testid="login-diagnostic-btn"
                  >▸ Run diagnostic</button>
                </div>
                {diag && (
                  <div className="mt-2 text-[10px] font-mono text-zinc-300 break-words" data-testid="login-diagnostic-result">{diag}</div>
                )}
              </div>
            )}
            <Button type="submit" disabled={loading}
              className="w-full bg-[#E50914] hover:bg-[#F40612] rounded-md h-11 font-bold"
              data-testid="login-submit-btn">
              {loading ? "Signing in..." : "Sign In"}
            </Button>
            <div className="text-center text-sm text-[#B3B3B3]">
              New here? <Link to="/register" className="text-[#29ABE2] hover:underline font-semibold" data-testid="login-register-link">Start a free trial →</Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
