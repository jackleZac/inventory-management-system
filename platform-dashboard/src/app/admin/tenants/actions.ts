"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { apiSend } from "@/lib/api";
import type { FormState } from "@/lib/form";

const toIso = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "");
  return s ? new Date(`${s}T00:00:00Z`).toISOString() : null;
};

export async function createTenant(_prev: FormState, fd: FormData): Promise<FormState> {
  // Never send the password back to the browser.
  const values = Object.fromEntries(
    [...fd.entries()].filter(([k]) => k !== "ownerPassword")
  ) as Record<string, string>;

  const res = await apiSend<{ id: string }>("/api/platform/tenants", "POST", {
    name: String(fd.get("name") ?? "").trim(),
    slug: String(fd.get("slug") ?? "").trim().toLowerCase(),
    planId: String(fd.get("planId") ?? ""),
    trialDays: Number(fd.get("trialDays") || 0),
    ownerUsername: String(fd.get("ownerUsername") ?? "").trim(),
    ownerEmail: String(fd.get("ownerEmail") ?? "").trim(),
    ownerPassword: String(fd.get("ownerPassword") ?? ""),
  });

  if (!res.ok) return { error: res.error, values };

  revalidatePath("/admin/tenants");
  revalidatePath("/admin");
  redirect(`/admin/tenants/${res.data.id}`);
}

export async function setTenantStatus(fd: FormData) {
  const id = String(fd.get("id"));
  const res = await apiSend(`/api/platform/tenants/${id}/status`, "PUT", {
    status: String(fd.get("status")),
  });
  if (!res.ok) throw new Error(res.error);

  revalidatePath(`/admin/tenants/${id}`);
  revalidatePath("/admin/tenants");
  revalidatePath("/admin");
}

export async function updateSubscription(_prev: FormState, fd: FormData): Promise<FormState> {
  const id = String(fd.get("tenantId"));
  const res = await apiSend(`/api/platform/tenants/${id}/subscription`, "PUT", {
    planId: String(fd.get("planId") ?? ""),
    status: String(fd.get("status") ?? ""),
    trialEndsAt: toIso(fd.get("trialEndsAt")),
    currentPeriodEnd: toIso(fd.get("currentPeriodEnd")),
  });
  if (!res.ok) return { error: res.error };

  revalidatePath(`/admin/tenants/${id}`);
  revalidatePath("/admin/tenants");
  revalidatePath("/admin/subscriptions");
  revalidatePath("/admin");
  return { ok: true };
}