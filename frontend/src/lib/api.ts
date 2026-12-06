const DEVELOPMENT_API_BASE = "http://localhost:8000/api/v1";

/** API base URL is injected at build time. Production never falls back to localhost. */
export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (configured) {
    const normalized = configured.replace(/\/$/, "");
    if (process.env.NODE_ENV === "production") {
      try {
        const url = new URL(normalized);
        const hostname = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
        if (
          url.protocol !== "https:" ||
          url.username !== "" ||
          url.password !== "" ||
          hostname.includes("*") ||
          ["localhost", "127.0.0.1", "::1", "10.0.2.2"].includes(hostname)
        ) {
          return "";
        }
      } catch {
        return "";
      }
    }
    return normalized;
  }
  return process.env.NODE_ENV === "development" ? DEVELOPMENT_API_BASE : "";
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("bv_access_token");
}

export function setStoredToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem("bv_access_token", token);
  else localStorage.removeItem("bv_access_token");
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  let response: Response;
  const apiBase = getApiBaseUrl();
  if (!apiBase) {
    throw new ApiError(
      "BON VOYAGE API is not configured. Set NEXT_PUBLIC_API_BASE_URL to the deployed API URL.",
      0
    );
  }
  try {
    response = await fetch(`${apiBase}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      "Unable to reach BON VOYAGE API server. Please ensure the backend service is running.",
      0
    );
  }

  if (response.status === 204) {
    return {} as T;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(
      data.detail || data.message || `Request failed with status ${response.status}`,
      response.status
    );
  }
  return data as T;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}
