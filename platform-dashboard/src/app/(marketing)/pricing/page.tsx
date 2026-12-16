import { Suspense } from "react";
import Link from "next/link";
import { getPublicPlans } from "@/lib/public-api";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ canceled?: string }>;
}) {
  return (
    <div className="mx-auto max-w-5xl px-6 py-16 space-y-10">
      <div className="text-center space-y-3">
        <h1 className="text-3xl font-bold text-gray-800">Simple pricing</h1>
        <p className="text-gray-600">Start with a free trial. Change plans any time.</p>
      </div>

      <Suspense fallback={null}>
        <CanceledNotice searchParams={searchParams} />
      </Suspense>

      <Suspense fallback={<p className="text-center text-gray-500">Loading plans...</p>}>
        <Plans />
      </Suspense>
    </div>
  );
}

async function CanceledNotice({
  searchParams,
}: {
  searchParams: Promise<{ canceled?: string }>;
}) {
  const { canceled } = await searchParams;
  if (!canceled) return null;

  return (
    <p className="rounded-lg bg-yellow-50 border border-yellow-200 px-4 py-3 text-sm text-yellow-800 text-center">
      Checkout was canceled and you haven&apos;t been charged. Pick a plan to try again.
    </p>
  );
}

async function Plans() {
  const plans = await getPublicPlans();

  if (!plans) {
    return (
      <p className="text-center text-red-600">
        Plans can&apos;t be loaded right now. Please try again shortly.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {plans.map((p) => (
        <Card key={p.id}>
          <CardHeader>
            <CardTitle>{p.name}</CardTitle>
            <p className="pt-2">
              <span className="text-4xl font-bold text-gray-800">
                {p.monthlyPrice === 0 ? "Free" : `$${p.monthlyPrice}`}
              </span>
              {p.monthlyPrice > 0 && <span className="text-gray-500"> / month</span>}
            </p>
          </CardHeader>
          <CardContent className="space-y-5">
            <ul className="space-y-2 text-sm text-gray-600">
              <li>Up to {p.maxUsers} team members</li>
              <li>Up to {p.maxItems.toLocaleString("en-US")} items</li>
              <li>
                {p.trialDays > 0
                  ? `${p.trialDays}-day free trial (card required)`
                  : "No card required"}
              </li>
            </ul>
            <Link
              href={`/signup?plan=${p.id}`}
              className={buttonVariants({ className: "w-full" })}
            >
              {p.trialDays > 0 ? "Start free trial" : "Get started"}
            </Link>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}