import { Suspense } from "react";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { logout } from "../login/actions";
import { Button } from "@/components/ui/button";

const navigation = [
  { name: "Dashboard", href: "/admin" },
  { name: "Tenants", href: "/admin/tenants" },
  { name: "Plans", href: "/admin/plans" },
  { name: "Subscriptions", href: "/admin/subscriptions" },
];

async function UserEmail() {
  const me = await apiFetch<{ email: string }>("/api/platform/auth/me");
  return <p className="text-xs text-white/70 truncate">{me.email}</p>;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex">
      <aside className="w-64 shrink-0 flex flex-col bg-[#1f2937] text-white">
        <div className="px-6 py-5 text-lg font-semibold">Platform Admin</div>

        <nav className="flex-1 px-4 space-y-1">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block rounded-lg px-4 py-2.5 hover:bg-white/10 transition"
            >
              {item.name}
            </Link>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-3">
          <Suspense fallback={<p className="text-xs text-white/50">&nbsp;</p>}>
            <UserEmail />
          </Suspense>
          <form action={logout}>
            <Button type="submit" variant="secondary" size="sm" className="w-full">
              Sign out
            </Button>
          </form>
        </div>
      </aside>

      <main className="flex-1 min-w-0 bg-gray-50">{children}</main>
    </div>
  );
}