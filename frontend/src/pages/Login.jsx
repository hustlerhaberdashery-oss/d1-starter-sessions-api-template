import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Navbar from "@/components/Navbar";
import { formatApiError } from "@/lib/api";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("sovereign@flixx.engine");
  const [password, setPassword] = useState("FLIXX2674");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      nav("/dashboard");
    } catch (err) {
      setError(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white">
      <Navbar />
      <div className="relative grid-bg">
        <div className="mx-auto max-w-md px-6 py-20">
          <div className="overline mb-3">Sovereign Gate · Access</div>
          <h1 className="font-display font-black text-4xl tracking-tighter mb-2">Sign In</h1>
          <p className="font-mono text-xs text-[#8A8A93] mb-10">Tether your signal to frequency 2674.</p>

          <form onSubmit={submit} className="space-y-5 border border-white/10 bg-white/[0.02] p-8 corners" data-testid="login-form">
            <div>
              <Label htmlFor="email" className="text-[10px] uppercase tracking-[0.28em] text-[#8A8A93]">Email</Label>
              <Input id="email" type="email" required value={email} onChange={(e)=>setEmail(e.target.value)}
                className="mt-2 bg-transparent border-white/15 rounded-none h-11 focus-visible:ring-[#00F0FF] focus-visible:ring-offset-0 focus-visible:border-[#00F0FF]"
                data-testid="login-email-input" />
            </div>
            <div>
              <Label htmlFor="password" className="text-[10px] uppercase tracking-[0.28em] text-[#8A8A93]">Password</Label>
              <Input id="password" type="password" required value={password} onChange={(e)=>setPassword(e.target.value)}
                className="mt-2 bg-transparent border-white/15 rounded-none h-11 focus-visible:ring-[#00F0FF] focus-visible:ring-offset-0 focus-visible:border-[#00F0FF]"
                data-testid="login-password-input" />
            </div>
            {error && <div className="border border-[#FF2A2A]/40 bg-[#FF2A2A]/10 px-3 py-2 text-xs font-mono text-[#FF9090]" data-testid="login-error">{error}</div>}
            <Button type="submit" disabled={loading}
              className="w-full bg-[#FF2A2A] hover:bg-[#D41E1E] rounded-none h-11 font-mono uppercase tracking-[0.2em] text-xs glow-red"
              data-testid="login-submit-btn">
              {loading ? "Connecting..." : "Enter Estate"}
            </Button>
            <div className="text-center text-xs text-[#8A8A93] font-mono">
              No council seat yet? <Link to="/register" className="text-[#00F0FF] hover:underline" data-testid="login-register-link">Claim One →</Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
