"use client";

import { useActionState } from "react";
import { savePlan } from "./actions";
import type { FormState } from "@/lib/form";
import type { Plan } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PlanForm({ plan }: { plan?: Plan }) {
  const [state, action, pending] = useActionState<FormState, FormData>(savePlan, {});
  const v = state.values;
  const editing = Boolean(plan);

  return (
    <form action={action} className="space-y-4 max-w-md">
      {plan && <input type="hidden" name="id" value={plan.id} />}

      <div className="space-y-2">
        <Label htmlFor="code">Code</Label>
        <Input id="code" name="code" required={!editing} disabled={editing}
               placeholder="business" defaultValue={plan?.code ?? v?.code} />
        {editing && <p className="text-xs text-gray-500">The code can't be changed after creation.</p>}
      </div>

      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" required defaultValue={v?.name ?? plan?.name} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="stripePriceId">Stripe price ID</Label>
        <Input id="stripePriceId" name="stripePriceId" placeholder="price_..."
              defaultValue={v?.stripePriceId ?? plan?.stripePriceId ?? ""} />
        <p className="text-xs text-gray-500">
          Leave empty for free plans. Prices in Stripe can't be edited, so keep this in sync with the monthly price.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="monthlyPrice">Price / month</Label>
          <Input id="monthlyPrice" name="monthlyPrice" type="number" min={0} step="0.01" required
                 defaultValue={v?.monthlyPrice ?? plan?.monthlyPrice ?? 0} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="maxUsers">Max users</Label>
          <Input id="maxUsers" name="maxUsers" type="number" min={1} required
                 defaultValue={v?.maxUsers ?? plan?.maxUsers ?? 5} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="maxItems">Max items</Label>
          <Input id="maxItems" name="maxItems" type="number" min={1} required
                 defaultValue={v?.maxItems ?? plan?.maxItems ?? 100} />
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isActive"
               defaultChecked={state.values ? v?.isActive === "on" : (plan?.isActive ?? true)} />
        Available for new tenants
      </label>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : editing ? "Save plan" : "Create plan"}
      </Button>
    </form>
  );
}