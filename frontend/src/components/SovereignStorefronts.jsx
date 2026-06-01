import React from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Film, BookOpen, GraduationCap, ShoppingBag, Sparkles, Ghost, Award, Shield, Music, Mic2, Newspaper, Tv2, Instagram, Radio, MonitorPlay } from "lucide-react"; // eslint-disable-line no-unused-vars

/**
 * <SovereignStorefronts /> — public-facing index of every Hustler
 * Haberdashery commercial property. Anchored on the Landing page so
 * inbound traffic can hit any storefront in one tap.
 *
 * Sources (all owner-operated):
 *   · thehustlerhaberdashery.vhx.tv  — flagship VHX OTT
 *   · lexloci.vhx.tv                 — Lex Loci · Sovereign Law catalog
 *   · godzgunpublishing.vhx.tv       — Godz Gun Publishing
 *   · nfttv.vhx.tv                   — NFT.TV
 *   · /sovereign-kindle              — Banned Book Protocol (Oracle Jellyfin)
 *   · /admirals-bridge               — Trading Masterclass (Suzerain Flixx)
 */

const STOREFRONTS = [
  {
    id: "haberdashery",
    name: "Hustler Haberdashery",
    href: "https://thehustlerhaberdashery.vhx.tv/browse",
    sub: "Flagship OTT · Sovereign Series",
    icon: Film,
    accent: "#F5C518",
    note: "Exodus, Documentaries, Sovereign Cinema",
  },
  {
    id: "lexloci",
    name: "Lex Loci",
    href: "https://lexloci.vhx.tv/browse",
    sub: "Sovereign Law Library",
    icon: BookOpen,
    accent: "#22D3EE",
    note: "Featuring · Exodus 2024 + Emerald Tablets bestseller by Willie Brown",
    featured_href: "https://lexloci.vhx.tv/products/exodus-2024",
    featured_label: "Watch Exodus 2024",
  },
  {
    id: "godzgun",
    name: "Godz Gun Publishing",
    href: "https://godzgunpublishing.vhx.tv/products",
    sub: "Sovereign Press · Hardcopy & Digital",
    icon: ShoppingBag,
    accent: "#E50914",
    note: "Doctrine. Theology. Tactical literature.",
  },
  {
    id: "nfttv",
    name: "NFT.TV",
    href: "https://nfttv.vhx.tv/browse",
    sub: "On-Chain Broadcast Channel",
    icon: Sparkles,
    accent: "#A855F7",
    note: "Mint-gated programming · token-licensed series",
  },
  {
    id: "kindle",
    name: "Sovereign Kindle",
    to: "/sovereign-kindle",
    sub: "Banned Book Protocol · Sovereign Vault",
    icon: BookOpen,
    accent: "#FCD34D",
    note: "Magazines, lost books & banned literature — streamed from the vault",
  },
  {
    id: "masterclass",
    name: "Shug White Masterclass",
    to: "/shug-white-masterclass",
    sub: "Investment Strategy · 3 Doctrines · The Real Shug White",
    icon: GraduationCap,
    accent: "#22C55E",
    note: "AI infrastructure · core-satellite · high-APY 2026. Authored by Shug White.",
  },
  {
    id: "scarecrow",
    name: "Operation Scarecrow",
    href: "https://operationscarecrow.vhx.tv/checkout/subscribe/purchase",
    sub: "Writ of Escheat · Subscription Channel",
    icon: Ghost,
    accent: "#84CC16",
    note: "Sovereign property under writ of escheat · join the channel + Telegram brief",
    featured_href: "https://t.me/+Ps4sKg_xloMxZmUx",
    featured_label: "Telegram Brief",
  },
  {
    id: "bingetvawards",
    name: "Binge TV Awards · 4K Mastercut",
    href: "https://nfttv.vhx.tv/videos/the-first-annual-binge-stream-tv-awards-4k-01",
    sub: "NFT.TV · First Annual · 2026",
    icon: Award,
    accent: "#F5C518",
    note: "Full 4K mastercut of the First Annual Binge Stream TV Awards. Music · Power · Sovereignty.",
  },
  {
    id: "emeraldtablets",
    name: "Emerald Tablets · Willie Brown",
    href: "https://lexloci.vhx.tv/browse",
    sub: "Lex Loci · Bestseller",
    icon: BookOpen,
    accent: "#10B981",
    note: "Freeing Yourself From Debt · Sovereign law primer · #1 bestseller on Lex Loci.",
  },
  {
    id: "sovereign-ip",
    name: "Sovereign IP Registry",
    to: "/sovereign-ip",
    sub: "Reclamation · TikTok shut us down. The signal cannot be blocked.",
    icon: Shield,
    accent: "#F5C518",
    note: "ULTRON config · CEREBRO init · TELETRAN sky-spy · BRC-20 sentinel · TikTok data reclamation.",
  },
  {
    id: "suzerain-feed",
    name: "Suzerain Feed",
    to: "/suzerain-feed",
    sub: "Reclaimed cultural signal · 11 bangers",
    icon: Instagram,
    accent: "#FF2A5C",
    note: "6 TikTok-banned doctrine drops + 5 Instagram cultural classics — canonical home.",
  },
  {
    id: "godzgun-channel",
    name: "GodzGun Media Channel",
    href: "https://thehustlerhaberdashery.vhx.tv/godzgun-media-channel",
    sub: "VHX · Long-form theology",
    icon: Mic2,
    accent: "#D4A24C",
    note: "Sovereign press — doctrine, theology, tactical literature in long-form video.",
  },
  {
    id: "brong-ahafo",
    name: "Brong Ahafo Badness",
    href: "https://open.spotify.com/album/67oad4NIEIIZ2WtsRxbRN4?si=DvaFH5IAT5aHuklcx_4KKw",
    sub: "Spotify · Founder Album",
    icon: Music,
    accent: "#1DB954",
    note: "Flagship Shugify album · streamed worldwide on Spotify.",
  },
  {
    id: "we-bad-catom",
    name: "WE BAD · Starboy Catom",
    href: "https://social.tunecore.com/linkShare?linkid=B0OeBSCDDQoaGWCGTf8jrg",
    sub: "TuneCore · Cross-DSP",
    icon: Radio,
    accent: "#F97316",
    note: "Suzerain affiliate artist · single distributed across every major DSP via TuneCore.",
  },
  {
    id: "twitch-live",
    name: "Twitch · Hustler Haberdashery",
    href: "https://www.twitch.tv/hustlerhaberdashery",
    sub: "Live Broadcast · 24/7",
    icon: Tv2,
    accent: "#9146FF",
    note: "Founder live streams, council voice broadcasts, sovereign discourse.",
  },
  {
    id: "restream-guest",
    name: "Guest Host · Restream Studio",
    href: "https://studio.restream.io/wmm-vqcn-xua",
    sub: "Multi-platform broadcast",
    icon: MonitorPlay,
    accent: "#22D3EE",
    note: "Drop into the Suzerain's live show as guest host · Restream-powered green room.",
  },
  {
    id: "wordpress-editorial",
    name: "Sovereign Editorial · WordPress",
    href: "https://thehustlershaberdashery.wordpress.com/strategic-jurisdictional-intelligencethe-unseen-framework-of-asset-protection-and-entity-structuring/",
    sub: "Strategic Jurisdictional Intelligence",
    icon: Newspaper,
    accent: "#21759B",
    note: "Long-form essays · Strategic Jurisdictional Intelligence: the unseen framework of asset protection and entity structuring.",
  },
];

export default function SovereignStorefronts() {
  return (
    <section
      className="relative mx-auto max-w-[1440px] px-4 sm:px-10 py-12"
      data-testid="sovereign-storefronts"
    >
      <div className="flex items-baseline justify-between mb-6 border-b border-zinc-800 pb-3">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#F5C518] font-bold mb-1">
            ⛨ Sovereign Storefronts · Owner-Operated Catalog
          </div>
          <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tighter text-white">
            Every channel. Every product. One sovereign roof.
          </h2>
        </div>
        <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 hidden sm:inline">
          {STOREFRONTS.length} properties
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {STOREFRONTS.map((s) => {
          const Icon = s.icon;
          const Wrapper = s.to ? Link : "a";
          const wrapperProps = s.to
            ? { to: s.to }
            : { href: s.href, target: "_blank", rel: "noopener noreferrer" };
          return (
            <Wrapper
              key={s.id}
              {...wrapperProps}
              className="group rounded-xl border border-zinc-800 bg-gradient-to-br from-zinc-950 to-black p-5 hover:border-[var(--accent)] transition-colors block"
              style={{ "--accent": s.accent }}
              data-testid={`storefront-${s.id}`}
            >
              <div className="flex items-start justify-between mb-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center"
                  style={{ background: `${s.accent}1A`, color: s.accent }}
                >
                  <Icon size={18} />
                </div>
                <ExternalLink size={12} className="text-zinc-600 group-hover:text-zinc-300 transition" />
              </div>
              <div className="font-display font-bold text-lg text-white leading-tight">
                {s.name}
              </div>
              <div className="text-[10px] font-mono uppercase tracking-widest mt-1" style={{ color: s.accent }}>
                {s.sub}
              </div>
              <p className="mt-3 text-[12px] text-zinc-400 leading-relaxed">{s.note}</p>
              {s.featured_href && (
                <a
                  href={s.featured_href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="mt-4 inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-black bg-[var(--accent)] hover:brightness-110 px-3 h-7 rounded-full font-bold"
                  style={{ "--accent": s.accent }}
                  data-testid={`storefront-${s.id}-featured`}
                >
                  ▶ {s.featured_label}
                </a>
              )}
            </Wrapper>
          );
        })}
      </div>

      <div className="mt-6 text-[10px] font-mono uppercase tracking-[0.3em] text-zinc-600 text-center">
        ⛨ All catalogs · owner-operated · no third-party marketplace gates
      </div>
    </section>
  );
}
