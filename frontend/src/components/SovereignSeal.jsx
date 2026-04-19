import React from "react";

const LOGO = "https://customer-assets.emergentagent.com/job_flixx-engine/artifacts/g2lxxp24_HH%20OFFICIAL%20LOGO.webp";

export default function SovereignSeal() {
  return (
    <footer id="legal" className="relative mt-24 border-t border-white/5 bg-black" data-testid="sovereign-seal-footer">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          <div>
            <div className="flex items-center gap-3">
              <img src={LOGO} alt="HH" className="w-8 h-8 rounded object-contain" />
              <div className="font-display font-black text-sm">HUSTLER HABERDASHERY</div>
            </div>
            <p className="mt-4 text-xs text-[#B3B3B3] leading-relaxed">
              Streaming, shopping and crypto rewards — built for the diaspora.
              Bypass the gatekeepers. Pure signal.
            </p>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-white font-semibold mb-4">Watch</div>
            <ul className="space-y-2 text-xs text-[#B3B3B3]">
              <li><a href="#featured" className="hover:text-white">Featured</a></li>
              <li><a href="#iptv" className="hover:text-white">Free Live TV</a></li>
              <li><a href="#earn" className="hover:text-white">Watch & Earn</a></li>
              <li><a href="#shugify" className="hover:text-white">Shugify Music</a></li>
            </ul>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-white font-semibold mb-4">Shop & Pay</div>
            <ul className="space-y-2 text-xs text-[#B3B3B3]">
              <li><a href="#shop" className="hover:text-white">Online Shoppes</a></li>
              <li><a href="#watu" className="hover:text-white">WATU Plans</a></li>
              <li>Payments: Solana · Cronos · M-Pesa via SZN</li>
              <li>Treasury: 5AW1…wbwc</li>
            </ul>
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-white font-semibold mb-4">Reach</div>
            <ul className="space-y-2 text-xs text-[#B3B3B3]">
              <li>Kenya · Tanzania · South Africa · Global</li>
              <li>Roku Channel 858946 (PCRDTJV)</li>
              <li>Cloudflare Warp Tunnel · 10.0.0.92</li>
              <li>thehustlerhaberdashery.com</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/5 flex flex-wrap items-center justify-between gap-4 text-[10px] font-mono text-[#6B6B6B]">
          <div>© 2026 Hustler Haberdashery · Online Retail Shoppes. All rights reserved.</div>
          <div className="flex flex-wrap gap-3">
            <span>Terms</span><span>·</span>
            <span>Privacy</span><span>·</span>
            <span>Cookies</span><span>·</span>
            <span className="text-[#6B6B6B]/70">SSP-2674-858946</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
