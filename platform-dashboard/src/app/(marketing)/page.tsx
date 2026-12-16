import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

const features = [
  {
    title: "Batch and expiry tracking",
    text: "Know what is in stock, which batch it came from, and what expires soon.",
  },
  {
    title: "Low-stock alerts",
    text: "Set a threshold per item and see what needs reordering at a glance.",
  },
  {
    title: "Your whole team",
    text: "Owners, admins and staff each get the access their job needs.",
  },
];

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-20 space-y-16">
      <section className="text-center space-y-6">
        <h1 className="text-4xl sm:text-5xl font-bold text-gray-800">
          Inventory management for cafes and restaurants
        </h1>
        <p className="mx-auto max-w-2xl text-lg text-gray-600">
          Track ingredients, batches and suppliers in one place, and stop losing money to waste and
          stock-outs.
        </p>
        <Link href="/pricing" className={buttonVariants({ size: "lg" })}>
          See plans
        </Link>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {features.map((f) => (
          <div key={f.title} className="rounded-xl border bg-white p-6">
            <h2 className="font-semibold text-gray-800">{f.title}</h2>
            <p className="mt-2 text-sm text-gray-600">{f.text}</p>
          </div>
        ))}
      </section>
    </div>
  );
}