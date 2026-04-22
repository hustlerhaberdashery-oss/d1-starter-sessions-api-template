import React, { useEffect, useState } from "react";
import { api, formatApiError } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { Radio, Send, ExternalLink, AlertTriangle, CheckCircle2, Hash } from "lucide-react";

/**
 * DecreeWarRoom — Admin-only panel for issuing Sovereign Decrees to the
 * Bluesky network. Visible to all vassals (for the recent-feed), but the
 * compose box only appears for admins.
 */
export default function DecreeWarRoom() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [channel, setChannel] = useState(null);
  const [recent, setRecent] = useState([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [hashtags, setHashtags] = useState("#SZN #HustlerHaberdashery");
  const [urgent, setUrgent] = useState(false);
  const [broadcast, setBroadcast] = useState(true);
  const [posting, setPosting] = useState(false);

  const refresh = async () => {
    try {
      const [c, r] = await Promise.all([
        api.get("/decree/channel"),
        api.get("/decree/recent"),
      ]);
      setChannel(c.data);
      setRecent(r.data.decrees || []);
    } catch {
      /* silent */
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !body.trim() || posting) return;
    setPosting(true);
    try {
      const { data } = await api.post("/decree/issue", {
        title: title.trim(),
        body: body.trim(),
        hashtags: hashtags.trim() || undefined,
        urgent,
        broadcast,
      });
      if (data.bluesky?.ok) {
        toast.success("Decree broadcast · live on Bluesky");
      } else if (data.bluesky && !data.bluesky.ok) {
        toast.error(`Bluesky rejected: ${data.bluesky.error || "unknown"}`);
      } else {
        toast.success("Decree persisted (no broadcast)");
      }
      setTitle("");
      setBody("");
      setUrgent(false);
      await refresh();
    } catch (err) {
      toast.error(formatApiError(err?.response?.data?.detail || err.message));
    } finally {
      setPosting(false);
    }
  };

  if (!channel) return null;

  return (
    <section
      className="mx-auto max-w-[1440px] px-4 sm:px-10 pb-10"
      data-testid="decree-war-room"
    >
      <div className="flex items-end justify-between flex-wrap gap-4 mb-4">
        <div>
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#4D8BFF] font-bold flex items-center gap-2">
            <Radio size={12} className="animate-pulse" /> Decree War Room · Protocol Blue
          </div>
          <h2 className="font-display font-black text-2xl sm:text-3xl tracking-tighter mt-1">
            The Sovereign Voice
          </h2>
          <p className="text-xs text-[#B3B3B3] mt-1 max-w-2xl">
            Broadcast directly to the public via Bluesky · free alternative to the paywalled X API.
          </p>
        </div>
        <div className="text-right">
          <div className="text-[10px] font-mono uppercase tracking-widest text-white/40">Channel</div>
          {channel.profile_url ? (
            <a
              href={channel.profile_url}
              target="_blank"
              rel="noreferrer"
              className="text-[#4D8BFF] hover:text-[#7BA8FF] font-mono text-xs inline-flex items-center gap-1.5"
              data-testid="decree-channel-link"
            >
              @{channel.handle} <ExternalLink size={10} />
            </a>
          ) : (
            <span className="text-white/40 text-xs font-mono">offline</span>
          )}
          <div
            className={`mt-1 inline-flex items-center gap-1.5 text-[9px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-full ${
              channel.live
                ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-400"
                : "bg-zinc-800 text-zinc-500 border border-zinc-700"
            }`}
            data-testid="decree-channel-status"
          >
            {channel.live ? <CheckCircle2 size={10} /> : <AlertTriangle size={10} />}
            {channel.live ? "LIVE" : "AWAITING CREDS"}
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,1fr)_360px] gap-4">
        {/* Compose (admin-only) */}
        {isAdmin ? (
          <form
            onSubmit={submit}
            className="rounded-xl border border-[#4D8BFF]/30 bg-gradient-to-br from-[#0A1230] via-[#0A0A0A] to-[#0A0A0A] p-5"
            data-testid="decree-compose"
          >
            <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#4D8BFF] font-bold mb-3">
              Issue Decree
            </div>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value.slice(0, 80))}
              placeholder="Decree Title · will render UPPERCASE"
              className="w-full bg-[#0A0A0A] border border-white/10 rounded-md px-3 h-10 text-sm font-display font-bold placeholder-white/30 focus:border-[#4D8BFF] outline-none"
              data-testid="decree-title-input"
              maxLength={80}
            />
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value.slice(0, 2000))}
              placeholder="Body of the Decree · public broadcast (300-char Bluesky truncation)"
              rows={4}
              className="mt-2 w-full bg-[#0A0A0A] border border-white/10 rounded-md p-3 text-sm placeholder-white/30 focus:border-[#4D8BFF] outline-none resize-none"
              data-testid="decree-body-input"
              maxLength={2000}
            />
            <div className="mt-2 flex items-center gap-2">
              <Hash size={12} className="text-white/40" />
              <input
                value={hashtags}
                onChange={(e) => setHashtags(e.target.value)}
                placeholder="#SZN #HustlerHaberdashery"
                className="flex-1 bg-transparent border-b border-white/10 text-xs font-mono text-white/70 h-8 focus:border-[#4D8BFF] outline-none"
                data-testid="decree-hashtags-input"
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-4 text-[11px] font-mono text-white/70">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={urgent}
                    onChange={(e) => setUrgent(e.target.checked)}
                    data-testid="decree-urgent-checkbox"
                  />
                  urgent <span className="text-white/30">(🚨 prefix)</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={broadcast}
                    onChange={(e) => setBroadcast(e.target.checked)}
                    data-testid="decree-broadcast-checkbox"
                  />
                  broadcast to Bluesky
                </label>
              </div>
              <button
                type="submit"
                disabled={!title.trim() || !body.trim() || posting}
                className="inline-flex items-center gap-2 px-5 h-10 rounded-md bg-[#4D8BFF] hover:bg-[#6BA0FF] disabled:bg-[#4D8BFF]/40 disabled:cursor-not-allowed text-white font-mono uppercase tracking-widest text-[11px] font-bold"
                data-testid="decree-submit-btn"
              >
                <Send size={12} /> {posting ? "Broadcasting…" : "Issue Decree"}
              </button>
            </div>
          </form>
        ) : (
          <div className="rounded-xl border border-white/10 bg-[#0A0A0A] p-8 text-center">
            <div className="text-[10px] font-mono uppercase tracking-widest text-white/40 mb-2">
              Admin-Only
            </div>
            <div className="text-white/70 text-sm">
              Only the Suzerain may issue Decrees. Recent broadcasts are public below.
            </div>
          </div>
        )}

        {/* Recent feed */}
        <div
          className="rounded-xl border border-white/10 bg-[#0A0A0A] p-4 max-h-[420px] overflow-auto"
          data-testid="decree-recent"
        >
          <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-white/50 font-bold mb-3 sticky top-0 bg-[#0A0A0A] py-1">
            Recent Broadcasts · {recent.length}
          </div>
          {recent.length === 0 ? (
            <div className="text-[11px] text-white/40 font-mono italic py-8 text-center">
              No decrees yet · compose the first.
            </div>
          ) : (
            <div className="space-y-2">
              {recent.map((d) => (
                <article
                  key={d.id}
                  className="rounded-md border border-white/5 bg-[#141414] p-3 hover:border-[#4D8BFF]/40 transition"
                  data-testid={`decree-row-${d.id.slice(0, 8)}`}
                >
                  <div className="flex items-center gap-2">
                    {d.urgent && <span className="text-red-400 text-sm">🚨</span>}
                    <span className="font-display font-bold text-sm truncate flex-1">
                      {d.title}
                    </span>
                    <span
                      className={`text-[9px] font-mono uppercase tracking-widest px-1.5 py-0.5 rounded ${
                        d.bluesky_ok
                          ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                          : "bg-zinc-700 text-zinc-400 border border-zinc-600"
                      }`}
                    >
                      {d.bluesky_ok ? "LIVE" : "INTERNAL"}
                    </span>
                  </div>
                  <div className="text-[11px] text-white/60 mt-1 line-clamp-2">{d.body}</div>
                  <div className="mt-1 flex items-center justify-between text-[9px] font-mono text-white/40">
                    <span>{new Date(d.created_at).toLocaleString()}</span>
                    {d.bluesky_web_url && (
                      <a
                        href={d.bluesky_web_url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#4D8BFF] hover:text-[#7BA8FF] inline-flex items-center gap-1"
                      >
                        view <ExternalLink size={9} />
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
