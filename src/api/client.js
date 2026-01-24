// API base url rules:
// - If VITE_API_BASE_URL is set -> use it.
// - In local dev (localhost/127.0.0.1) -> use same-origin `/api` (Vite proxy).
// - Otherwise (production) -> use `https://jobsahi.com/api`.
const DEFAULT_BASE_URL =
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")
    ? "/api"
    : "https://jobsahi.com/api";

export function getApiBaseUrl() {
  return import.meta.env.VITE_API_BASE_URL || DEFAULT_BASE_URL;
}

// Backward-compatible auth token accessor.
// Some files expect `getAuthToken()`.
export function getAuthToken() {
  return localStorage.getItem("jobsahi_admin_token") || "";
}

// Alias (in case any local edits referenced `AuthToken()`).
export const AuthToken = getAuthToken;

export function setAuthToken(token) {
  if (token) localStorage.setItem("jobsahi_admin_token", token);
  else localStorage.removeItem("jobsahi_admin_token");
}

async function request(path, { method = "GET", query, body, signal } = {}) {
  const baseUrl = getApiBaseUrl().replace(/\/$/, "");
  const url = new URL(baseUrl + path, window.location.origin);

  if (query && typeof query === "object") {
    Object.entries(query).forEach(([k, v]) => {
      if (v === undefined || v === null || v === "") return;
      url.searchParams.set(k, String(v));
    });
  }

  const headers = {
    "Content-Type": "application/json",
  };

  const token = getAuthToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(url.toString(), {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    signal,
  });

  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { status: false, message: "Non-JSON response", raw: text };
  }

  if (!res.ok) {
    const msg = data?.message || `HTTP ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  get: (path, opts) => request(path, { ...opts, method: "GET" }),
  post: (path, opts) => request(path, { ...opts, method: "POST" }),
};

