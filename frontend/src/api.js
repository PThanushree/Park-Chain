const BASE = "/api";
export const getToken = () => localStorage.getItem("token");

async function req(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data;
}

export const api = {
  get: (p) => req("GET", p),
  post: (p, b) => req("POST", p, b || {}),
  put: (p, b) => req("PUT", p, b),
  patch: (p, b) => req("PATCH", p, b),
  del: (p) => req("DELETE", p),
};

export const fmtDT = (d) => new Date(d).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
export const fmtNum = (n, d = 2) => Number(n).toLocaleString(undefined, { maximumFractionDigits: d });
