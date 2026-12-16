const SERVER_URL = import.meta.env.VITE_SERVER_URL;

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Sends the token only when there is one, so it also works for public endpoints.
export async function api<T>(path: string, method = "GET", body?: unknown): Promise<T | null> {
  const token = localStorage.getItem("token");

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${SERVER_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!res.ok) {
    let message = `Request failed (${res.status}).`;
    let code: string | undefined;

    try {
      const json = await res.json();
      const firstValidation = json?.errors
        ? (Object.values(json.errors).flat()[0] as string | undefined)
        : undefined;
      message = json?.message ?? firstValidation ?? message;
      code = json?.code;
    } catch {
      /* non-JSON body */
    }

    throw new ApiError(message, res.status, code);
  }

  if (res.status === 204) return null;
  const text = await res.text();
  return text ? (JSON.parse(text) as T) : null;
}