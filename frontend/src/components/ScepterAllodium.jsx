import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Crown, Download, Banknote, Scroll, ShieldCheck, FileText } from "lucide-react";

/**
 * ScepterAllodium — IP Allodium dashboard panel.
 * Surfaces both publishing vessels (HUSTLER HABERDASHERY LLC + GODZGUN PUBLISHING)
 * routing to the 3885 Conduit. Exposes the ASCAP Directive PDF for download.
 */
export default function ScepterAllodium() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    api.get("/scepter/allodium").then((r) => setData(r.data)).catch((e) => setErr(e));
  }, []);

  if (err) return null;
  if (!data) return null;

  const backend = process.env.REACT_APP_BACKEND_URL || "";

  return (
    <section
      className="mx-auto max-w-[1440px] px-4 sm:px-10 pb-10"
      data-testid="scepter-allodium"
    >
      <div className="flex items-end justify-between flex-wrap gap-4 mb-4">
        <div>
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#F5C518] font-bold flex items-center gap-2">
            <Crown size={12} /> The Scepter · IP Allodium
          </div>
          <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tighter mt-1">
            Publishing Vessels · 3885 Conduit
          </h2>
          <p className="text-xs text-[#B3B3B3] mt-1 max-w-2xl">
            Two entities, one Suzerain —{" "}
            <span className="text-white font-semibold">{data.suzerain}</span>{" "}
            (Writer IPI {data.writer_ipi}). Both route 100 % royalties to the same Bank of America account.
          </p>
        </div>
        <div className="text-[10px] font-mono uppercase tracking-widest text-white/40">
          Ledger · <span className="text-white/70">{data.ledger_id}</span>
        </div>
      </div>

      {/* Royalty Conduit strip */}
      <div
        className="mb-4 rounded-lg border border-amber-500/30 bg-gradient-to-r from-amber-950/25 via-[#0A0A0A] to-[#0A0A0A] p-4 flex items-center gap-4 flex-wrap"
        data-testid="scepter-conduit"
      >
        <div className="w-10 h-10 rounded-full bg-amber-500/15 border border-amber-500/40 grid place-items-center shrink-0">
          <Banknote size={16} className="text-amber-300" />
        </div>
        <div className="flex-1 min-w-[240px]">
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-amber-400/80 font-bold">
            {data.royalty_conduit.label}
          </div>
          <div className="font-display font-bold text-sm mt-0.5">{data.royalty_conduit.bank}</div>
          <div className="text-[11px] font-mono text-white/60 mt-0.5">
            Acct <span className="text-white">{data.royalty_conduit.account}</span> ·
            ABA <span className="text-white">{data.royalty_conduit.routing_aba}</span> ·
            {" "}{data.royalty_conduit.account_type}
          </div>
        </div>
      </div>

      {/* Entities grid */}
      <div className="grid md:grid-cols-2 gap-4" data-testid="scepter-entities">
        {data.entities.map((e) => (
          <article
            key={e.name}
            className="rounded-xl border border-white/10 bg-[#0A0A0A] p-5 hover:border-amber-500/30 transition"
            data-testid={`scepter-entity-${e.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
          >
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <div className="text-[9px] font-mono uppercase tracking-[0.3em] text-[#F5C518] font-bold">
                  {e.type}
                </div>
                <h3 className="font-display font-black text-lg leading-tight mt-1">{e.name}</h3>
              </div>
              <span className="text-[9px] font-mono uppercase tracking-widest text-emerald-400 border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 rounded">
                {e.status}
              </span>
            </div>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[11px] font-mono">
              {e.ein && <Row label="EIN" value={e.ein} />}
              {e.member_id && <Row label="Member ID" value={`#${e.member_id}`} />}
              {e.ipi_name_number && <Row label="IPI #" value={`#${e.ipi_name_number}`} />}
              {typeof e.registered_works === "number" && (
                <Row label="Works" value={e.registered_works.toLocaleString()} />
              )}
              {typeof e.cue_sheets === "number" && (
                <Row label="Cue Sheets" value={e.cue_sheets.toString()} />
              )}
              {typeof e.agreements === "number" && (
                <Row label="Agreements" value={e.agreements.toString()} />
              )}
              {e.publisher_share && <Row label="Publisher" value={e.publisher_share} />}
              {e.writer_share && <Row label="Writer" value={e.writer_share} />}
            </dl>

            {e.role && (
              <p className="mt-3 text-[11px] text-white/60 italic">{e.role}</p>
            )}

            {e.directive && (
              <a
                href={`${backend}${e.directive}`}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-2 px-4 h-10 rounded-md bg-amber-500 hover:bg-amber-400 text-black font-mono uppercase tracking-widest text-[10px] font-bold"
                data-testid={`scepter-download-${e.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`}
              >
                <Download size={12} /> ASCAP Directive · PDF
              </a>
            )}
          </article>
        ))}
      </div>

      {/* Doctrine footer */}
      <div className="mt-4 rounded-lg border border-white/10 bg-[#0A0A0A] p-4 flex items-start gap-3">
        <Scroll size={14} className="text-white/50 mt-0.5 shrink-0" />
        <div className="text-[11px] text-white/70 leading-relaxed">
          <span className="italic">{data.doctrine}</span>
          <div className="mt-2 flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-widest text-emerald-400/80">
            <ShieldCheck size={11} /> {data.legal_shield}
          </div>
        </div>
      </div>
    </section>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between border-b border-white/5 pb-1.5">
      <dt className="text-white/45">{label}</dt>
      <dd className="text-white/90 font-semibold">{value}</dd>
    </div>
  );
}
