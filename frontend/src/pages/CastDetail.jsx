import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { api } from "@/lib/api";
import { ArrowLeft, MapPin, Play, Disc3, Film, BadgeCheck, ExternalLink } from "lucide-react";
import Navbar from "@/components/Navbar";
import DspVerifier from "@/components/music/DspVerifier";

export default function CastDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    setData(null);
    setNotFound(false);
    api.get(`/content/cast/${id}`)
      .then((r) => setData(r.data))
      .catch((e) => {
        if (e?.response?.status === 404) setNotFound(true);
      });
  }, [id]);

  if (notFound) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] text-white">
        <Navbar />
        <div className="mx-auto max-w-2xl px-6 py-24 text-center">
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#E50914] font-bold">
            Signal Lost
          </div>
          <h1 className="font-display font-black text-4xl tracking-tighter mt-3">Cast Member Not Found</h1>
          <p className="text-[#B3B3B3] mt-3 text-sm">That seat is empty on the mainframe.</p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded border border-white/15 hover:border-white/30 px-4 py-2 text-sm font-mono uppercase tracking-widest"
          >
            <ArrowLeft size={14} /> Back to The Roster
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] text-white">
        <Navbar />
        <div className="mx-auto max-w-[1440px] px-6 py-24 text-center text-[#B3B3B3] font-mono text-xs uppercase tracking-widest">
          Loading frequency…
        </div>
      </div>
    );
  }

  const { member, signature_track, discography, filmography } = data;

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white pb-28" data-testid={`cast-detail-${member.id}`}>
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/5">
        <div className="absolute inset-0">
          {member.image ? (
            <div
              className="w-full h-full opacity-40"
              style={{
                backgroundImage: `url(${member.image})`,
                backgroundSize: member.image_scale || "cover",
                backgroundPosition: member.image_position || "center",
                backgroundRepeat: "no-repeat",
              }}
              aria-hidden
            />
          ) : (
            <div
              className="w-full h-full"
              style={{
                background: `radial-gradient(circle at 30% 40%, ${member.accent}44 0%, #0A0A0A 70%)`,
              }}
              aria-hidden
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/70 to-transparent" />
          <div
            className="absolute inset-0"
            style={{ background: `linear-gradient(90deg, ${member.accent}22 0%, transparent 60%)` }}
          />
        </div>
        <div className="relative mx-auto max-w-[1440px] px-4 sm:px-10 pt-20 pb-16 lg:pt-28">
          <button
            onClick={() => navigate(-1)}
            className="mb-6 inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] font-mono text-white/60 hover:text-white"
            data-testid="cast-detail-back"
          >
            <ArrowLeft size={12} /> Back
          </button>
          <div className="flex flex-wrap items-end gap-10">
            {member.image ? (
              <div
                className="w-40 sm:w-56 aspect-[3/4] rounded-lg border-2 overflow-hidden"
                style={{
                  borderColor: `${member.accent}66`,
                  backgroundImage: `url(${member.image})`,
                  backgroundSize: member.image_scale || "cover",
                  backgroundPosition: member.image_position || "center",
                  backgroundRepeat: "no-repeat",
                }}
                role="img"
                aria-label={member.name}
              />
            ) : (
              <div
                className="w-40 sm:w-56 aspect-[3/4] rounded-lg border-2 grid place-items-center relative overflow-hidden"
                style={{
                  borderColor: `${member.accent}66`,
                  background: `radial-gradient(circle at 50% 35%, ${member.accent}30 0%, #0a0a0a 75%)`,
                }}
                data-testid="cast-detail-monogram"
              >
                <div
                  className="absolute inset-0 opacity-[0.08] mix-blend-overlay"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(0deg, transparent 0, transparent 2px, rgba(255,255,255,0.4) 2px, rgba(255,255,255,0.4) 3px)",
                  }}
                />
                <span
                  className="font-display font-black leading-none select-none"
                  style={{
                    fontSize: "clamp(6rem, 12vw, 9rem)",
                    color: member.accent,
                    textShadow: `0 0 40px ${member.accent}66`,
                    letterSpacing: "-0.06em",
                  }}
                >
                  {member.monogram ||
                    member.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                </span>
              </div>
            )}
            <div className="max-w-xl">
              <div
                className="text-[10px] uppercase tracking-[0.3em] font-bold"
                style={{ color: member.accent }}
                data-testid="cast-detail-role"
              >
                {member.role} · Seat {member.seat}
              </div>
              <h1 className="font-display font-black text-4xl sm:text-5xl lg:text-6xl tracking-tighter mt-3 leading-none" data-testid="cast-detail-name">
                {member.name}
              </h1>
              <div className="flex items-center gap-2 mt-4 text-sm text-white/70 font-mono">
                <MapPin size={14} />
                <span>{member.origin}</span>
              </div>
              <p className="text-[#B3B3B3] mt-5 leading-relaxed text-sm sm:text-base">
                {member.bio}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Signature Track */}
      {signature_track && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-10 pt-12" data-testid="cast-detail-signature">
          <div className="text-[10px] uppercase tracking-[0.3em] font-bold mb-4" style={{ color: member.accent }}>
            Signature Track
          </div>
          <div
            className="rounded-xl border p-6 flex items-center gap-6 flex-wrap"
            style={{ borderColor: `${member.accent}44`, background: `${member.accent}0A` }}
          >
            <div
              className="w-16 h-16 rounded grid place-items-center shrink-0"
              style={{ background: `${member.accent}22`, border: `1px solid ${member.accent}55` }}
            >
              <Disc3 size={22} color={member.accent} className="animate-[spin_6s_linear_infinite]" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-display font-black text-2xl tracking-tighter">{signature_track.title}</div>
              <div className="text-xs text-[#B3B3B3] font-mono mt-1">
                {signature_track.artist} · {signature_track.duration}
              </div>
            </div>
            <Link
              to="/#shugify"
              className="inline-flex items-center gap-2 px-5 h-11 rounded-md font-mono uppercase tracking-widest text-[11px]"
              style={{ background: member.accent, color: "#000" }}
              data-testid="cast-detail-play-signature"
            >
              <Play size={12} fill="currentColor" /> Play in Shugify
            </Link>
          </div>
        </section>
      )}

      {/* Verified Release · Distributor-registered catalog */}
      {member.signature_release && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-10 pt-12" data-testid="cast-detail-verified-release">
          <div className="text-[10px] uppercase tracking-[0.3em] font-bold text-emerald-400 mb-4 flex items-center gap-2">
            <BadgeCheck size={12} /> Verified Release · Distributor Intake
          </div>
          <div className="rounded-xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/30 via-[#0A0A0A] to-[#0A0A0A] p-6 flex items-start gap-6 flex-wrap">
            <div className="w-12 h-12 rounded bg-emerald-500/15 border border-emerald-500/40 grid place-items-center shrink-0">
              <BadgeCheck size={20} className="text-emerald-400" />
            </div>
            <div className="flex-1 min-w-[260px]">
              <div className="font-display font-black text-xl tracking-tighter">
                {member.signature_release.title}
              </div>
              <div className="text-[11px] text-white/70 font-mono mt-1">
                {member.signature_release.type}
                {member.signature_release.release_date && ` · Released ${member.signature_release.release_date}`}
                {member.signature_release.followers && ` · ${member.signature_release.followers} followers`}
              </div>
              {member.signature_release.alt_credit && (
                <div className="text-[10px] text-white/50 font-mono italic mt-1">
                  {member.signature_release.alt_credit}
                </div>
              )}
              {member.signature_release.motto && (
                <div className="text-[11px] text-emerald-300/90 font-mono mt-2">
                  "{member.signature_release.motto}"
                </div>
              )}

              {/* UPC / Physical UPC badges */}
              {(member.signature_release.upc || member.signature_release.physical_upc) && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {member.signature_release.upc && (
                    <span className="px-2 py-1 rounded bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[10px] font-mono uppercase tracking-widest" data-testid="cast-upc">
                      UPC {member.signature_release.upc}
                    </span>
                  )}
                  {member.signature_release.physical_upc && (
                    <span className="px-2 py-1 rounded bg-white/5 border border-white/15 text-white/70 text-[10px] font-mono uppercase tracking-widest">
                      Physical UPC {member.signature_release.physical_upc}
                    </span>
                  )}
                  {member.signature_release.hashtag && (
                    <span className="px-2 py-1 rounded bg-[#E50914]/10 border border-[#E50914]/40 text-[#FF5A63] text-[10px] font-mono uppercase tracking-widest">
                      {member.signature_release.hashtag}
                    </span>
                  )}
                </div>
              )}
            </div>

            {member.signature_release.link && (
              <a
                href={member.signature_release.link}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 h-11 rounded-md bg-emerald-500 hover:bg-emerald-400 text-black font-mono uppercase tracking-widest text-[11px] font-bold shrink-0"
                data-testid="cast-detail-release-link"
              >
                Stream <ExternalLink size={12} />
              </a>
            )}
          </div>

          {/* Forensic Interoperability · DSP Verification Bridge */}
          {member.signature_release.upc && (
            <DspVerifier
              upc={member.signature_release.upc}
              isrc={member.signature_release.isrc}
              title={member.signature_release.title}
            />
          )}
        </section>
      )}

      {/* Discography */}
      {discography && discography.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-10 pt-12" data-testid="cast-detail-discography">
          <div className="text-[10px] uppercase tracking-[0.3em] font-bold text-[#F5C518] mb-4">
            Discography · {discography.length} Track{discography.length === 1 ? "" : "s"}
          </div>
          <div className="divide-y divide-white/5 border border-white/10 rounded-xl overflow-hidden bg-[#0f0f0f]">
            {discography.map((t, i) => (
              <div
                key={t.id}
                className="flex items-center justify-between px-4 py-3 hover:bg-white/5 transition"
                data-testid={`cast-track-${t.id}`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="text-xs text-white/40 font-mono w-5 text-right">{i + 1}</span>
                  <div
                    className="w-10 h-10 rounded grid place-items-center shrink-0"
                    style={{ background: `${member.accent}18`, border: `1px solid ${member.accent}44` }}
                  >
                    <Play size={14} color={member.accent} fill="currentColor" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-sm truncate">{t.title}</div>
                    <div className="text-[10px] text-[#B3B3B3] font-mono truncate">{t.artist}</div>
                  </div>
                </div>
                <div className="text-[10px] font-mono text-white/40 shrink-0">{t.duration}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Filmography */}
      {filmography && filmography.length > 0 && (
        <section className="mx-auto max-w-[1440px] px-4 sm:px-10 pt-12" data-testid="cast-detail-filmography">
          <div className="text-[10px] uppercase tracking-[0.3em] font-bold text-[#29ABE2] mb-4 flex items-center gap-2">
            <Film size={12} /> Filmography
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {filmography.map((f) => (
              <div
                key={f.id}
                className="relative rounded-lg overflow-hidden border border-white/10 bg-[#0f0f0f] hover-lift"
                data-testid={`cast-film-${f.id}`}
              >
                <div className="aspect-[3/4] overflow-hidden">
                  <img src={f.image} alt={f.title} className="w-full h-full object-cover" loading="lazy" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-3">
                  <div className="text-[9px] uppercase tracking-widest font-mono text-white/60">
                    {f.role} {f.year ? `· ${f.year}` : ""}
                  </div>
                  <div className="font-display font-bold text-sm mt-0.5 truncate">{f.title}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Footer · back to roster */}
      <div className="mx-auto max-w-[1440px] px-4 sm:px-10 pt-16 pb-8 text-center">
        <Link
          to="/#cast-grid-section"
          className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] font-mono text-white/40 hover:text-white"
          data-testid="cast-detail-roster-link"
        >
          <ArrowLeft size={10} /> Back to The Roster · {filmography?.[0]?.title ? "Hustler Haberdashery LLC" : "LLC"}
        </Link>
      </div>
    </div>
  );
}
