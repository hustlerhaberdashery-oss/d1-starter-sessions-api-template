import axios from "axios";

// SOVEREIGN-FRONTED HOSTS — when the SPA is served from any of these, all
// /api/* calls go to the SAME origin instead of the configured backend URL.
// The Cloudflare Workers in front of these domains (cerebro-sovereign-worker,
// szn-ghost-node) pass /api/* through to the FastAPI pod via a hardened
// FALLBACK_ORIGIN. This sidesteps any client-side DNS / extension issue
// with *.emergent.host because the browser never has to resolve it.
const SOVEREIGN_HOSTS = new Set([
  "suzerain.online",
  "www.suzerain.online",
  "thehustlerhaberdashery.com",
  "www.thehustlerhaberdashery.com",
]);

function resolveBackend() {
  const envUrl = process.env.REACT_APP_BACKEND_URL || "";
  if (typeof window !== "undefined" && window.location && window.location.host) {
    if (SOVEREIGN_HOSTS.has(window.location.host)) {
      // Same-origin — Cloudflare Worker handles the /api/* passthrough.
      return window.location.origin;
    }
  }
  return envUrl;
}

export const BACKEND_URL = resolveBackend();
export const API = `${BACKEND_URL}/api`;

export const TOKEN_KEY = "flixx_access_token";

// Endpoints that must NEVER carry a stale Authorization header — they
// are the auth surface itself. Attaching a stale Bearer token to these
// endpoints causes silent failures on token-rotation across deploys.
const AUTH_OPEN_PATHS = ["/auth/login", "/auth/register", "/auth/guest"];

export const api = axios.create({
  baseURL: API,
  // The Emergent K8s ingress (Cloudflare-fronted) injects `Access-Control-Allow-Origin: *`
  // on responses. With `withCredentials:true` browsers reject this combination and every
  // XHR fails. We use Bearer-token auth (Authorization header) instead — no cookies,
  // no credentials, the wildcard CORS works cleanly cross-origin (suzerain.online → api).
  withCredentials: false,
});

// Attach Authorization header if we have a cached access token (fallback for cookie issues).
// Skip the auth-open endpoints so stale tokens from a previous deploy can't poison a
// fresh login — the user's new credentials must always be evaluated on their own.
api.interceptors.request.use((cfg) => {
  const url = cfg.url || "";
  const isAuthOpen = AUTH_OPEN_PATHS.some((p) => url.startsWith(p) || url.endsWith(p));
  if (isAuthOpen) return cfg;
  const t = localStorage.getItem(TOKEN_KEY);
  if (t) cfg.headers = { ...cfg.headers, Authorization: `Bearer ${t}` };
  return cfg;
});

// Auto-evict stale tokens: if any authed request comes back 401, the token is no
// longer valid for this deploy. Clear it so the next page refresh boots into a
// clean unauthenticated state rather than looping on a dead token.
api.interceptors.response.use(
  (r) => r,
  (err) => {
    const status = err?.response?.status;
    const url = err?.config?.url || "";
    const isAuthOpen = AUTH_OPEN_PATHS.some((p) => url.startsWith(p) || url.endsWith(p));
    if (status === 401 && !isAuthOpen) {
      try { localStorage.removeItem(TOKEN_KEY); } catch {}
    }
    return Promise.reject(err);
  }
);

export function formatApiError(detail) {
  // Returns null (not a placeholder string) when there's nothing to format, so
  // callers can fall back to `err.message` (e.g., "Network Error") without
  // getting clobbered by a generic "Something went wrong" mask.
  if (detail == null) return null;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail))
    return detail.map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e))).filter(Boolean).join(" ");
  if (detail && typeof detail.msg === "string") return detail.msg;
  return String(detail);
}

// Build a human-readable error message from an axios failure. Inspects the
// full error shape (response status, body, network failure) so users see the
// actual cause instead of a placeholder.
export function describeAxiosError(err) {
  if (!err) return "Unknown error.";
  if (err.response) {
    const status = err.response.status;
    const fromDetail = formatApiError(err.response?.data?.detail);
    if (fromDetail) return `${fromDetail} (HTTP ${status})`;
    return `Request rejected · HTTP ${status}`;
  }
  // No response object = network-level failure (CORS, offline, blocked).
  if (err.request) {
    return `Network unreachable. ${err.message || "Check connection or browser extensions."}`;
  }
  return err.message || "Unexpected error.";
}
