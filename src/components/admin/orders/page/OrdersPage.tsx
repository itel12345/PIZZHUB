import type { AdminOrderListItem, AdminOrderStatusFilter } from "@/lib/orders";
import OrdersToolbar from "../components/OrdersToolbar";
import OrdersTable from "../components/OrdersTable";
import Pagination from "../components/Pagination";
import styles from "./OrdersPage.module.css";

interface OrdersPageProps {
  orders: AdminOrderListItem[];
  total: number;
  counts: { all: number; confirmed: number; pending: number; cancelled: number };
  page: number;
  totalPages: number;
  query: string;
  status: AdminOrderStatusFilter;
}

export default function OrdersPage({ orders, total, counts, page, totalPages, query, status }: OrdersPageProps) {
  const hasFilters = query.length > 0 || status !== "all";

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Orders Management</h1>
        <p className={styles.subtitle}>
          Manage your {counts.all} customer {counts.all === 1 ? "order" : "orders"}
          {hasFilters ? ` · ${total} shown` : ""}
        </p>
      </div>

      <ul className={styles.stats} aria-label="Order summary">
        <li className={styles.stat}>Total Orders: <strong>{counts.all}</strong></li>
        <li className={styles.stat}>Confirmed: <strong>{counts.confirmed}</strong></li>
        <li className={styles.stat}>Pending: <strong>{counts.pending}</strong></li>
        <li className={styles.stat}>Cancelled: <strong>{counts.cancelled}</strong></li>
      </ul>

      <OrdersToolbar query={query} status={status} />
      <OrdersTable orders={orders} />
      <Pagination page={page} totalPages={totalPages} query={query} status={status} />
    </div>
  );
}
