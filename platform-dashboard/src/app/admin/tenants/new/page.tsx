import { apiFetch } from "@/lib/api";
import type { Plan } from "@/lib/types";
import { TenantForm } from "./tenant-form";

export default async function NewTenantPage() {
  const plans = (await apiFetch<Plan[]>("/api/platform/plans")).filter((p) => p.isActive);

  return (
    <div className="p-6 max-w-xl space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">New tenant</h1>
      <TenantForm plans={plans} />
    </div>
  );
}