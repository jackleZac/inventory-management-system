
const SERVER_URL = import.meta.env.VITE_SERVER_URL;

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  username: string;
  isAdmin: boolean;
}

export async function loginUser(
  credentials: LoginRequest
): Promise<AuthResponse> {
  const response = await fetch(`${SERVER_URL}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(credentials),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "Invalid username or password.");
  }

  return response.json();
}

export async function registerUser(
  credentials: RegisterRequest
): Promise<void> {
  const response = await fetch(`${SERVER_URL}/api/auth/register`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(credentials),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "Registration failed.");
  }
}
