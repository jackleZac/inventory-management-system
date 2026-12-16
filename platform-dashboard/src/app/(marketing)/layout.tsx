import Link from "next/link";

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  const inventoryUrl = process.env.INVENTORY_APP_URL ?? "http://localhost:5173";

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b bg-white">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
          <Link href="/" className="text-lg font-bold text-gray-800">
            Stockwise
          </Link>
          <nav className="flex items-center gap-6 text-sm">
            <Link href="/pricing" className="text-gray-600 hover:text-gray-900">
              Pricing
            </Link>
            <a href={inventoryUrl} className="text-gray-600 hover:text-gray-900">
              Log in
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1 bg-gray-50">{children}</main>

      <footer className="border-t bg-white py-6 text-center text-xs text-gray-500">
        Demo project. Payments run in Stripe test mode and no real charges are made.
      </footer>
    </div>
  );
}