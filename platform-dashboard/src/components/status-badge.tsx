import { Badge } from "@/components/ui/badge";

const style: Record<string, string> = {
  Active: "bg-green-100 text-green-700",
  Trialing: "bg-blue-100 text-blue-700",
  PastDue: "bg-orange-100 text-orange-700",
  Suspended: "bg-red-100 text-red-700",
  Cancelled: "bg-gray-200 text-gray-700",
  PendingPayment: "bg-yellow-100 text-yellow-800",
};

const label: Record<string, string> = {
  PastDue: "Past due",
  PendingPayment: "Pending payment",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant="secondary" className={style[status] ?? ""}>
      {label[status] ?? (status || "Unknown")}
    </Badge>
  );
}
