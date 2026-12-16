import { Badge } from "@/components/ui/badge";

const style: Record<string, string> = {
  Active: "bg-green-100 text-green-700",
  Trialing: "bg-blue-100 text-blue-700",
  PastDue: "bg-orange-100 text-orange-700",
  Suspended: "bg-red-100 text-red-700",
  Cancelled: "bg-gray-200 text-gray-700",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant="secondary" className={style[status] ?? ""}>
      {status === "PastDue" ? "Past due" : status}
    </Badge>
  );
}
