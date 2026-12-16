import "server-only";
import { notFound, redirect } from "next/navigation";
import { getToken } from "./session";

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getToken();
  if (!token) redirect("/login");

  const res = await fetch(`${process.env.API_URL}${path}`, {
    ...init,
    cache: "no-store",
    headers: {
      ...init.headers,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (res.status === 401) redirect("/login");
  if (res.status === 404) notFound();
  if (!res.ok) throw new Error(`API ${path} failed (${res.status})`);
  return res.json() as Promise<T>;
}

export type SendResult<T> = { ok: true; data: T } | { ok: false; error: string };

function extractError(json: unknown): string | undefined {
  if (!json || typeof json !== "object") return undefined;
  const j = json as { message?: string; title?: string; errors?: Record<string, string[]> };
  if (j.message) return j.message;
  const first = j.errors ? Object.values(j.errors).flat()[0] : undefined;
  return first ?? j.title;
}

// For POST/PUT/DELETE. Returns the API's error message instead of throwing,
// so forms can show it.
export async function apiSend<T = unknown>(
  path: string,
  method: "POST" | "PUT" | "DELETE",
  body?: unknown
): Promise<SendResult<T>> {
  const token = await getToken();
  if (!token) redirect("/login");

  let res: Response;
  try {
    res = await fetch(`${process.env.API_URL}${path}`, {
      method,
      cache: "no-store",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    return { ok: false, error: "Cannot reach the server." };
  }

  if (res.status === 401) redirect("/login");

  const text = await res.text();
  let json: unknown = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* non-JSON body */ }

  if (!res.ok) {
    return { ok: false, error: extractError(json) ?? `Request failed (${res.status}).` };
  }
  return { ok: true, data: json as T };
}