"use client";

import { Button } from "@/components/ui/button";

export default function AdminError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="p-6 space-y-4">
      <h1 className="text-xl font-semibold text-gray-800">Something went wrong</h1>
      <p className="text-sm text-gray-600">{error.message}</p>
      <Button onClick={reset} variant="outline">Try again</Button>
    </div>
  );
}