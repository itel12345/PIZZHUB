import type { AdminCustomerListItem } from "@/lib/customers";
import RoleBadge from "./RoleBadge";
import styles from "./CustomersTable.module.css";
import { formatCedis } from "@/lib/format";

interface CustomersTableProps {
  customers: AdminCustomerListItem[];
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-GB", { timeZone: "Africa/Accra", dateStyle: "medium" });
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? "?").slice(0, 2);
  return letters.toUpperCase();
}

export default function CustomersTable({ customers }: CustomersTableProps) {
  if (customers.length === 0) {
    return (
      <div className={styles.empty}>
        <p>No customers match these filters.</p>
      </div>
    );
  }

  return (
    <ul className={styles.grid}>
      {customers.map((customer) => (
        <li key={customer.id} className={styles.card}>
          <span className={styles.avatar} aria-hidden="true">{initials(customer.name)}</span>
          <div className={styles.identity}>
            <p className={styles.customerName}>{customer.name}</p>
            <p className={styles.customerEmail}>{customer.email}</p>
          </div>
          <RoleBadge role={customer.role} />
          <dl className={styles.facts}>
            <div><dt>Joined</dt><dd>{formatDate(customer.joinedAt)}</dd></div>
            <div><dt>Orders</dt><dd>{customer.orderCount}</dd></div>
            <div><dt>Total Spent</dt><dd className={styles.spent}>{formatCedis(customer.totalSpent)}</dd></div>
            <div><dt>Favorites</dt><dd>{customer.favoriteCount}</dd></div>
          </dl>
        </li>
      ))}
    </ul>
  );
}
