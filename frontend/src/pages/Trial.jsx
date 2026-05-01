import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { api } from "@/lib/api";
import { toast } from "sonner";

/**
 * /trial · The single convergence point for Operation THE SINGULARITY.
 * Every external social link lands here. We immediately:
 *   1. Honor ?magic=<jwt> — Haberdashery magic link auto-login.
 *   2. Preserve ?ref=<handle> (referral attribution already cookie-stamped by /api/r/<handle>).
 *   3. Forward to /register?src=singularity&ref=... so analytics stay clean.
 */
export default function Trial() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const magic = params.get("magic");
    const ref = params.get("ref") || params.get("r") || "";

    async function run() {
      if (magic) {
        try {
          const r = await api.post("/magic-links/consume", { token: magic });
          const token = r.data?.access_token;
          if (token) {
            localStorage.setItem("flixx_access_token", token);
            toast.success("Key accepted · Sovereign session active");
            navigate("/dashboard", { replace: true });
            return;
          }
        } catch (e) {
          toast.error(e?.response?.data?.detail || "Magic link expired — register below");
        }
      }
      const qs = new URLSearchParams({ src: "singularity" });
      if (ref) qs.set("ref", ref);
      navigate(`/register?${qs.toString()}`, { replace: true });
    }
    run();
  }, [location.search, navigate]);

  return (
    <div
      className="min-h-screen bg-[#050505] text-zinc-100 grid place-items-center font-sans"
      data-testid="trial-gateway"
    >
      <div className="text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/5 mb-6">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-emerald-400">
            Singularity · Uplink Active
          </span>
        </div>
        <div className="font-display font-black text-3xl tracking-tighter text-white">
          Claiming the Throne…
        </div>
        <div className="mt-2 text-xs text-zinc-500 font-mono uppercase tracking-widest">
          suzerain.online
        </div>
      </div>
    </div>
  );
}
