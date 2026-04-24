import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck, Zap, Play, Tv, Film, Coins, ShoppingBag, Users, Radio } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Help() {
  const appUrl = typeof window !== "undefined" ? window.location.origin : "";
  const shopUrl = "https://hustlershaberdashery.myshopify.com";

  return (
    <div className="min-h-screen bg-black text-white" data-testid="help-page">
      <div className="mx-auto max-w-4xl px-4 sm:px-8 py-12">
        <Link to="/" className="inline-flex items-center gap-2 text-white/70 hover:text-white font-mono text-xs uppercase tracking-widest mb-8" data-testid="help-back">
          <ArrowLeft size={14} /> Back to Federation
        </Link>

        <div className="border-l-2 border-[#F5C518] pl-5">
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#F5C518] font-mono">Citizen's Onboarding</div>
          <h1 className="font-display font-black text-5xl sm:text-6xl tracking-tighter mt-2">How to Engage</h1>
          <p className="mt-3 text-[#B3B3B3] max-w-2xl">Everything a new arrival needs to know about Flixx Engine, the Federation, and the T-1000 Mimetic. Bookmark this URL and share it with your citizens.</p>
        </div>

        {/* URL clarity */}
        <section className="mt-10 rounded-xl border border-[#22C55E]/30 bg-[#22C55E]/5 p-6" data-testid="help-urls">
          <div className="text-[10px] uppercase tracking-widest font-mono text-[#22C55E] mb-3">Correct URLs · read this first</div>
          <div className="space-y-3 text-sm">
            <div className="flex flex-col sm:flex-row gap-2 sm:items-baseline">
              <span className="text-white font-bold min-w-[120px]">App / Streaming</span>
              <code className="font-mono text-[#22C55E] break-all">{appUrl}</code>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 sm:items-baseline">
              <span className="text-white font-bold min-w-[120px]">Store / Shopify</span>
              <code className="font-mono text-[#F5C518] break-all">{shopUrl}</code>
            </div>
          </div>
          <p className="mt-4 text-xs text-[#B3B3B3] font-mono leading-relaxed">
            The streaming platform (this page) and the Hustler Haberdashery Shopify store are two separate services. Don't mix the URLs when sharing. If <code className="text-[#E50914]">thehustlerhaberdashery.com</code> ever serves a Cloudflare 502, open the myshopify domain directly — it's always live.
          </p>
        </section>

        {/* Login */}
        <section className="mt-12" data-testid="help-login">
          <div className="flex items-center gap-3 mb-4">
            <ShieldCheck className="text-[#F5C518]" size={22}/>
            <h2 className="font-display font-black text-3xl">1 · How to Log In</h2>
          </div>
          <div className="grid md:grid-cols-2 gap-5">
            <div className="rounded-lg border border-white/10 bg-white/[0.02] p-5">
              <div className="font-display font-bold text-lg mb-2">New Citizens</div>
              <ol className="space-y-2 text-sm text-[#B3B3B3] list-decimal list-inside leading-relaxed">
                <li>Click the red <span className="text-white font-bold">Start Free Trial</span> button (top right)</li>
                <li>Enter email, password (min 6 chars), optional name</li>
                <li>You're in. A wallet with 0 SZN is created automatically.</li>
                <li>Session lasts 24 hours. Bookmark this URL.</li>
              </ol>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/[0.02] p-5">
              <div className="font-display font-bold text-lg mb-2">Returning Citizens</div>
              <ol className="space-y-2 text-sm text-[#B3B3B3] list-decimal list-inside leading-relaxed">
                <li>Click <span className="text-white font-bold">Sign In</span> (top right, next to the red button)</li>
                <li>Enter email + password → hit Sign In</li>
                <li>Routed to <code className="text-[#F5C518]">/dashboard</code> — the mothership</li>
              </ol>
            </div>
          </div>
          <div className="mt-4 text-xs text-[#B3B3B3] font-mono">
            <strong className="text-white">"Invalid credentials"?</strong> Password is case-sensitive. If you can't recover, register with a different email — wallet/cast associations can be migrated.
          </div>
        </section>

        {/* T-1000 */}
        <section className="mt-12" data-testid="help-t1000">
          <div className="flex items-center gap-3 mb-4">
            <Radio className="text-[#E50914] animate-pulse" size={22}/>
            <h2 className="font-display font-black text-3xl">2 · The T-1000 · MIMETIC</h2>
          </div>
          <p className="text-sm text-[#B3B3B3] leading-relaxed mb-5">A living status signal — pulses the Federation's leader and treasury reconciliation in real time. Manifests in two forms:</p>

          <div className="grid md:grid-cols-2 gap-5">
            <div className="rounded-lg border border-[#E50914]/30 bg-[#E50914]/5 p-5">
              <div className="text-[10px] uppercase tracking-widest font-mono text-[#E50914]">Form 1 · Mimetic Intro</div>
              <div className="font-display font-bold text-lg mt-1">The Dashboard Landing Animation</div>
              <p className="text-sm text-[#B3B3B3] mt-2 leading-relaxed">Plays automatically every time you land on <code className="text-[#F5C518]">/dashboard</code> (~3.8 sec):</p>
              <ul className="mt-3 space-y-1 text-xs text-white/80 font-mono">
                <li>· <code className="text-[#00F0FF]">// MOLTEN POOL</code> — liquid metal gathers</li>
                <li>· <code className="text-[#00F0FF]">// MIMETIC MORPHING</code> — satellite blobs orbit the core</li>
                <li>· <code className="text-[#F5C518]">// [YOUR RANK]</code> — solidifies into your leaderboard position</li>
              </ul>
              <p className="mt-3 text-xs text-[#B3B3B3] font-mono"><strong className="text-white">To skip:</strong> click anywhere, or wait 4 sec.</p>
            </div>
            <div className="rounded-lg border border-[#F5C518]/30 bg-[#F5C518]/5 p-5">
              <div className="text-[10px] uppercase tracking-widest font-mono text-[#F5C518]">Form 2 · T-1000 Ribbon</div>
              <div className="font-display font-bold text-lg mt-1">The Live Status Strip</div>
              <p className="text-sm text-[#B3B3B3] mt-2 leading-relaxed">Thin horizontal ribbon above the hero on the Landing page. Always visible. Auto-refreshes every 60 seconds.</p>
              <ul className="mt-3 space-y-1 text-xs text-white/80 font-mono">
                <li>· <strong className="text-white">Left:</strong> current throne-holder handle + their SZN total</li>
                <li>· <strong className="text-white">Right:</strong> BTC-L1 treasury reconcile countdown</li>
                <li>· <span className="text-[#22C55E]">● RECONCILED</span> = audit current · <span className="text-[#F5C518]">● DRIFTING</span> = next window approaching</li>
              </ul>
              <p className="mt-3 text-xs text-[#B3B3B3] font-mono">Passive monitor — no click needed.</p>
            </div>
          </div>

          <div className="mt-6 rounded-lg border border-[#F5C518]/30 bg-gradient-to-br from-[#F5C518]/10 to-transparent p-5">
            <div className="text-[10px] uppercase tracking-widest font-mono text-[#F5C518] mb-2">★ How to Climb into the Throne</div>
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <div className="flex items-start gap-2"><Play size={14} className="text-[#F5C518] shrink-0 mt-0.5"/><span><strong className="text-white">Watch</strong> → +1 SZN / 10 min · <code className="text-[#F5C518]">/module/SZNXPromoPlayer</code> · cap 20/day</span></div>
              <div className="flex items-start gap-2"><Radio size={14} className="text-[#22C55E] shrink-0 mt-0.5"/><span><strong className="text-white">Listen</strong> → Broadcast SZNX button (bottom right) · shares W2E cap</span></div>
              <div className="flex items-start gap-2"><Users size={14} className="text-[#00F0FF] shrink-0 mt-0.5"/><span><strong className="text-white">Engage</strong> → Social Grid: like/share/survey · +1-3 SZN each · cap 5/day</span></div>
              <div className="flex items-start gap-2"><Coins size={14} className="text-[#CCFF00] shrink-0 mt-0.5"/><span><strong className="text-white">Anorak Bounties</strong> → claim COPPER, JADE, CRYSTAL keys for SZN payouts</span></div>
              <div className="flex items-start gap-2"><Zap size={14} className="text-[#4D8BFF] shrink-0 mt-0.5"/><span><strong className="text-white">Refer</strong> → your Golden Link earns 1% lifetime of every citizen you recruit</span></div>
              <div className="flex items-start gap-2"><ShieldCheck size={14} className="text-[#E50914] shrink-0 mt-0.5"/><span><strong className="text-white">Top 10</strong> → leaderboard → #1 seizes the T-1000 ribbon worldwide</span></div>
            </div>
          </div>
        </section>

        {/* Nav map */}
        <section className="mt-12" data-testid="help-nav">
          <h2 className="font-display font-black text-3xl mb-4">3 · What to Do Once Logged In</h2>
          <div className="rounded-lg border border-white/10 bg-white/[0.02] divide-y divide-white/5">
            {[
              { icon: Play,          color: "#F5C518", label: "Play the Bell Cow album",          dest: "/module/ShugifyPlayer",    cta: "Survive the Summer · Shugify" },
              { icon: Tv,            color: "#29ABE2", label: "Watch Free Live TV",               dest: "/module/IPTVPlayer",       cta: "12 channels · BBC · AJE · NHK · DW" },
              { icon: Film,          color: "#E50914", label: "Browse Movies & Series",           dest: "/module/ZionContentGrid",  cta: "On Demand library" },
              { icon: Coins,         color: "#CCFF00", label: "Watch & Earn",                     dest: "/module/SZNXPromoPlayer",  cta: "+1 SZN per 10 min watched" },
              { icon: ShoppingBag,   color: "#F5C518", label: "Shop the Haberdashery",            dest: "/module/HaberdasheryShoppe", cta: "Pay USDC/USDT/SZN/M-Pesa" },
              { icon: Users,         color: "#00F0FF", label: "Meet the Cast",                    dest: "/#cast-grid-section",      cta: "PJ Sparta · Chakadan · Kooko GH …" },
              { icon: ShieldCheck,   color: "#22C55E", label: "Glass House (public audit)",       dest: "/transparency",            cta: "Live treasury + decree ledger" },
            ].map((row) => {
              const Icon = row.icon;
              return (
                <Link key={row.dest} to={row.dest} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-white/5 transition" data-testid={`help-nav-${row.dest.replace(/\//g, "-")}`}>
                  <div className="flex items-center gap-4 min-w-0">
                    <Icon size={18} style={{ color: row.color }} className="shrink-0" />
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm">{row.label}</div>
                      <div className="text-[11px] text-[#B3B3B3] font-mono truncate">{row.cta}</div>
                    </div>
                  </div>
                  <code className="font-mono text-[10px] text-white/40 shrink-0 hidden sm:inline">{row.dest}</code>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Support */}
        <section className="mt-12 rounded-lg border border-white/10 bg-white/[0.02] p-6" data-testid="help-support">
          <h2 className="font-display font-black text-2xl">Support</h2>
          <ul className="mt-3 text-sm text-[#B3B3B3] space-y-1.5 font-mono">
            <li>· Stuck? Email <a href="mailto:hustlerhaberdashery@gmail.com" className="text-[#F5C518] hover:underline">hustlerhaberdashery@gmail.com</a></li>
            <li>· System status: Health-dot ribbon on the Dashboard (green = federation ok)</li>
            <li>· Roku: channel code <code className="text-white">PCRDTJV</code></li>
          </ul>
          <div className="mt-5 text-[10px] uppercase tracking-[0.3em] text-white/40 font-mono border-t border-white/10 pt-4">Frequency 2674 · Block 944,418 · DUAL_WIELD Seal · DFX × SZNX/2674</div>
        </section>

        <div className="mt-10 flex gap-3">
          <Link to="/" data-testid="help-cta-home">
            <Button variant="outline" className="border-white/20 hover:bg-white/5">← Back Home</Button>
          </Link>
          <Link to="/register" data-testid="help-cta-register">
            <Button className="bg-[#E50914] hover:bg-[#E50914]/90">Start Free Trial</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
