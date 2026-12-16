import { apiFetch } from "@/lib/api";
import type { Plan } from "@/lib/types";
import { PlanForm } from "../plan-form";

export default async function EditPlanPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const plan = await apiFetch<Plan>(`/api/platform/plans/${id}`);

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Edit {plan.name}</h1>
      <p className="text-sm text-gray-500">
        {plan.subscriptionCount} tenants are on this plan. Lowering limits doesn't remove anything
        from existing tenants; it applies the next time they add users.
      </p>
      <PlanForm plan={plan} />
    </div>
  );
}