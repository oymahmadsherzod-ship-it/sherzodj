export class ApiError extends Error {
  status: number;
  detail: string;
  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
    this.detail = detail;
  }
}

export function apiBase() {
  return (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
}

export function apiUrl(path: string) {
  return `${apiBase()}/api${path}`;
}

export function mediaUrl(url?: string | null) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `${apiBase()}${url.startsWith("/") ? url : `/${url}`}`;
}

export function setToken(token: string) {
  sessionStorage.setItem("mlm_token", token);
}

export function clearToken() {
  sessionStorage.removeItem("mlm_token");
}

export async function api<T>(path: string, body?: unknown, method?: string): Promise<T> {
  const headers: Record<string, string> = {};
  const token = sessionStorage.getItem("mlm_token");
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  const response = await fetch(apiUrl(path), {
    method: method || (body !== undefined ? "POST" : "GET"),
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (response.status === 402) {
    window.dispatchEvent(new CustomEvent("mlm-upgrade", { detail: data?.detail || "pro" }));
    throw new ApiError(402, data?.detail || "pro");
  }
  if (!response.ok) {
    const detail = typeof data?.detail === "string" ? data.detail : "error";
    throw new ApiError(response.status, detail);
  }
  return data as T;
}

export async function download(path: string, filename: string) {
  const headers: Record<string, string> = {};
  const token = sessionStorage.getItem("mlm_token");
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(apiUrl(path), { headers });
  if (!response.ok) throw new ApiError(response.status, "download");
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
