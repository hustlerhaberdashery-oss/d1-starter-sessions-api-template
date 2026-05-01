import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { ArrowLeft, KeyRound } from "lucide-react";

export default function ForgotPassword() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      const r = await api.post("/auth/forgot-password", { email: email.trim() });
      setResult(r.data);
      toast.success("Recovery token issued");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Couldn't issue recovery token");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white grid place-items-center px-4" data-testid="forgot-password-page">
      <div className="w-full max-w-md">
        <Link to="/login" className="inline-flex items-center gap-2 text-white/60 hover:text-white font-mono text-xs uppercase tracking-widest mb-8" data-testid="forgot-back-to-login">
          <ArrowLeft size={14} /> Back to Sign In
        </Link>

        <div className="border border-[#F5C518]/30 bg-gradient-to-br from-[#F5C518]/5 to-black rounded-xl p-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-full bg-[#F5C518]/15 border border-[#F5C518]/40 grid place-items-center">
              <KeyRound size={18} className="text-[#F5C518]" />
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-[0.3em] text-[#F5C518] font-mono">Account Recovery</div>
              <h1 className="font-display font-black text-3xl tracking-tight">Forgot Password</h1>
            </div>
          </div>
          <p className="text-sm text-[#B3B3B3] mb-6">Enter the email you registered with. We'll issue a one-hour recovery token and take you straight to the reset screen.</p>

          {!result ? (
            <form onSubmit={submit} className="space-y-4">
              <label className="block">
                <span className="text-[10px] uppercase tracking-widest text-[#B3B3B3] font-mono block mb-2">Registered email</span>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  data-testid="forgot-email-input"
                  className="bg-black/60 border-white/15"
                />
              </label>
              <Button
                type="submit"
                disabled={loading}
                className="w-full h-11 bg-[#F5C518] hover:bg-[#E0AF00] text-black font-mono text-[11px] font-bold uppercase tracking-widest"
                data-testid="forgot-submit-btn"
              >
                {loading ? "Issuing recovery token..." : "Issue Recovery Token"}
              </Button>
            </form>
          ) : (
            <div className="space-y-4" data-testid="forgot-result">
              <div className="rounded-lg border border-[#22C55E]/30 bg-[#22C55E]/5 p-4 text-xs font-mono text-[#22C55E]">
                {result.message}
              </div>
              {result.reset_token && (
                <>
                  <p className="text-sm text-[#B3B3B3]">Your recovery token (valid 60 minutes):</p>
                  <div className="rounded border border-white/15 bg-black/60 p-3 break-all font-mono text-[10px] text-white/70 max-h-32 overflow-y-auto">
                    {result.reset_token}
                  </div>
                  <Button
                    onClick={() => nav(`/reset-password?token=${encodeURIComponent(result.reset_token)}`)}
                    className="w-full h-11 bg-[#F5C518] hover:bg-[#E0AF00] text-black font-mono text-[11px] font-bold uppercase tracking-widest"
                    data-testid="forgot-continue-btn"
                  >
                    Continue to Reset Screen →
                  </Button>
                </>
              )}
              {!result.reset_token && (
                <p className="text-xs text-[#B3B3B3] font-mono">
                  If that email is registered, a recovery token has been issued. Check your account or contact support.
                </p>
              )}
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-white/10 text-[10px] font-mono text-white/40 uppercase tracking-[0.3em] text-center">
            DFX × SZNX/2674
          </div>
        </div>
      </div>
    </div>
  );
}
