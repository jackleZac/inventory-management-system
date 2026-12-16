import { Suspense } from "react";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { ActivationStatus } from "./activation-status";

export default function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; free?: string }>;
}) {
  return (
    <div className="mx-auto max-w-xl px-6 py-16">
      <Suspense fallback={<p className="text-center text-gray-500">Loading...</p>}>
        <SuccessContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SuccessContent({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; free?: string }>;
}) {
  const { session_id, free } = await searchParams;
  const loginUrl = process.env.INVENTORY_APP_URL ?? "http://localhost:5173";

  if (session_id) {
    return <ActivationStatus sessionId={session_id} loginUrl={loginUrl} />;
  }

  if (free) {
    return (
      <div className="rounded-xl border bg-white p-8 text-center space-y-4">
        <h1 className="text-2xl font-bold text-gray-800">Your account is ready</h1>
        <p className="text-gray-600">Log in with the username and password you just chose.</p>
        <a href={loginUrl} className={buttonVariants()}>
          Go to login
        </a>
      </div>
    );
  }

  redirect("/pricing");
}