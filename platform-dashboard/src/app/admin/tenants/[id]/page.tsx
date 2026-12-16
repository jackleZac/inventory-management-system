import Link from "next/link";
import { apiFetch } from "@/lib/api";
import type { Plan, TenantDetail } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { setTenantStatus } from "../actions";
import { SubscriptionForm } from "./subscription-form";

export default async function TenantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [detail, plans] = await Promise.all([
    apiFetch<TenantDetail>(`/api/platform/tenants/${id}`),
    apiFetch<Plan[]>("/api/platform/plans"),
  ]);

  const { tenant, subscription, users, itemCount } = detail;
  const suspended = tenant.status === "Suspended";

  return (
    <div className="p-6 space-y-6">
      <Link href="/admin/tenants" className="text-sm text-gray-500 hover:underline">
        ← Tenants
      </Link>

      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-800">{tenant.name}</h1>
            <StatusBadge status={tenant.status} />
          </div>
          <p className="text-sm text-gray-500">
            {tenant.slug} · created {formatDate(tenant.createdAt)} · {users.length} users · {itemCount} items
          </p>
        </div>

        <form action={setTenantStatus}>
          <input type="hidden" name="id" value={tenant.id} />
          <input type="hidden" name="status" value={suspended ? "Active" : "Suspended"} />
          <Button type="submit" variant={suspended ? "default" : "destructive"}>
            {suspended ? "Activate tenant" : "Suspend tenant"}
          </Button>
        </form>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card>
          <CardHeader><CardTitle>Subscription</CardTitle></CardHeader>
          <CardContent>
            {subscription ? (
              <SubscriptionForm tenantId={tenant.id} plans={plans} subscription={subscription} />
            ) : (
              <p className="text-sm text-gray-500">This tenant has no subscription.</p>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader><CardTitle>Users</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Username</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Active</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.username}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>{u.role}</TableCell>
                    <TableCell>{u.isActive ? "Yes" : "No"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}