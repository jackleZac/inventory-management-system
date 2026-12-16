import Link from "next/link";
import { apiFetch } from "@/lib/api";
import type { SubscriptionRow } from "@/lib/types";
import { formatDate, formatMoney } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

const FILTERS = [
  { label: "All", value: "" },
  { label: "Trialing", value: "Trialing" },
  { label: "Active", value: "Active" },
  { label: "Past due", value: "PastDue" },
  { label: "Cancelled", value: "Cancelled" },
];

export default async function SubscriptionsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status = "" } = await searchParams;
  const qs = status ? `?status=${encodeURIComponent(status)}` : "";
  const rows = await apiFetch<SubscriptionRow[]>(`/api/platform/subscriptions${qs}`);

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Subscriptions</h1>

      <div className="flex gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.label}
            href={f.value ? `/admin/subscriptions?status=${f.value}` : "/admin/subscriptions"}
            className={`rounded-full px-4 py-1.5 text-sm border ${
              status === f.value ? "bg-[#A67B5B] text-white border-[#A67B5B]" : "bg-white hover:bg-gray-100"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tenant</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Trial ends</TableHead>
                <TableHead>Period ends</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length > 0 ? (
                rows.map((r) => (
                  <TableRow key={r.tenantId}>
                    <TableCell>
                      <Link href={`/admin/tenants/${r.tenantId}`} className="font-medium hover:underline">
                        {r.tenantName}
                      </Link>
                      {r.tenantStatus === "Suspended" && (
                        <span className="ml-2"><StatusBadge status="Suspended" /></span>
                      )}
                    </TableCell>
                    <TableCell>{r.plan}</TableCell>
                    <TableCell>{formatMoney(r.monthlyPrice)}</TableCell>
                    <TableCell><StatusBadge status={r.status} /></TableCell>
                    <TableCell>{r.trialEndsAt ? formatDate(r.trialEndsAt) : "-"}</TableCell>
                    <TableCell>{r.currentPeriodEnd ? formatDate(r.currentPeriodEnd) : "-"}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-gray-500 py-6">
                    No subscriptions match this filter.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}