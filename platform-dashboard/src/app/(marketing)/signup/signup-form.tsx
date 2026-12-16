"use client";

import { useActionState, useState } from "react";
import { signup } from "./actions";
import type { FormState } from "@/lib/form";
import { selectClass } from "@/lib/form";
import type { PublicPlan } from "@/lib/public-api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SignupForm({
  plans,
  defaultPlanId,
}: {
  plans: PublicPlan[];
  defaultPlanId: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(signup, {});
  const [planId, setPlanId] = useState(state.values?.planId ?? defaultPlanId);
  const v = state.values ?? {};

  const plan = plans.find((p) => p.id === planId) ?? plans[0];
  const paid = plan.monthlyPrice > 0;

  return (
    <form action={action} className="space-y-5 rounded-xl border bg-white p-6">
      <div className="space-y-2">
        <Label htmlFor="planId">Plan</Label>
        <select
          id="planId"
          name="planId"
          className={selectClass}
          value={planId}
          onChange={(e) => setPlanId(e.target.value)}
        >
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} ({p.monthlyPrice === 0 ? "Free" : `$${p.monthlyPrice}/mo`})
            </option>
          ))}
        </select>
        <p className="text-xs text-gray-500">
          {paid
            ? `${plan.trialDays}-day free trial. You'll enter a card on the next step and won't be charged until the trial ends.`
            : "No card required."}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="businessName">Business name</Label>
        <Input id="businessName" name="businessName" required minLength={2} maxLength={100}
               defaultValue={v.businessName} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="ownerUsername">Username</Label>
        <Input id="ownerUsername" name="ownerUsername" required minLength={3} maxLength={50}
               autoComplete="username" defaultValue={v.ownerUsername} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="ownerEmail">Email</Label>
        <Input id="ownerEmail" name="ownerEmail" type="email" required
               autoComplete="email" defaultValue={v.ownerEmail} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="ownerPassword">Password</Label>
        <Input id="ownerPassword" name="ownerPassword" type="password" required minLength={8}
               autoComplete="new-password" />
        <p className="text-xs text-gray-500">At least 8 characters.</p>
      </div>

      {state.error && <p className="text-sm text-red-600">{state.error}</p>}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Please wait..." : paid ? "Continue to payment" : "Create account"}
      </Button>
    </form>
  );
}