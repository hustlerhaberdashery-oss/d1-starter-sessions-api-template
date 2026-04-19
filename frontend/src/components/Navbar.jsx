import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import SznxTicker from "@/components/SznxTicker";

export default function Navbar({ variant = "landing" }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/5 backdrop-blur-xl bg-black/60" data-testid="app-navbar">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-3" data-testid="brand-home-link">
          <div className="relative w-8 h-8 grid place-items-center">
            <div className="absolute inset-0 rotate-45 border border-[#00F0FF]/70"/>
            <div className="absolute inset-1.5 rotate-45 bg-[#00F0FF]/10"/>
            <span className="relative font-display font-black text-[10px] text-[#00F0FF]">F</span>
          </div>
          <div className="leading-none">
            <div className="font-display font-black text-lg tracking-tight">FLIXX ENGINE</div>
            <div className="text-[9px] uppercase tracking-[0.28em] text-[#8A8A93]">SSP · SCEPTER · PHOENIX</div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm">
          <NavLink to="/" end className={({isActive}) => `hover:text-[#00F0FF] transition-colors ${isActive ? "text-white" : "text-[#8A8A93]"}`} data-testid="nav-home">Home</NavLink>
          {user && user !== false ? (
            <NavLink to="/dashboard" className={({isActive}) => `hover:text-[#00F0FF] transition-colors ${isActive ? "text-white" : "text-[#8A8A93]"}`} data-testid="nav-dashboard">Dashboard</NavLink>
          ) : (
            <a href="#features" className="text-[#8A8A93] hover:text-[#00F0FF] transition-colors" data-testid="nav-features">Features</a>
          )}
          <a href="#seal" className="text-[#8A8A93] hover:text-[#00F0FF] transition-colors" data-testid="nav-seal">Seal</a>
        </nav>

        <div className="flex items-center gap-3">
          {user && user !== false ? (
            <>
              <div className="hidden sm:block"><SznxTicker /></div>
              <div className="hidden md:flex flex-col items-end leading-tight">
                <span className="text-[10px] uppercase tracking-widest text-[#8A8A93]">{user.role}</span>
                <span className="text-xs font-mono">{user.email}</span>
              </div>
              <Button
                onClick={async ()=>{ await logout(); nav("/"); }}
                variant="outline"
                className="border-white/15 bg-transparent text-white hover:bg-white/5 hover:text-[#00F0FF] rounded-none font-mono uppercase tracking-wider text-xs"
                data-testid="nav-logout-btn"
              >Eject</Button>
            </>
          ) : (
            <>
              <Link to="/login" data-testid="nav-login-link">
                <Button variant="ghost" className="text-white hover:text-[#00F0FF] hover:bg-white/5 rounded-none font-mono uppercase tracking-wider text-xs">Sign In</Button>
              </Link>
              <Link to="/register" data-testid="nav-register-link">
                <Button className="bg-[#FF2A2A] hover:bg-[#D41E1E] text-white rounded-none font-mono uppercase tracking-wider text-xs">Start Trial</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
