import { apiFetch } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/format";
import {
  Card, CardContent, CardHeader, CardTitle,
} from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";

type DashboardData = {
  totalTenants: number;
  newTenants30d: number;
  activeTenants: number;
  suspendedTenants: number;
  totalUsers: number;
  mrr: number;
  recentTenants: {
    id: string;
    name: string;
    slug: string;
    plan: string | null;
    status: string;
    createdAt: string;
  }[];
  subscriptionsByStatus: { status: string; count: number }[];
  planDistribution: { plan: string; count: number }[];
  trialsEndingSoon: {
    tenantId: string;
    tenantName: string;
    trialEndsAt: string;
  }[];
};

function StatCard({ title, value, hint }: { title: string; value: string | number; hint?: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-gray-500">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-bold text-gray-800">{value}</p>
        {hint && <p className="text-xs text-gray-500 mt-1">{hint}</p>}
      </CardContent>
    </Card>
  );
}

export default async function AdminDashboard() {
  const data = await apiFetch<DashboardData>("/api/platform/dashboard");

  const maxPlanCount = Math.max(1, ...data.planDistribution.map((p) => p.count));

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>

      {/* Headline numbers */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total tenants"
          value={data.totalTenants}
          hint={`${data.newTenants30d} new in the last 30 days`}
        />
        <StatCard
          title="Active / suspended"
          value={`${data.activeTenants} / ${data.suspendedTenants}`}
        />
        <StatCard title="Active users" value={data.totalUsers} hint="Across all tenants" />
        <StatCard
          title="Monthly recurring revenue"
          value={formatMoney(data.mrr)}
          hint="Active subscriptions only"
        />
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recent tenants */}
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Recent tenants</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.recentTenants.length > 0 ? (
                  data.recentTenants.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell>
                        <p className="font-medium">{t.name}</p>
                        <p className="text-xs text-gray-500">{t.slug}</p>
                      </TableCell>
                      <TableCell>{t.plan ?? "-"}</TableCell>
                      <TableCell><StatusBadge status={t.status} /></TableCell>
                      <TableCell>{formatDate(t.createdAt)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-gray-500 py-6">
                      No tenants yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="space-y-6">
          {/* Subscriptions by status */}
          <Card>
            <CardHeader>
              <CardTitle>Subscriptions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {data.subscriptionsByStatus.length > 0 ? (
                data.subscriptionsByStatus.map((s) => (
                  <div key={s.status} className="flex items-center justify-between">
                    <StatusBadge status={s.status} />
                    <span className="font-semibold">{s.count}</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500">No subscriptions yet.</p>
              )}
            </CardContent>
          </Card>

          {/* Plan distribution: plain CSS bars, no chart library needed */}
          <Card>
            <CardHeader>
              <CardTitle>Tenants per plan</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.planDistribution.length > 0 ? (
                data.planDistribution.map((p) => (
                  <div key={p.plan}>
                    <div className="flex justify-between text-sm mb-1">
                      <span>{p.plan}</span>
                      <span className="font-semibold">{p.count}</span>
                    </div>
                    <div className="h-2 rounded bg-gray-200">
                      <div
                        className="h-2 rounded bg-[#A67B5B]"
                        style={{ width: `${(p.count / maxPlanCount) * 100}%` }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500">No data yet.</p>
              )}
            </CardContent>
          </Card>

          {/* Trials ending soon */}
          <Card>
            <CardHeader>
              <CardTitle>Trials ending in 7 days</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {data.trialsEndingSoon.length > 0 ? (
                data.trialsEndingSoon.map((t) => (
                  <div key={t.tenantId} className="flex justify-between text-sm">
                    <span className="font-medium">{t.tenantName}</span>
                    <span className="text-gray-500">{formatDate(t.trialEndsAt)}</span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500">None.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </section>
    </div>
  );
}