import React, { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export default function ResetPassword() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [token, setToken] = useState(params.get("token") || "");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const t = params.get("token");
    if (t) setToken(t);
  }, [params]);

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 6) { toast.error("Password must be at least 6 characters"); return; }
    if (password !== confirm) { toast.error("Passwords don't match"); return; }
    if (!token) { toast.error("Missing recovery token"); return; }
    setLoading(true);
    try {
      const r = await api.post("/auth/reset-password", { token: token.trim(), new_password: password });
      toast.success("Password updated. Taking you to sign in.");
      setTimeout(() => nav("/login"), 1200);
      // Also clear any stale token
      try { localStorage.removeItem("flixx_access_token"); } catch {}
      void r;
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Couldn't reset password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white grid place-items-center px-4" data-testid="reset-password-page">
      <div className="w-full max-w-md">
        <Link to="/login" className="inline-flex items-center gap-2 text-white/60 hover:text-white font-mono text-xs uppercase tracking-widest mb-8" data-testid="reset-back-to-login">
          <ArrowLeft size={14} /> Back to Sign In
        </Link>

        <div className="border border-[#22C55E]/30 bg-gradient-to-br from-[#22C55E]/5 to-black rounded-xl p-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-full bg-[#22C55E]/15 border border-[#22C55E]/40 grid place-items-center">
              <ShieldCheck size={18} className="text-[#22C55E]" />
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.3em] text-[#22C55E] font-mono">New Seal</div>
              <h1 className="font-display font-black text-3xl tracking-tight">Reset Password</h1>
            </div>
          </div>
          <p className="text-sm text-[#B3B3B3] mb-6">Enter your new password. Token expires 60 minutes after issue.</p>

          <form onSubmit={submit} className="space-y-4">
            {!params.get("token") && (
              <label className="block">
                <span className="text-[10px] uppercase tracking-widest text-[#B3B3B3] font-mono block mb-2">Recovery token</span>
                <Input
                  type="text"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste the token you received"
                  required
                  data-testid="reset-token-input"
                  className="bg-black/60 border-white/15 font-mono text-xs"
                />
              </label>
            )}
            <label className="block">
              <span className="text-[10px] uppercase tracking-widest text-[#B3B3B3] font-mono block mb-2">New password · min 6 chars</span>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                data-testid="reset-password-input"
                className="bg-black/60 border-white/15"
              />
            </label>
            <label className="block">
              <span className="text-[10px] uppercase tracking-widest text-[#B3B3B3] font-mono block mb-2">Confirm new password</span>
              <Input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                data-testid="reset-confirm-input"
                className="bg-black/60 border-white/15"
              />
            </label>
            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 bg-[#22C55E] hover:bg-[#1ea851] text-black font-mono text-[11px] font-bold uppercase tracking-widest"
              data-testid="reset-submit-btn"
            >
              {loading ? "Setting new seal..." : "Set New Password"}
            </Button>
          </form>

          <div className="mt-8 pt-6 border-t border-white/10 text-[10px] font-mono text-white/40 uppercase tracking-[0.3em] text-center">
            DFX × SZNX/2674
          </div>
        </div>
      </div>
    </div>
  );
}
