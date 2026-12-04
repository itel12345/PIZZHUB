import Link from "next/link";
import type { AdminOrderListItem } from "@/lib/orders";
import OrderStatusBadge from "./OrderStatusBadge";
import styles from "./OrdersTable.module.css";
import { formatCedis } from "@/lib/format";

interface OrdersTableProps {
  orders: AdminOrderListItem[];
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-GB", { timeZone: "Africa/Accra", dateStyle: "medium", timeStyle: "short" });
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cod: "Cash on Delivery",
  momo: "Paystack",
  mobile_money: "Paystack",
  card: "Paystack (card)",
};

export default function OrdersTable({ orders }: OrdersTableProps) {
  if (orders.length === 0) {
    return (
      <div className={styles.empty}>
        <p>No orders match these filters.</p>
      </div>
    );
  }

  return (
    <ul className={styles.grid}>
      {orders.map((order) => (
        <li key={order.id} className={styles.card}>
          <p className={styles.orderId}>#{order.id.slice(-8)}</p>
          <div>
            <p className={styles.customerName}>{order.customer.fullName}</p>
            <p className={styles.customerEmail}>{order.customer.email}</p>
          </div>
          <dl className={styles.facts}>
            <div><dt>Placed</dt><dd>{formatDate(order.placedAt)}</dd></div>
            <div><dt>Items</dt><dd>{order.itemCount}</dd></div>
            <div><dt>Total</dt><dd className={styles.total}>{formatCedis(order.total)}</dd></div>
            <div><dt>Payment</dt><dd>{PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod}</dd></div>
          </dl>
          <OrderStatusBadge status={order.status} />
          <Link href={`/admin/orders/${order.id}`} className={styles.viewLink}>
            View Details →
          </Link>
        </li>
      ))}
    </ul>
  );
}
