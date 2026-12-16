import Link from "next/link";
import { apiFetch } from "@/lib/api";
import type { TenantListItem } from "@/lib/types";
import { formatDate } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

export default async function TenantsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const { search } = await searchParams;
  const qs = search ? `?search=${encodeURIComponent(search)}` : "";
  const tenants = await apiFetch<TenantListItem[]>(`/api/platform/tenants${qs}`);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-800">Tenants</h1>
        <Button asChild>
          <Link href="/admin/tenants/new">New tenant</Link>
        </Button>
      </div>

      {/* A plain GET form, so it works without client-side JS. */}
      <form className="flex gap-2 max-w-md">
        <Input name="search" placeholder="Search name or slug" defaultValue={search ?? ""} />
        <Button type="submit" variant="outline">Search</Button>
      </form>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tenant</TableHead>
                <TableHead>Plan</TableHead>
                <TableHead>Subscription</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Users</TableHead>
                <TableHead className="text-right">Items</TableHead>
                <TableHead>Created</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tenants.length > 0 ? (
                tenants.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>
                      <Link href={`/admin/tenants/${t.id}`} className="font-medium hover:underline">
                        {t.name}
                      </Link>
                      <p className="text-xs text-gray-500">{t.slug}</p>
                    </TableCell>
                    <TableCell>{t.subscription?.plan ?? "-"}</TableCell>
                    <TableCell>
                      {t.subscription ? <StatusBadge status={t.subscription.status} /> : "-"}
                    </TableCell>
                    <TableCell><StatusBadge status={t.status} /></TableCell>
                    <TableCell className="text-right">{t.userCount}</TableCell>
                    <TableCell className="text-right">{t.itemCount}</TableCell>
                    <TableCell>{formatDate(t.createdAt)}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-gray-500 py-6">
                    No tenants found.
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