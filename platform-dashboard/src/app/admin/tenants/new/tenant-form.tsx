"use client";

import { useActionState } from "react";
import { createTenant } from "../actions";
import type { FormState } from "@/lib/form";
import { selectClass } from "@/lib/form";
import type { Plan } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function TenantForm({ plans }: { plans: Plan[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createTenant, {});
  const v = state.values ?? {};

  return (
    <form action={action} className="space-y-5">
      <fieldset className="space-y-4">
        <legend className="font-semibold text-gray-800 mb-2">Business</legend>

        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input id="name" name="name" required defaultValue={v.name} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="slug">Slug</Label>
          <Input id="slug" name="slug" required placeholder="blue-bottle-cafe"
                 pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={v.slug} />
          <p className="text-xs text-gray-500">Lowercase letters, numbers and hyphens.</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="planId">Plan</Label>
            <select id="planId" name="planId" required className={selectClass}
                    defaultValue={v.planId ?? plans[0]?.id}>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>{p.name} (${p.monthlyPrice}/mo)</option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="trialDays">Trial days</Label>
            <Input id="trialDays" name="trialDays" type="number" min={0} max={90}
                   defaultValue={v.trialDays ?? "14"} />
            <p className="text-xs text-gray-500">0 starts the subscription as Active.</p>
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="font-semibold text-gray-800 mb-2">Owner account</legend>

        <div className="space-y-2">
          <Label htmlFor="ownerUsername">Username</Label>
          <Input id="ownerUsername" name="ownerUsername" required minLength={3}
                 autoComplete="off" defaultValue={v.ownerUsername} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ownerEmail">Email</Label>
          <Input id="ownerEmail" name="ownerEmail" type="email" required
                 autoComplete="off" defaultValue={v.ownerEmail} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ownerPassword">Temporary password</Label>
          <Input id="ownerPassword" name="ownerPassword" type="password" required
                 minLength={8} autoComplete="new-password" />
        </div>
      </fieldset>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <Button type="submit" disabled={pending}>
        {pending ? "Creating..." : "Create tenant"}
      </Button>
    </form>
  );
}