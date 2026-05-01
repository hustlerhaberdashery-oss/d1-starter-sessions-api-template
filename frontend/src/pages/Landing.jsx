import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import Navbar from "@/components/Navbar";
import SovereignSeal from "@/components/SovereignSeal";
import LandingT1000Ribbon from "@/components/LandingT1000Ribbon";
import SimulcastRibbon from "@/components/SimulcastRibbon";
import CastGrid from "@/components/CastGrid";
import UsdcBaseCheckoutModal from "@/components/UsdcBaseCheckoutModal";
import { api } from "@/lib/api";
import {
  Play, Info, Plus, Radio, Tv, ShoppingBag, Music, Headphones, ShieldCheck, Ban,
  Coins, Check, ChevronRight, Star, Clock, Zap, ExternalLink
} from "lucide-react";

export default function Landing() {
  const [featured, setFeatured] = useState(null);
  const [channels, setChannels] = useState([]);
  const [posters, setPosters] = useState([]);
  const [products, setProducts] = useState([]);
  const [tracks, setTracks] = useState([]);
  const [mixes, setMixes] = useState([]);
  // Carry ?ref= from inbound QR scans into the /trial gateway so Golden Link
  // attribution survives the Landing bounce without a refresh.
  const refFromUrl =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("ref") || ""
      : "";
  const trialHref = refFromUrl ? `/trial?ref=${encodeURIComponent(refFromUrl)}` : "/trial";
  const [tiers, setTiers] = useState(null);
  const [usdcProduct, setUsdcProduct] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get("/content/featured"),
      api.get("/content/iptv"),
      api.get("/content/zion"),
      api.get("/content/shoppe"),
      api.get("/content/shugify"),
      api.get("/content/dj-vault"),
      api.get("/membership/tiers"),
    ]).then(([f, i, z, s, sh, dj, t]) => {
      setFeatured(f.data.featured);
      setChannels(i.data.channels);
      setPosters(z.data.posters);
      setProducts(s.data.products);
      setTracks(sh.data.tracks);
      setMixes(dj.data.mixes);
      setTiers(t.data);
    }).catch(()=>{});
  }, []);

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white">
      <SimulcastRibbon />
      <Navbar />
      <LandingT1000Ribbon />

      {/* ──────────────── HERO — FEATURED STREAM ──────────────── */}
      <section id="featured" className="relative min-h-[85vh] flex items-end pb-20" data-testid="hero-featured">
        {featured && (
          <>
            <img src={featured.backdrop || featured.image} alt="" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#0A0A0A] to-transparent" />
          </>
        )}
        <div className="relative mx-auto max-w-[1440px] w-full px-4 sm:px-10">
          <div className="flex items-center gap-3 mb-6">
            <span className="inline-flex items-center gap-2 bg-[#E50914] text-white text-[11px] font-bold uppercase tracking-[0.15em] px-3 py-1.5 rounded">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"/> Now Streaming
            </span>
            <span className="text-[11px] text-[#B3B3B3] uppercase tracking-[0.2em]">Featured · WATU Africa</span>
          </div>
          <h1 className="font-display font-black text-5xl sm:text-7xl lg:text-[96px] leading-[0.92] tracking-tighter max-w-4xl" data-testid="hero-title">
            {featured?.title || "Brong Ahafo Badness"}
          </h1>
          <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-[#B3B3B3]">
            <span className="inline-flex items-center gap-1.5 text-[#F5C518]"><Star size={14} fill="#F5C518" className="text-[#F5C518]"/> 9.2</span>
            <span>{featured?.rating || "TV-MA"}</span>
            <span className="inline-flex items-center gap-1.5"><Clock size={14}/> {featured?.duration || "1h 42m"}</span>
            <span className="px-2 py-0.5 border border-white/20 text-xs">HD</span>
            <span className="px-2 py-0.5 border border-white/20 text-xs">4K</span>
          </div>
          <p className="mt-6 max-w-2xl text-base sm:text-lg text-[#E5E5E5] leading-relaxed">
            {featured?.tagline || "The Streets of Ghana meet the Ghost Node of Philly."} {featured?.description}
          </p>
          {featured?.starring && (
            <p className="mt-3 text-sm text-[#B3B3B3]"><span className="text-[#6B6B6B]">Starring:</span> {featured.starring}</p>
          )}

          {/* Verified Soundtrack · distributor-registered cast catalog */}
          {Array.isArray(featured?.soundtrack) && featured.soundtrack.length > 0 && (
            <div className="mt-6 max-w-3xl" data-testid="hero-soundtrack">
              <div className="flex items-center gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.3em] text-emerald-400 font-bold">
                  <Check size={10} /> Verified Soundtrack · {featured.soundtrack.length} Releases
                </span>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {featured.soundtrack.map((s, i) => (
                  <Link
                    key={`${s.artist}-${i}`}
                    to={s.cast_id ? `/cast/${s.cast_id}` : "/#cast-grid-section"}
                    className={`group flex items-start gap-3 p-3 rounded-md border transition ${
                      s.status === "LIVE"
                        ? "border-emerald-500/25 bg-emerald-950/20 hover:border-emerald-400/60"
                        : "border-white/10 bg-[#0A0A0A]/70 hover:border-white/25"
                    }`}
                    data-testid={`hero-soundtrack-${(s.cast_id || s.artist).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                  >
                    <div className={`w-8 h-8 rounded grid place-items-center shrink-0 mt-0.5 ${
                      s.status === "LIVE" ? "bg-emerald-500/15 text-emerald-400" : "bg-white/5 text-white/50"
                    }`}>
                      {s.status === "LIVE" ? <Check size={14} /> : <Clock size={14} />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-display font-bold text-sm truncate">{s.title}</div>
                      <div className="text-[10px] text-white/60 font-mono truncate">
                        {s.artist}
                      </div>
                      <div className="text-[9px] text-white/40 font-mono uppercase tracking-widest mt-0.5">
                        {s.type}
                        {s.release_date ? ` · ${s.release_date}` : ""}
                        {s.upc ? ` · UPC ${s.upc}` : ""}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
              {featured.catalog_note && (
                <p className="text-[10px] text-white/40 font-mono italic mt-2 max-w-2xl leading-relaxed">
                  {featured.catalog_note}
                </p>
              )}
            </div>
          )}

          <div className="mt-9 flex flex-wrap gap-3">
            <Link to={trialHref} data-testid="start-free-trial-btn">
              <Button className="bg-emerald-500 hover:bg-emerald-400 text-black rounded-md h-12 px-8 font-mono font-black text-[13px] uppercase tracking-[0.18em] shadow-[0_0_40px_-8px_rgba(34,197,94,0.8)]">
                <Zap size={16} className="mr-2"/> Start Free Trial
              </Button>
            </Link>
            <Link to="/register" data-testid="hero-cta-play">
              <Button className="bg-white hover:bg-white/90 text-black rounded-md h-12 px-8 font-bold text-base">
                <Play size={18} className="mr-2 fill-black"/> Play
              </Button>
            </Link>
            <a href="#shop-hero" data-testid="hero-cta-shop">
              <Button className="bg-[#F5C518] hover:bg-[#E0AF00] text-black rounded-md h-12 px-8 font-bold text-base">
                <ShoppingBag size={18} className="mr-2"/> Shop the Empire
              </Button>
            </a>
            <Button variant="outline" className="bg-white/10 hover:bg-white/20 border-white/20 text-white rounded-md h-12 px-8 font-bold text-base" data-testid="hero-cta-info">
              <Info size={18} className="mr-2"/> More Info
            </Button>
          </div>
        </div>
      </section>

      {/* ──────────────── HUSTLER HABERDASHERY · SHOP HERO (hoisted above-the-fold) ──────────────── */}
      <section id="shop-hero" className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-10" data-testid="shop-hero">
        <div className="relative overflow-hidden rounded-xl border border-[#F5C518]/40 bg-gradient-to-br from-[#F5C518]/10 via-black to-black">
          <div className="grid lg:grid-cols-[380px_1fr] gap-8 p-8 sm:p-10 items-center">
            <div>
              <div className="flex items-start gap-2 mb-4 flex-wrap">
                <span className="inline-flex items-center gap-1.5 rounded bg-[#F5C518] text-black px-2.5 py-1 font-mono text-[10px] font-black uppercase tracking-[0.2em]"><ShoppingBag size={11}/> Live Storefront</span>
                <span className="inline-flex items-center gap-1.5 rounded bg-white/5 border border-white/10 text-white/70 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest">Shopify · {products.length} Products</span>
              </div>
              <h2 className="font-display font-black text-4xl sm:text-5xl tracking-tighter">Hustler <span className="text-[#F5C518]">Haberdashery</span></h2>
              <p className="mt-4 text-[#B3B3B3] text-base leading-relaxed max-w-lg">
                Streetwear, outerwear, essentials and gear — shipped direct from the Federation's retail arm. Pay in <strong className="text-white">USDC on Base</strong>, <strong className="text-white">USDT</strong>, <strong className="text-white">SZN</strong> or mobile money.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a href="#shop" data-testid="shop-hero-browse">
                  <Button className="bg-[#F5C518] hover:bg-[#E0AF00] text-black rounded-md h-11 px-6 font-mono text-[12px] font-bold uppercase tracking-widest">
                    ↓ Browse All {products.length} Products
                  </Button>
                </a>
                <a href={`https://${(products[0]?.url || "").split("/products/")[0].replace(/^https?:\/\//,"") || "thehustlerhaberdashery.com"}`}
                   target="_blank" rel="noreferrer" data-testid="shop-hero-shopify">
                  <Button variant="outline" className="bg-transparent hover:bg-white/5 border-white/20 text-white rounded-md h-11 px-6 font-mono text-[12px] font-bold uppercase tracking-widest">
                    <ExternalLink size={13} className="mr-2"/> Open on Shopify
                  </Button>
                </a>
              </div>
              <div className="mt-6 flex items-center gap-4 text-[10px] font-mono uppercase tracking-widest text-[#B3B3B3]">
                <span className="inline-flex items-center gap-1.5"><Zap size={10} className="text-[#4D8BFF]"/> USDC · Base L2</span>
                <span className="inline-flex items-center gap-1.5"><ShieldCheck size={10} className="text-[#22C55E]"/> 1:1 fulfillment</span>
              </div>
            </div>
            {/* Featured product preview · first 4 live Shopify products */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {products.slice(0, 4).map((p) => (
                <a key={p.id} href="#shop" className="group block" data-testid={`shop-hero-preview-${p.id}`}>
                  <div className="aspect-square rounded-md overflow-hidden bg-[#141414] border border-white/5 group-hover:border-[#F5C518]/60 transition">
                    {p.image ? (
                      <img src={p.image} alt={p.title} className="w-full h-full object-cover group-hover:scale-110 transition duration-500" />
                    ) : (
                      <div className="w-full h-full grid place-items-center text-[#6B6B6B] text-xs">No image</div>
                    )}
                  </div>
                  <div className="mt-2 font-display font-bold text-xs line-clamp-1">{p.title}</div>
                  <div className="text-[10px] font-mono text-[#F5C518] mt-0.5">{p.price}</div>
                </a>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ──────────────── FREE IPTV CHANNELS ──────────────── */}
      <Section id="iptv" eyebrow="Free · No Signup" title="Live TV Channels" subtitle="27 channels streaming right now — no subscription required.">
        <HorizontalStrip data-testid="iptv-strip">
          {channels.map((ch, i) => (
            <div key={ch.id} className="snap-start shrink-0 w-[280px] group cursor-pointer hover-lift" data-testid={`iptv-channel-${ch.id}`}>
              <div className="relative aspect-video rounded-md overflow-hidden bg-[#141414] border border-white/5 group-hover:border-[#29ABE2]/60">
                <div className="absolute inset-0 bg-gradient-to-br from-[#1C1C1C] via-[#141414] to-black grid-bg" />
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <Tv size={40} className="text-[#29ABE2]/70" />
                  <div className="mt-3 font-display font-bold text-lg">{ch.name}</div>
                  <div className="text-xs text-[#B3B3B3] mt-1">{ch.category}</div>
                </div>
                <div className="absolute top-3 left-3 flex items-center gap-1.5 bg-[#E50914] px-2 py-0.5 rounded text-[10px] font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"/> LIVE
                </div>
                <div className="absolute bottom-3 right-3 text-[10px] text-white/70 font-mono">{ch.viewers.toLocaleString()} watching</div>
              </div>
            </div>
          ))}
        </HorizontalStrip>
      </Section>

      {/* ──────────────── TRENDING / ON DEMAND ──────────────── */}
      <Section id="trending" eyebrow="Trending Now" title="On Demand Library" subtitle="Black History, Kung Fu, Cinema Noir, African Originals and more.">
        <HorizontalStrip data-testid="trending-strip">
          {posters.map((p, i) => (
            <div key={p.id} className="snap-start shrink-0 w-[200px] group cursor-pointer hover-lift" data-testid={`trending-poster-${p.id}`}>
              <div className="relative aspect-[2/3] rounded-md overflow-hidden">
                <img src={p.image} alt={p.title} className="w-full h-full object-cover" />
                <div className="absolute top-2 left-2 w-7 h-7 rounded-full bg-black/80 border border-white/20 grid place-items-center font-display font-black text-xs">{i+1}</div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition" />
                <div className="absolute bottom-0 left-0 right-0 p-3 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition">
                  <div className="font-display font-bold text-sm">{p.title}</div>
                  <div className="text-[10px] text-[#B3B3B3]">{p.genre} · {p.year}</div>
                </div>
              </div>
            </div>
          ))}
        </HorizontalStrip>
      </Section>

      {/* ──────────────── CATALOG BELL COW · Survive the Summer (Shugify) ──────────────── */}
      <section id="bell-cow" className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-10" data-testid="landing-bellcow">
        <div className="relative overflow-hidden rounded-xl border border-[#F5C518]/40 bg-gradient-to-br from-[#F5C518]/15 via-black to-black">
          <div className="grid lg:grid-cols-[380px_1fr] gap-8 p-8 sm:p-12 items-center">
            {/* Album artwork (served from local /assets — Shugify-owned) */}
            <div className="relative aspect-square rounded-xl overflow-hidden border border-[#F5C518]/30 shadow-2xl shadow-[#F5C518]/10">
              <img
                src="/assets/survive-the-summer-cover.jpg"
                alt="Survive the Summer album artwork"
                className="w-full h-full object-cover"
                data-testid="landing-bellcow-artwork"
              />
              <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded bg-[#F5C518] text-black px-2 py-0.5 font-mono text-[9px] font-black uppercase tracking-widest">★ Bell Cow</div>
              <div className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded bg-black/75 backdrop-blur border border-[#22C55E]/40 text-[#22C55E] px-2 py-0.5 font-mono text-[9px] font-black uppercase tracking-widest">Shugify Native</div>
            </div>
            <div>
              <div className="flex items-start gap-2 mb-4 flex-wrap">
                <span className="inline-flex items-center gap-1.5 rounded bg-white/5 border border-white/10 text-white/70 px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest">Suzerain Catalog · Sovereign Distribution</span>
              </div>
              <h2 className="font-display font-black text-4xl sm:text-6xl tracking-tighter">Survive the <span className="text-[#F5C518]">Summer</span></h2>
              <p className="mt-5 text-[#B3B3B3] text-base max-w-lg leading-relaxed">
                The catalog cornerstone. Streaming exclusively on Shugify — the Federation's own music bureau. No middlemen. No DSPs. No cuts. Just the Suzerain's signal, direct.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/module/ShugifyPlayer"
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-md bg-[#F5C518] hover:bg-[#E0AF00] text-black font-mono text-[12px] font-bold uppercase tracking-widest"
                  data-testid="landing-bellcow-shugify"
                >
                  ▶ Play on Shugify
                </Link>
                <Link
                  to="/module/ShugifyPlayer"
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-md border border-white/20 hover:bg-white/5 text-white font-mono text-[12px] font-bold uppercase tracking-widest"
                  data-testid="landing-bellcow-browse"
                >
                  Browse Catalog
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ──────────────── WATCH & EARN BANNER ──────────────── */}
      <section id="earn" className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-10" data-testid="earn-section">
        <div className="relative overflow-hidden rounded-xl border border-[#29ABE2]/30 bg-gradient-to-br from-[#0F2027] via-[#0A0A0A] to-[#1E3C72]">
          <div className="grid md:grid-cols-2 gap-8 p-8 sm:p-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#22C55E]/40 bg-[#22C55E]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-[#22C55E]">
                <Coins size={12}/> Watch-to-Earn · Live
              </div>
              <h2 className="font-display font-black text-4xl sm:text-5xl tracking-tighter mt-5">Earn <span className="text-[#29ABE2]">SZN</span> just for watching.</h2>
              <p className="mt-4 text-[#B3B3B3] text-base max-w-lg">
                1 SZN credited to your wallet for every 10 minutes watched, up to 20 SZN/day.
                Stack earnings, redeem for WATU access or withdraw to Cronos.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link to="/register" data-testid="earn-cta-start">
                  <Button className="bg-[#E50914] hover:bg-[#F40612] text-white rounded-md h-11 px-7 font-bold">Start Earning</Button>
                </Link>
                <Link to="/login" data-testid="earn-cta-signin">
                  <Button variant="outline" className="bg-transparent border-white/20 hover:bg-white/5 text-white rounded-md h-11 px-7 font-bold">Sign In</Button>
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              {[
                { k: "Rate", v: "1 SZN / 10m", c: "#29ABE2" },
                { k: "Daily Cap", v: "20 SZN", c: "#22C55E" },
                { k: "Chain", v: "Cronos", c: "#F5C518" },
              ].map(kpi => (
                <div key={kpi.k} className="rounded-lg border border-white/10 bg-black/40 p-5">
                  <div className="text-[10px] uppercase tracking-widest text-[#B3B3B3]">{kpi.k}</div>
                  <div className="font-display font-black text-lg mt-2" style={{ color: kpi.c }}>{kpi.v}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ──────────────── SHOPPING ──────────────── */}
      <Section id="shop" eyebrow="Hustler Haberdashery" title="Online Retail Shoppes" subtitle="Streetwear, hats, essentials. Pay in USDC on Base L2, USDT, SZN or mobile money.">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5" data-testid="shop-grid">
          {products.map(p => (
            <div key={p.id} className="group" data-testid={`shop-product-${p.id}`}>
              <div className="relative aspect-[4/5] rounded-md overflow-hidden bg-[#141414]">
                {p.image ? (
                  <img src={p.image} alt={p.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                ) : (
                  <div className="w-full h-full grid place-items-center text-[#6B6B6B] text-xs">No image</div>
                )}
                <div className="absolute top-3 right-3 bg-black/70 backdrop-blur rounded px-2 py-1 text-[10px] font-bold">{p.price}</div>
              </div>
              <div className="mt-3">
                <div className="font-display font-bold text-sm line-clamp-2 min-h-[40px]">{p.title}</div>
                <div className="text-[10px] text-[#B3B3B3] mt-1">{p.currency}</div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-px bg-white/10 rounded overflow-hidden">
                {p.url ? (
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-center gap-1.5 bg-[#0A0A0A] hover:bg-[#E50914]/10 hover:text-[#E50914] text-white h-9 font-mono uppercase tracking-[0.15em] text-[10px] transition"
                    data-testid={`shop-view-${p.id}`}
                  >
                    <ExternalLink size={11} /> View
                  </a>
                ) : (
                  <div className="flex items-center justify-center bg-[#0A0A0A] text-[#6B6B6B] h-9 font-mono uppercase tracking-[0.15em] text-[10px]">
                    Soon
                  </div>
                )}
                <button
                  onClick={() => setUsdcProduct(p)}
                  className="flex items-center justify-center gap-1.5 bg-[#0A0A0A] hover:bg-[#0052FF]/15 hover:text-[#4D8BFF] text-white h-9 font-mono uppercase tracking-[0.15em] text-[10px] transition"
                  data-testid={`shop-usdc-${p.id}`}
                  aria-label={`Pay with USDC on Base for ${p.title}`}
                >
                  <Zap size={11} /> USDC · Base
                </button>
              </div>
            </div>
          ))}
        </div>
        {usdcProduct && (
          <UsdcBaseCheckoutModal
            product={usdcProduct}
            onClose={() => setUsdcProduct(null)}
            onVerified={() => { /* modal handles its own success + anorak event */ }}
          />
        )}
      </Section>

      {/* ──────────────── THE CAST ──────────────── */}
      <CastGrid />

      {/* ──────────────── SHUGIFY ──────────────── */}
      <Section id="shugify" eyebrow="Shugify" title="Sound from the Stack" subtitle="Brong Ahafo originals, DJ mixes, and street gospel radio — produced by Hustler Haberdashery LLC.">
        <div className="grid lg:grid-cols-2 gap-px bg-white/5" data-testid="shugify-grid">
          {/* Tracks */}
          <div className="bg-[#0A0A0A] p-6 divide-y divide-white/5">
            <div className="pb-3 text-[11px] uppercase tracking-widest text-[#B3B3B3] font-semibold flex items-center gap-2">
              <Music size={14}/> Top Tracks
            </div>
            {tracks.map((t, i) => (
              <div key={t.id} className="flex items-center justify-between py-3 hover:bg-white/[0.03] px-2 rounded cursor-pointer group" data-testid={`shugify-track-${t.id}`}>
                <div className="flex items-center gap-4">
                  <span className="text-sm text-[#6B6B6B] w-5">{i+1}</span>
                  <div className="w-10 h-10 rounded bg-gradient-to-br from-[#E50914] to-[#29ABE2] grid place-items-center group-hover:bg-gradient-to-br"><Play size={14} className="text-white fill-white"/></div>
                  <div>
                    <div className="font-display font-semibold text-sm">{t.title}</div>
                    <div className="text-xs text-[#B3B3B3]">{t.artist}</div>
                  </div>
                </div>
                <span className="text-xs text-[#B3B3B3]">{t.duration}</span>
              </div>
            ))}
          </div>
          {/* DJ Mixes */}
          <div className="bg-[#0A0A0A] p-6">
            <div className="pb-3 text-[11px] uppercase tracking-widest text-[#B3B3B3] font-semibold flex items-center gap-2">
              <Headphones size={14}/> DJ Mixes
            </div>
            <div className="grid grid-cols-1 gap-4 mt-3">
              {mixes.map(m => (
                <div key={m.id} className="flex items-center gap-4 p-3 rounded-md border border-white/5 hover:border-white/15 group cursor-pointer" data-testid={`shugify-mix-${m.id}`}>
                  <img src={m.image} alt="" className="w-20 h-20 rounded object-cover" />
                  <div className="flex-1 min-w-0">
                    <div className="font-display font-bold text-sm truncate">{m.title}</div>
                    <div className="text-xs text-[#B3B3B3] mt-1">{m.duration} · {m.plays.toLocaleString()} plays</div>
                  </div>
                  <Button size="icon" className="rounded-full w-10 h-10 bg-white hover:bg-white/90 text-black shrink-0"><Play size={14} className="fill-black"/></Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Section>

      {/* ──────────────── WATU PAY RAILS ──────────────── */}
      {tiers && (
      <section id="watu" className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-20" data-testid="watu-section">
        <div className="text-center mb-12">
          <div className="text-[11px] uppercase tracking-[0.3em] text-[#29ABE2] font-bold mb-3">WATU Pay Rails · Crypto Only</div>
          <h2 className="font-display font-black text-4xl sm:text-5xl tracking-tighter">Pick your plan. Pay how you want.</h2>
          <p className="mt-4 text-[#B3B3B3] max-w-xl mx-auto">From $2/month. Pay in USDT, SZN on Cronos, or Airtel → USDT → SZN for Africa.</p>
        </div>

        <div className="flex flex-wrap justify-center gap-3 mb-10">
          {tiers.accepted.map(a => (<span key={a} className="inline-flex items-center gap-2 border border-[#22C55E]/40 text-[#22C55E] px-3 py-1.5 rounded-full text-xs"><ShieldCheck size={12}/> {a}</span>))}
          {tiers.rejected.map(a => (<span key={a} className="inline-flex items-center gap-2 border border-[#E50914]/40 text-[#E50914] px-3 py-1.5 rounded-full text-xs"><Ban size={12}/> No Banks / No Fiat</span>))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {tiers.global.map((t, i) => (
            <TierCard key={t.tier} t={t} featured={i===1} zone="Global" />
          ))}
        </div>

        <div className="mt-14 rounded-xl border border-[#29ABE2]/20 bg-gradient-to-br from-[#0F2027] via-[#0A0A0A] to-black p-8 sm:p-12" data-testid="watu-africa-block">
          <div className="grid md:grid-cols-5 gap-8">
            <div className="md:col-span-2">
              <div className="text-[11px] uppercase tracking-[0.3em] text-[#F5C518] font-bold">WATU · Africa</div>
              <h3 className="font-display font-black text-3xl tracking-tighter mt-3">Direct access for Kenya, Tanzania & South Africa.</h3>
              <p className="mt-4 text-sm text-[#B3B3B3] leading-relaxed">No Visa. No Mastercard. No banks. Buy USDT on Binance P2P with Airtel Money, swap to SZN on VVS Finance, paste the tx hash and you're in. Under 30 minutes.</p>
              <a href="https://app.thehustlerhaberdashery.com/watu" className="mt-6 inline-flex items-center gap-2 text-[#29ABE2] hover:text-white font-semibold text-sm" data-testid="watu-activate-link">
                Activate WATU link <ChevronRight size={16}/>
              </a>
            </div>
            <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {tiers.watu_africa.map((t) => (
                <div key={t.tier} className="rounded-lg border border-white/10 bg-black/40 p-5 hover-lift" data-testid={`watu-tier-${t.tier.replace(/\s+/g,'-')}`}>
                  <div className="text-[10px] uppercase tracking-widest text-[#F5C518] font-semibold">{t.tier}</div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="font-display font-black text-3xl">${t.price_usd}</span>
                    <span className="text-[11px] text-[#B3B3B3]">/ {t.price_sznx} SZN</span>
                  </div>
                  <div className="mt-3 text-xs text-[#B3B3B3]">{t.access}</div>
                  <Button className="mt-5 w-full bg-white/10 hover:bg-white/20 border border-white/15 rounded-md h-9 text-xs font-bold">Activate</Button>
                </div>
              ))}
              <div className="sm:col-span-3 mt-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {tiers.onramp_watu.map((step, i) => (
                  <div key={i} className="rounded border border-white/10 bg-black/30 p-3">
                    <div className="text-[10px] font-bold text-[#29ABE2]">STEP 0{i+1}</div>
                    <p className="mt-1.5 text-[11px] text-white/80 leading-snug">{step}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* ──────────────── ROKU STRIP ──────────────── */}
      <section className="relative mx-auto max-w-[1440px] px-4 sm:px-10 pb-16" data-testid="roku-strip">
        <div className="rounded-xl border border-white/10 bg-[#141414] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-12 h-12 rounded bg-[#6A0DAD] grid place-items-center font-display font-black text-lg">R</div>
            <div>
              <div className="text-xs uppercase tracking-widest text-[#B3B3B3] font-semibold">Now on Roku</div>
              <div className="font-display font-bold text-xl mt-1">Channel 858946 · Code <span className="text-[#29ABE2]">PCRDTJV</span></div>
            </div>
          </div>
          <a href="https://my.roku.com/account/add" target="_blank" rel="noreferrer">
            <Button className="bg-[#29ABE2] hover:bg-[#1E8EC1] text-white rounded-md h-11 px-7 font-bold" data-testid="roku-cta">Add to Roku</Button>
          </a>
        </div>
      </section>

      {/* ──────────────── GLASS HOUSE STRIP ──────────────── */}
      <section className="relative mx-auto max-w-[1440px] px-4 sm:px-10 pb-8" data-testid="help-strip">
        <Link
          to="/help"
          className="group flex flex-wrap items-center justify-between gap-6 rounded-xl border border-[#F5C518]/30 bg-gradient-to-r from-[#F5C518]/10 via-[#0A0A0A] to-[#0A0A0A] p-6 sm:p-8 hover:border-[#F5C518]/60 transition"
          data-testid="landing-help-link"
        >
          <div className="flex items-center gap-5">
            <div className="w-12 h-12 rounded-full bg-[#F5C518]/15 border border-[#F5C518]/40 grid place-items-center font-display font-black text-[#F5C518] text-xl">?</div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#F5C518] font-bold">
                New here?
              </div>
              <div className="font-display font-black text-xl mt-1">
                How to Engage the <span className="text-[#F5C518]">T-1000</span>
              </div>
              <p className="text-xs text-white/55 mt-1 max-w-xl">
                Full onboarding · login flow · how to climb the leaderboard · full Federation nav map.
              </p>
            </div>
          </div>
          <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-white/60 group-hover:text-[#F5C518] transition">
            Open /help →
          </span>
        </Link>
      </section>

      <section className="relative mx-auto max-w-[1440px] px-4 sm:px-10 pb-16" data-testid="transparency-strip">
        <Link
          to="/transparency"
          className="group flex flex-wrap items-center justify-between gap-6 rounded-xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/40 via-[#0A0A0A] to-[#0A0A0A] p-6 sm:p-8 hover:border-emerald-400/60 transition"
          data-testid="transparency-link"
        >
          <div className="flex items-center gap-5">
            <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/40 grid place-items-center">
              <span className="relative flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
              </span>
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-emerald-400 font-bold">
                Glass House · Public Ledger
              </div>
              <div className="font-display font-black text-xl mt-1">
                Don't trust us. <span className="text-emerald-400">Watch the ledger.</span>
              </div>
              <p className="text-xs text-white/55 mt-1 max-w-xl">
                Every USDC inflow · every SZN mined · every Law trigger — live, on-chain, anonymized, unauthenticated.
              </p>
            </div>
          </div>
          <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-white/60 group-hover:text-emerald-400 transition">
            Open /transparency →
          </span>
        </Link>
      </section>

      <SovereignSeal />
    </div>
  );
}

/* ──────────────── Shared bits ──────────────── */

function Section({ id, eyebrow, title, subtitle, children }) {
  return (
    <section id={id} className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-14">
      <div className="mb-6 flex items-end justify-between gap-6 flex-wrap">
        <div>
          {eyebrow && <div className="text-[11px] uppercase tracking-[0.3em] text-[#E50914] font-bold">{eyebrow}</div>}
          <h2 className="font-display font-black text-3xl sm:text-4xl tracking-tighter mt-2">{title}</h2>
          {subtitle && <p className="mt-2 text-sm text-[#B3B3B3] max-w-2xl">{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function HorizontalStrip({ children, ...rest }) {
  return (
    <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory hide-scroll -mx-4 sm:-mx-10 px-4 sm:px-10 pb-2" {...rest}>
      {children}
    </div>
  );
}

function TierCard({ t, featured, zone }) {
  return (
    <div className={`relative rounded-xl p-8 ${featured ? "bg-gradient-to-b from-[#1A1A1A] to-[#0F0F0F] border border-[#29ABE2]/40" : "bg-[#141414] border border-white/10"}`} data-testid={`tier-${t.tier.replace(/\s+/g,'-')}`}>
      {featured && <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-[#29ABE2] text-black text-[10px] font-black uppercase tracking-widest">Most Popular</div>}
      <div className="text-[10px] uppercase tracking-[0.3em] text-[#B3B3B3] font-bold">{zone}</div>
      <h3 className="font-display font-black text-2xl mt-2">{t.tier}</h3>
      <div className="mt-6 flex items-baseline gap-2">
        <span className="font-display font-black text-5xl">${t.price_usd}</span>
        <span className="text-sm text-[#B3B3B3]">/ mo</span>
      </div>
      <div className="mt-1 text-xs text-[#B3B3B3]">or {t.price_sznx} SZN · Cronos</div>
      <ul className="mt-6 space-y-3 text-sm">
        <Feature ok>{t.access}</Feature>
        <Feature ok>All Free IPTV channels</Feature>
        <Feature ok>SZN Watch-to-Earn</Feature>
        <Feature ok>Roku + Web + Mobile</Feature>
      </ul>
      <Link to="/register" className="block mt-8" data-testid={`tier-cta-${t.tier.replace(/\s+/g,'-')}`}>
        <Button className={`w-full rounded-md h-11 font-bold ${featured ? "bg-[#E50914] hover:bg-[#F40612] text-white" : "bg-white text-black hover:bg-white/90"}`}>Start Free Trial</Button>
      </Link>
    </div>
  );
}

function Feature({ ok, children }) {
  return (
    <li className="flex items-start gap-2 text-[#E5E5E5]">
      <Check size={16} className="text-[#22C55E] shrink-0 mt-0.5"/>
      <span>{children}</span>
    </li>
  );
}
