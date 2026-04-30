import axios from "axios";

export const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({
  baseURL: API,
  // The Emergent K8s ingress (Cloudflare-fronted) injects `Access-Control-Allow-Origin: *`
  // on responses. With `withCredentials:true` browsers reject this combination and every
  // XHR fails. We use Bearer-token auth (Authorization header) instead — no cookies,
  // no credentials, the wildcard CORS works cleanly cross-origin (suzerain.online → api).
  withCredentials: false,
});

// Attach Authorization header if we have a cached access token (fallback for cookie issues)
api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem("flixx_access_token");
  if (t) cfg.headers = { ...cfg.headers, Authorization: `Bearer ${t}` };
  return cfg;
});

export function formatApiError(detail) {
  if (detail == null) return "Something went wrong. Please try again.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail))
    return detail.map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e))).filter(Boolean).join(" ");
  if (detail && typeof detail.msg === "string") return detail.msg;
  return String(detail);
}
