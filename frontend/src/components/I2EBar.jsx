import React, { useState } from "react";
import { api } from "@/lib/api";
import { Heart, Share2, ClipboardList } from "lucide-react";
import { toast } from "sonner";

/**
 * I2E Bar — Interact-to-Earn buttons that credit small SZN amounts
 * (cap of 5 SZN/day across like+share+survey).
 */
export default function I2EBar({ target = "DFX_PARTNERSHIP", compact = false }) {
  const [loading, setLoading] = useState(null);

  const fire = async (action) => {
    setLoading(action);
    try {
      const { data } = await api.post("/i2e/credit", { action, target });
      if (data.credited > 0) {
        toast.success(`+${data.credited} SZN credited (${action}) · ${data.i2e_today}/${data.i2e_cap} today`);
        window.dispatchEvent(new Event("sznx:credited"));
      } else {
        toast.error("I2E daily cap reached — come back tomorrow");
      }
    } catch {
      toast.error("Sign in to earn from interactions");
    } finally { setLoading(null); }
  };

  const Btn = ({ action, Icon, label, color }) => (
    <button onClick={() => fire(action)} disabled={loading === action}
      className="group inline-flex items-center gap-2 px-3 py-2 rounded-md border border-white/10 hover:border-white/30 bg-white/5 text-sm transition disabled:opacity-50"
      data-testid={`i2e-btn-${action}`}>
      <Icon size={14} style={{ color }} className="group-hover:scale-110 transition"/>
      <span className={compact ? "hidden sm:inline" : ""}>{label}</span>
      <span className="text-[10px] font-mono text-[#22C55E]">+{action === "like" ? 1 : action === "share" ? 2 : 3} SZN</span>
    </button>
  );

  return (
    <div className="flex flex-wrap items-center gap-2" data-testid="i2e-bar">
      <Btn action="like"   Icon={Heart}         label="Like"   color="#E50914"/>
      <Btn action="share"  Icon={Share2}        label="Share"  color="#29ABE2"/>
      <Btn action="survey" Icon={ClipboardList} label="Survey" color="#22C55E"/>
    </div>
  );
}
