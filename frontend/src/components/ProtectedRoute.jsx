import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function ProtectedRoute() {
  const { user, bootstrapped } = useAuth();
  if (!bootstrapped) {
    return (
      <div className="min-h-screen grid place-items-center bg-[#050505] text-[#00F0FF] font-mono text-xs uppercase tracking-[0.3em]">
        <div className="flex items-center gap-3"><span className="dot-live"/>Linking to sovereign node…</div>
      </div>
    );
  }
  if (!user || user === false) return <Navigate to="/login" replace />;
  return <Outlet />;
}
