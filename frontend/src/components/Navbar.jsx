import React from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import SznxTicker from "@/components/SznxTicker";

const LOGO = "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/g2lxxp24_HH%20OFFICIAL%20LOGO.webp";

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const location = useLocation();
  const authed = user && user !== false;
  const isAdmin = authed && (user?.role || "").toLowerCase() === "admin";
  // On auth pages, the form already shows "Sign In" / "Start Free Trial".
  // Showing them in the navbar too confuses users into tapping the wrong one.
  const onAuthPage = location.pathname === "/login" || location.pathname === "/register";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/5 backdrop-blur-xl bg-black/80" data-testid="app-navbar">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-3" data-testid="brand-home-link">
          <img src={LOGO} alt="Hustler Haberdashery" className="w-9 h-9 rounded object-contain" />
          <div className="leading-none hidden sm:block">
            <div className="font-display font-black text-base tracking-tight">HUSTLER HABERDASHERY</div>
            <div className="text-[9px] uppercase tracking-[0.3em] text-[#B3B3B3]">Streaming · Shop · Shugify</div>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-5 lg:gap-6 text-sm whitespace-nowrap">
          <NavLink to="/" end className={({isActive}) => `hover:text-white transition-colors ${isActive ? "text-white" : "text-[#B3B3B3]"}`} data-testid="nav-home">Home</NavLink>
          {authed && (
            <NavLink to="/dashboard" className={({isActive}) => `hover:text-white transition-colors ${isActive ? "text-white" : "text-[#B3B3B3]"}`} data-testid="nav-dashboard">Browse</NavLink>
          )}
          <NavLink to="/tv-guide" className={({isActive}) => `hover:text-white transition-colors ${isActive ? "text-white" : "text-[#B3B3B3]"}`} data-testid="nav-iptv">Live&nbsp;TV</NavLink>
          <NavLink to="/cinema" className={({isActive}) => `hover:text-white transition-colors ${isActive ? "text-white" : "text-[#B3B3B3]"}`} data-testid="nav-cinema">Cinema</NavLink>
          <NavLink to="/sovereign-kindle" className={({isActive}) => `hover:text-white transition-colors ${isActive ? "text-[#F5C518]" : "text-[#B3B3B3]"}`} data-testid="nav-kindle">Kindle</NavLink>
          <NavLink to="/muur-university" className={({isActive}) => `hover:text-white transition-colors ${isActive ? "text-[#F5C518]" : "text-[#B3B3B3]"}`} data-testid="nav-muur">Muur&nbsp;U</NavLink>
          <NavLink to="/earn-engine" className={({isActive}) => `hover:text-white transition-colors ${isActive ? "text-emerald-400" : "text-emerald-500/80"}`} data-testid="nav-earn">Earn</NavLink>
          <NavLink to="/awakening-protocol" className={({isActive}) => `hover:text-white transition-colors ${isActive ? "text-[#F5C518]" : "text-[#B3B3B3]"}`} data-testid="nav-awakening">Awakening</NavLink>
          <NavLink to="/admirals-bridge" className={({isActive}) => `hover:text-white transition-colors font-bold ${isActive ? "text-[#F5C518]" : "text-[#F5C518]/90"}`} data-testid="nav-trade">Trade</NavLink>
          <NavLink to="/web6" className={({isActive}) => `hover:text-white transition-colors ${isActive ? "text-[#F5C518]" : "text-[#B3B3B3]"}`} data-testid="nav-web6">VCs</NavLink>
          <NavLink to="/cerebro" className={({isActive}) => `hover:text-white transition-colors ${isActive ? "text-[#F5C518]" : "text-[#B3B3B3]"}`} data-testid="nav-cerebro">Council</NavLink>
          <NavLink to="/passages" className={({isActive}) => `hover:text-white transition-colors ${isActive ? "text-[#F5C518]" : "text-[#B3B3B3]"}`} data-testid="nav-passages">Gnosis</NavLink>
          <NavLink to="/manifesto" className={({isActive}) => `hover:text-white transition-colors ${isActive ? "text-[#F5C518]" : "text-[#B3B3B3]"}`} data-testid="nav-manifesto">Manifesto</NavLink>
          {isAdmin && (
            <NavLink to="/hercules-os" className={({isActive}) => `hover:text-white transition-colors ${isActive ? "text-[#F5C518]" : "text-[#F5C518]/80"}`} data-testid="nav-hercules">HERCULES</NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin/treasury" className={({isActive}) => `hover:text-white transition-colors ${isActive ? "text-emerald-400" : "text-emerald-500/80"}`} data-testid="nav-treasury">Treasury</NavLink>
          )}
        </nav>

        <div className="flex items-center gap-3">
          {authed ? (
            <>
              <div className="hidden sm:block"><SznxTicker /></div>
              <Button
                onClick={async ()=>{ await logout(); nav("/"); }}
                variant="ghost"
                className="text-white hover:bg-white/5 rounded-md font-semibold text-sm"
                data-testid="nav-logout-btn"
              >Sign Out</Button>
            </>
          ) : (
            <>
              {!onAuthPage && (
                <>
                  <Link to="/login" data-testid="nav-login-link">
                    <Button variant="ghost" className="text-white hover:bg-white/10 rounded-md font-semibold text-sm">Sign In</Button>
                  </Link>
                  <Link to="/register" data-testid="nav-register-link">
                    <Button className="bg-[#E50914] hover:bg-[#F40612] text-white rounded-md font-semibold text-sm px-5">Start Free Trial</Button>
                  </Link>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </header>
  );
}
