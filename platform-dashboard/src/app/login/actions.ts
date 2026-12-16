"use server";

import { redirect } from "next/navigation";
import { setSession, clearSession } from "@/lib/session";

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  let res: Response;
  try {
    res = await fetch(`${process.env.API_URL}/api/platform/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });
  } catch {
    return { error: "Cannot reach the server. Try again." };
  }

  if (res.status === 401) return { error: "Invalid email or password." };
  if (!res.ok) return { error: "Login failed. Try again." };

  const data: { token: string; expiresInSeconds: number } = await res.json();
  await setSession(data.token, data.expiresInSeconds);

  redirect("/admin"); // keep outside try/catch: redirect works by throwing
}

export async function logout() {
  await clearSession();
  redirect("/login");
}