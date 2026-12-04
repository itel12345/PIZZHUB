import Link from "next/link";
import styles from "./OrdersToolbar.module.css";

interface OrdersToolbarProps {
  query: string;
  status: string;
}

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "all", label: "All Statuses" },
  { value: "confirmed", label: "Confirmed" },
  { value: "pending", label: "Pending" },
  { value: "cancelled", label: "Cancelled" },
];

function hrefFor(query: string, status: string) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (status !== "all") params.set("status", status);
  const qs = params.toString();
  return qs ? `/admin/orders?${qs}` : "/admin/orders";
}

/** Search is a GET form; status pills are links that keep the search term. */
export default function OrdersToolbar({ query, status }: OrdersToolbarProps) {
  return (
    <div className={styles.wrap}>
      <form method="get" className={styles.toolbar} role="search" aria-label="Search orders">
        {status !== "all" && <input type="hidden" name="status" value={status} />}
        <label htmlFor="q" className={styles.visuallyHidden}>Search by customer or order id</label>
        <input id="q" name="q" type="search" defaultValue={query} placeholder="Search by customer name, email or order ID…" className={styles.searchInput} />
        <button type="submit" className={styles.applyButton}>Search</button>
      </form>
      <nav className={styles.pills} aria-label="Filter by status">
        {STATUS_OPTIONS.map((option) => (
          <Link
            key={option.value}
            href={hrefFor(query, option.value)}
            className={`${styles.pill} ${status === option.value ? styles.pillActive : ""}`}
            aria-current={status === option.value ? "true" : undefined}
          >
            {option.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
