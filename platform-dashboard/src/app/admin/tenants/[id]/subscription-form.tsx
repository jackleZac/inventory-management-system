"use client";

import { useActionState } from "react";
import { updateSubscription } from "../actions";
import type { FormState } from "@/lib/form";
import { selectClass, toDateInput } from "@/lib/form";
import type { Plan, SubscriptionInfo } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const STATUSES = ["Trialing", "Active", "PastDue", "Cancelled"];

export function SubscriptionForm({
  tenantId, plans, subscription,
}: {
  tenantId: string;
  plans: Plan[];
  subscription: SubscriptionInfo;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateSubscription, {});

  // Offer active plans, plus the tenant's current plan even if it was retired.
  const options = plans.filter((p) => p.isActive || p.id === subscription.planId);

  // The key remounts the form when saved values change, so fields reflect the saved state.
  const formKey = [
    subscription.planId, subscription.status,
    subscription.trialEndsAt, subscription.currentPeriodEnd,
  ].join("|");

  return (
    <form key={formKey} action={action} className="space-y-4">
      <input type="hidden" name="tenantId" value={tenantId} />

      <div className="space-y-2">
        <Label htmlFor="planId">Plan</Label>
        <select id="planId" name="planId" className={selectClass} defaultValue={subscription.planId}>
          {options.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} (${p.monthlyPrice}/mo){p.isActive ? "" : " – retired"}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="status">Status</Label>
        <select id="status" name="status" className={selectClass} defaultValue={subscription.status}>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s === "PastDue" ? "Past due" : s}</option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="trialEndsAt">Trial ends</Label>
        <Input id="trialEndsAt" name="trialEndsAt" type="date"
               defaultValue={toDateInput(subscription.trialEndsAt)} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="currentPeriodEnd">Current period ends</Label>
        <Input id="currentPeriodEnd" name="currentPeriodEnd" type="date"
               defaultValue={toDateInput(subscription.currentPeriodEnd)} />
      </div>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state.ok && <p className="text-sm text-green-700">Saved.</p>}

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Saving..." : "Save subscription"}
      </Button>
    </form>
  );
}