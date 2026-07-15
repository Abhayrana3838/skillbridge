// Small fetch wrapper shared by all client components. Reads the JWT from
// localStorage and attaches it as a Bearer token automatically.

export const SESSION_TIMEOUT_MS = 60 * 60 * 1000; // 1 hour

function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

export function refreshActivity() {
  if (typeof window === "undefined") return;
  localStorage.setItem("lastActivity", String(Date.now()));
}

export function isSessionExpired(): boolean {
  if (typeof window === "undefined") return false;
  const raw = localStorage.getItem("lastActivity");
  if (!raw) return false; // no activity recorded yet, don't expire
  return Date.now() - Number(raw) > SESSION_TIMEOUT_MS;
}

async function request(path: string, options: RequestInit = {}) {
  const token = getToken();
  refreshActivity(); // every API call counts as activity
  const res = await fetch(`/api/${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  get: (path: string) => request(path),
  post: (path: string, body?: any) => request(path, { method: "POST", body: JSON.stringify(body) }),
  patch: (path: string, body?: any) => request(path, { method: "PATCH", body: JSON.stringify(body) }),
  del: (path: string) => request(path, { method: "DELETE" }),
};

export function saveSession(token: string, user: any) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
  localStorage.setItem("lastActivity", String(Date.now()));
}

export function getSession() {
  if (typeof window === "undefined") return null;
  const token = localStorage.getItem("token");
  const userRaw = localStorage.getItem("user");
  if (!token || !userRaw) return null;
  if (isSessionExpired()) {
    clearSession();
    return null;
  }
  return { token, user: JSON.parse(userRaw) };
}

export function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  localStorage.removeItem("lastActivity");
}
