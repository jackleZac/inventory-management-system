"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { apiSend } from "@/lib/api";
import type { FormState } from "@/lib/form";

export async function savePlan(_prev: FormState, fd: FormData): Promise<FormState> {
  const id = String(fd.get("id") ?? "");
  const values = Object.fromEntries(fd.entries()) as Record<string, string>;

  const body = {
    code: String(fd.get("code") ?? "").trim().toLowerCase(),
    name: String(fd.get("name") ?? "").trim(),
    monthlyPrice: Number(fd.get("monthlyPrice")),
    maxUsers: Number(fd.get("maxUsers")),
    maxItems: Number(fd.get("maxItems")),
    isActive: fd.get("isActive") === "on",
    stripePriceId: String(fd.get("stripePriceId") ?? "").trim() || null,
  };

  const res = id
    ? await apiSend(`/api/platform/plans/${id}`, "PUT", body)
    : await apiSend("/api/platform/plans", "POST", body);

  if (!res.ok) return { error: res.error, values };

  revalidatePath("/admin/plans");
  redirect("/admin/plans");
}