import type { Order } from "@/components/orders";

const MAP: Record<Order["status"], { label: string; className: string }> = {
  confirmed: { label: "Confirmed", className: "hp-pill hp-pill-ok" },
  pending: { label: "Pending", className: "hp-pill hp-pill-warn" },
  cancelled: { label: "Cancelled", className: "hp-pill hp-pill-bad" },
};

/** Muted dark-tint status pill using the locked palette's status colours. */
export function StatusPill({ status }: { status: Order["status"] }) {
  const { label, className } = MAP[status];
  return <span className={className}>{label}</span>;
}
