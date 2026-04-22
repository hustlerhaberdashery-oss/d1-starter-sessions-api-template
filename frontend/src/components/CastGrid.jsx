import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Play, MapPin, Film } from "lucide-react";
import { useNavigate } from "react-router-dom";

/**
 * CastGrid — landing-page section showcasing the 5 Hustler Haberdashery LLC
 * cast members. Each card has a poster, accent stripe, role, origin, bio,
 * and a "Tune In" CTA that scrolls to Shugify (or navigates to module).
 */
export default function CastGrid() {
  const [roster, setRoster] = useState([]);
  const [production, setProduction] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    api.get("/content/cast").then((r) => {
      setRoster(r.data.cast || []);
      setProduction(r.data.production || "");
    }).catch(() => {});
  }, []);

  if (!roster.length) return null;

  const tuneIn = (c) => {
    navigate(`/cast/${c.id}`);
  };

  return (
    <section className="mx-auto max-w-[1440px] px-4 sm:px-10 py-16 sm:py-20" data-testid="cast-grid-section">
      <div className="flex items-end justify-between flex-wrap gap-4 mb-8">
        <div>
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#F5C518] font-bold">
            The Roster · Active Signal
          </div>
          <h2 className="font-display font-black text-3xl sm:text-4xl lg:text-5xl tracking-tighter mt-2">
            The Cast
          </h2>
          <p className="text-sm text-[#B3B3B3] mt-2 max-w-xl">
            Every seat on the mainframe. Every voice in the rotation. Produced by{" "}
            <span className="text-white">{production || "Hustler Haberdashery LLC"}</span>.
          </p>
        </div>
        <div className="text-[10px] uppercase tracking-widest font-mono text-[#B3B3B3]">
          {roster.length} active · {production || "Hustler Haberdashery LLC"}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
        {roster.map((c, i) => (
          <article
            key={c.id}
            className="group relative rounded-lg overflow-hidden border border-white/10 bg-[#0f0f0f] hover-lift"
            style={{ animationDelay: `${i * 60}ms` }}
            data-testid={`cast-card-${c.id}`}
          >
            {/* Poster · real image if provided, else branded monogram placeholder */}
            <div className="relative aspect-[3/4] overflow-hidden">
              {c.image ? (
                <div
                  role="img"
                  aria-label={c.name}
                  className="w-full h-full transition-transform duration-700 group-hover:scale-[1.05]"
                  style={{
                    backgroundImage: `url(${c.image})`,
                    backgroundSize: c.image_scale || "cover",
                    backgroundPosition: c.image_position || "center",
                    backgroundRepeat: "no-repeat",
                  }}
                  data-testid={`cast-image-${c.id}`}
                />
              ) : (
                <div
                  className="w-full h-full grid place-items-center relative transition-transform duration-700 group-hover:scale-105"
                  style={{
                    background: `radial-gradient(circle at 50% 35%, ${c.accent}35 0%, #0a0a0a 70%)`,
                  }}
                  data-testid={`cast-monogram-${c.id}`}
                >
                  {/* Subtle lore noise texture */}
                  <div
                    className="absolute inset-0 opacity-[0.08] mix-blend-overlay"
                    style={{
                      backgroundImage:
                        "repeating-linear-gradient(0deg, transparent 0, transparent 2px, rgba(255,255,255,0.4) 2px, rgba(255,255,255,0.4) 3px)",
                    }}
                  />
                  <span
                    className="font-display font-black tracking-tighter leading-none select-none"
                    style={{
                      fontSize: "clamp(5rem, 12vw, 8.5rem)",
                      color: c.accent,
                      textShadow: `0 0 40px ${c.accent}66`,
                      letterSpacing: "-0.06em",
                    }}
                  >
                    {c.monogram || c.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                  </span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
              {/* Accent stripe */}
              <div
                className="absolute left-0 top-0 bottom-0 w-1"
                style={{ background: c.accent }}
              />
              {/* Seat badge */}
              <div className="absolute top-3 right-3 text-[9px] uppercase tracking-widest font-mono px-2 py-1 rounded bg-black/60 backdrop-blur-sm text-white/80 border border-white/10">
                Seat {c.seat}
              </div>
              {/* Name overlay */}
              <div className="absolute bottom-0 left-0 right-0 p-4">
                <div
                  className="text-[9px] uppercase tracking-[0.3em] font-bold mb-1"
                  style={{ color: c.accent }}
                >
                  {c.role}
                </div>
                <h3 className="font-display font-black text-lg leading-tight text-white">
                  {c.name}
                </h3>
                <div className="flex items-center gap-1 mt-1 text-[10px] text-white/70 font-mono">
                  <MapPin size={10} />
                  <span>{c.origin}</span>
                </div>
              </div>
            </div>

            {/* Bio + CTA */}
            <div className="p-4 space-y-3">
              <p className="text-xs text-[#B3B3B3] leading-relaxed line-clamp-4">
                {c.bio}
              </p>
              <button
                onClick={() => tuneIn(c)}
                className="w-full h-9 rounded border border-white/10 hover:border-white/30 bg-transparent text-white font-mono uppercase tracking-[0.2em] text-[10px] flex items-center justify-center gap-1.5 transition"
                data-testid={`cast-tune-in-${c.id}`}
              >
                <Play size={10} fill="currentColor" /> Tune In
              </button>
            </div>
          </article>
        ))}
      </div>

      {/* Production footnote */}
      <div className="mt-6 text-center text-[10px] uppercase tracking-[0.3em] font-mono text-white/30">
        <Film size={10} className="inline mr-1 -mt-0.5" />
        Under the Seal of {production || "Hustler Haberdashery LLC"}
      </div>
    </section>
  );
}
