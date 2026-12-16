import type { Role } from "../redux/auth/AuthSlice";

const SERVER_URL = import.meta.env.VITE_SERVER_URL;

export interface LoginRequest {
  username: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  username: string;
  role: Role;
}

// Turns the backend's JSON error body into a readable message.
async function readErrorMessage(
  response: Response,
  fallback: string
): Promise<string> {
  if (response.status === 429) {
    return "Too many attempts. Please wait a minute and try again.";
  }

  try {
    const json = await response.json();

    if (typeof json?.message === "string") {
      return json.message;
    }

    // ASP.NET validation errors: { errors: { Field: ["message"] } }
    const firstValidation = json?.errors
      ? (Object.values(json.errors).flat()[0] as string | undefined)
      : undefined;

    return firstValidation ?? fallback;
  } catch {
    return fallback;
  }
}

export async function loginUser(
  credentials: LoginRequest
): Promise<AuthResponse> {
  let response: Response;

  try {
    response = await fetch(`${SERVER_URL}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(credentials),
    });
  } catch {
    throw new Error("Cannot reach the server. Please try again.");
  }

  if (!response.ok) {
    throw new Error(
      await readErrorMessage(response, "Invalid username or password.")
    );
  }

  return response.json();
}