import type { Pagination } from "./types";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000").replace(/\/$/, "");
export const TOKEN_KEY = "docslot_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // storage can be unavailable in private mode; ignore
  }
}

export type ApiFieldError = { path: string; message: string };

export type ApiResult<T> = {
  ok: boolean;
  status: number;
  data: T | null;
  message: string;
  errors?: ApiFieldError[];
  pagination?: Pagination;
  summary?: Record<string, number>;
  raw: Record<string, unknown> | null;
};

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  token?: string | null;
  signal?: AbortSignal;
};

/**
 * Small fetch wrapper around the DocSlot API.
 * - Attaches the JWT from localStorage as `Authorization: Bearer <token>`.
 * - Never throws for HTTP/network errors; callers get a predictable result.
 */
export async function api<T = unknown>(path: string, options: RequestOptions = {}): Promise<ApiResult<T>> {
  const { method = "GET", body, signal } = options;
  const token = options.token === undefined ? getToken() : options.token;

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal,
    });

    let json: Record<string, unknown> | null = null;
    try {
      json = (await res.json()) as Record<string, unknown>;
    } catch {
      json = null;
    }

    return {
      ok: res.ok && json?.success !== false,
      status: res.status,
      data: (json?.data as T) ?? null,
      message: typeof json?.message === "string" ? json.message : res.ok ? "Success" : "Something went wrong. Please try again.",
      errors: Array.isArray(json?.errors) ? (json.errors as ApiFieldError[]) : undefined,
      pagination: (json?.pagination as Pagination) ?? undefined,
      summary: (json?.summary as Record<string, number>) ?? undefined,
      raw: json,
    };
  } catch (err) {
    if ((err as { name?: string }).name === "AbortError") {
      return { ok: false, status: -1, data: null, message: "Request cancelled.", raw: null };
    }
    return {
      ok: false,
      status: 0,
      data: null,
      message: "Could not reach the server. Please check your connection and try again.",
      raw: null,
    };
  }
}

/** Builds a query string, skipping empty values. */
export function qs(params: Record<string, string | number | boolean | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const str = search.toString();
  return str ? `?${str}` : "";
}
