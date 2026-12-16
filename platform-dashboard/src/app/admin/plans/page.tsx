import Link from "next/link";
import { apiFetch } from "@/lib/api";
import type { Plan } from "@/lib/types";
import { formatMoney } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

export default async function PlansPage() {
  const plans = await apiFetch<Plan[]>("/api/platform/plans");

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-800">Plans</h1>
        <Button asChild><Link href="/admin/plans/new">New plan</Link></Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Plan</TableHead>
                <TableHead>Price / month</TableHead>
                <TableHead className="text-right">Max users</TableHead>
                <TableHead className="text-right">Max items</TableHead>
                <TableHead className="text-right">Subscribers</TableHead>
                <TableHead>Availability</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {plans.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <p className="font-medium">{p.name}</p>
                    <p className="text-xs text-gray-500">{p.code}</p>
                  </TableCell>
                  <TableCell>{formatMoney(p.monthlyPrice)}</TableCell>
                  <TableCell className="text-right">{p.maxUsers}</TableCell>
                  <TableCell className="text-right">{p.maxItems}</TableCell>
                  <TableCell className="text-right">{p.subscriptionCount}</TableCell>
                  <TableCell>
                    <Badge variant="secondary"
                           className={p.isActive ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-700"}>
                      {p.isActive ? "Available" : "Retired"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link href={`/admin/plans/${p.id}`} className="text-sm hover:underline">Edit</Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}