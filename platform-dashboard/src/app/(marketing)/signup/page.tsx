import { Suspense } from "react";
import Link from "next/link";
import { getPublicPlans } from "@/lib/public-api";
import { SignupForm } from "./signup-form";

export default function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  return (
    <div className="mx-auto max-w-xl px-6 py-12">
      <Suspense fallback={<p className="text-gray-500">Loading...</p>}>
        <SignupContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SignupContent({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const [{ plan }, plans] = await Promise.all([searchParams, getPublicPlans()]);

  if (!plans || plans.length === 0) {
    return (
      <p className="text-red-600">
        Signup isn&apos;t available right now. Please try again shortly.
      </p>
    );
  }

  const defaultPlanId = plans.find((p) => p.id === plan)?.id ?? plans[0].id;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Create your account</h1>
        <p className="text-sm text-gray-600">
          Already have one?{" "}
          <Link href="/pricing" className="underline">
            Compare plans
          </Link>
        </p>
      </div>
      <SignupForm plans={plans} defaultPlanId={defaultPlanId} />
    </div>
  );
}