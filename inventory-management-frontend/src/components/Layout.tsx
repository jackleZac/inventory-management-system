import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { Header } from "./Header";
import { api } from "../lib/api";

type Billing = {
  access: "Full" | "ReadOnly" | "Blocked";
  status: string | null;
  plan: string | null;
  trialEndsAt: string | null;
  canManageBilling: boolean;
};

function Layout() {
  const [billing, setBilling] = useState<Billing | null>(null);
  const [portalError, setPortalError] = useState("");

  useEffect(() => {
    api<Billing>("/api/billing/status")
      .then(setBilling)
      .catch(() => setBilling(null));
  }, []);

  async function openPortal() {
    setPortalError("");
    try {
      const res = await api<{ url: string }>("/api/billing/portal", "POST");
      if (res?.url) window.location.href = res.url;
    } catch (err) {
      setPortalError(err instanceof Error ? err.message : "Could not open billing.");
    }
  }

  const billingButton = billing?.canManageBilling ? (
    <button
      onClick={openPortal}
      className="rounded-lg bg-[#A67B5B] text-white px-4 py-2 text-sm font-medium"
    >
      Manage billing
    </button>
  ) : (
    <p className="text-sm">Please ask your account owner to update billing.</p>
  );

  return (
    <div className="min-h-screen flex">
      <Header />

      <main className="flex-1 min-w-0">
        {billing?.access === "ReadOnly" && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-3 flex items-center justify-between gap-4 text-sm text-amber-900">
            <span>Your account is read-only until billing is resolved.</span>
            {billingButton}
          </div>
        )}

        {billing?.status === "Trialing" && billing.trialEndsAt && billing.access === "Full" && (
          <div className="bg-blue-50 border-b border-blue-200 px-6 py-2 text-sm text-blue-900">
            Your free trial ends on {new Date(billing.trialEndsAt).toLocaleDateString()}.
          </div>
        )}

        {portalError && <p className="px-6 pt-3 text-sm text-red-600">{portalError}</p>}

        {billing?.access === "Blocked" ? (
          <div className="p-6 max-w-xl space-y-4">
            <h1 className="text-2xl font-bold text-gray-800">Subscription inactive</h1>
            <p className="text-gray-600">
              This account&apos;s subscription is no longer active, so inventory data is
              unavailable.
            </p>
            {billingButton}
          </div>
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  );
}

export default Layout;