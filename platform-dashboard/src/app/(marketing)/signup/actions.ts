"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/lib/form";
import { fetchActivation, postSignup } from "@/lib/public-api";

export async function signup(_prev: FormState, fd: FormData): Promise<FormState> {
  const input = {
    businessName: String(fd.get("businessName") ?? "").trim(),
    planId: String(fd.get("planId") ?? ""),
    ownerUsername: String(fd.get("ownerUsername") ?? "").trim(),
    ownerEmail: String(fd.get("ownerEmail") ?? "").trim(),
    ownerPassword: String(fd.get("ownerPassword") ?? ""),
  };

  // Never send the password back to the browser.
  const { ownerPassword: _omit, ...values } = input;
  void _omit;

  const res = await postSignup(input);
  if (!res.ok) return { error: res.error, values };

  // Paid plans go to Stripe's hosted page, free plans straight to the success page.
  // Keep redirect() outside any try/catch, because it works by throwing.
  redirect(res.checkoutUrl ?? "/signup/success?free=1");
}

export async function checkActivation(sessionId: string) {
  return fetchActivation(sessionId);
}