import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Navbar from "@/components/Navbar";
import { formatApiError } from "@/lib/api";

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(email, password, name || email.split("@")[0]);
      nav("/help?onboard=1");
    } catch (err) {
      setError(formatApiError(err.response?.data?.detail) || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white">
      <Navbar />
      <div className="relative grid-bg">
        <div className="mx-auto max-w-md px-6 py-20">
          <div className="text-[11px] uppercase tracking-[0.3em] text-[#E50914] font-bold mb-3">Start · 48 Hours Free</div>
          <h1 className="font-display font-black text-4xl tracking-tighter mb-2">Create Account</h1>
          <p className="text-sm text-[#B3B3B3] mb-10">Earn SZN with every minute watched. Cancel anytime.</p>

          <form onSubmit={submit} className="space-y-5 rounded-xl border border-white/10 bg-[#141414] p-8" data-testid="register-form">
            <div>
              <Label htmlFor="name" className="text-xs font-semibold text-[#B3B3B3]">Name</Label>
              <Input id="name" value={name} onChange={(e)=>setName(e.target.value)} placeholder="Your name"
                className="mt-2 bg-[#0A0A0A] border-white/10 rounded-md h-11 focus-visible:ring-[#29ABE2] focus-visible:ring-offset-0 focus-visible:border-[#29ABE2]"
                data-testid="register-name-input" />
            </div>
            <div>
              <Label htmlFor="email" className="text-xs font-semibold text-[#B3B3B3]">Email</Label>
              <Input id="email" type="email" required value={email} onChange={(e)=>setEmail(e.target.value)} placeholder="you@example.com"
                className="mt-2 bg-[#0A0A0A] border-white/10 rounded-md h-11 focus-visible:ring-[#29ABE2] focus-visible:ring-offset-0 focus-visible:border-[#29ABE2]"
                data-testid="register-email-input" />
            </div>
            <div>
              <Label htmlFor="password" className="text-xs font-semibold text-[#B3B3B3]">Password</Label>
              <Input id="password" type="password" required minLength={6} value={password} onChange={(e)=>setPassword(e.target.value)} placeholder="Min. 6 characters"
                className="mt-2 bg-[#0A0A0A] border-white/10 rounded-md h-11 focus-visible:ring-[#29ABE2] focus-visible:ring-offset-0 focus-visible:border-[#29ABE2]"
                data-testid="register-password-input" />
            </div>
            {error && <div className="rounded-md border border-[#E50914]/40 bg-[#E50914]/10 px-3 py-2 text-xs text-[#FF9090]" data-testid="register-error">{error}</div>}
            <Button type="submit" disabled={loading}
              className="w-full bg-[#E50914] hover:bg-[#F40612] rounded-md h-11 font-bold"
              data-testid="register-submit-btn">
              {loading ? "Creating..." : "Start Free Trial"}
            </Button>
            <div className="text-center text-sm text-[#B3B3B3]">
              Already have an account? <Link to="/login" className="text-[#29ABE2] hover:underline font-semibold" data-testid="register-login-link">Sign in →</Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
