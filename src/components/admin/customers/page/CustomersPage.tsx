import type { AdminCustomerListItem, AdminCustomerRoleFilter } from "@/lib/customers";
import { formatCedis } from "@/lib/format";
import CustomersToolbar from "../components/CustomersToolbar";
import CustomersTable from "../components/CustomersTable";
import Pagination from "../components/Pagination";
import styles from "./CustomersPage.module.css";

interface CustomersPageProps {
  customers: AdminCustomerListItem[];
  total: number;
  stats: { userCount: number; adminCount: number; topSpend: number };
  page: number;
  totalPages: number;
  query: string;
  role: AdminCustomerRoleFilter;
}

export default function CustomersPage({ customers, total, stats, page, totalPages, query, role }: CustomersPageProps) {
  const hasFilters = query.length > 0 || role !== "all";

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Customers Management</h1>
        <p className={styles.subtitle}>
          Manage your {stats.userCount} registered {stats.userCount === 1 ? "user" : "users"}
          {hasFilters ? ` · ${total} shown` : ""}
        </p>
      </div>

      <ul className={styles.stats} aria-label="Customer summary">
        <li className={styles.stat}>Total Users: <strong>{stats.userCount}</strong></li>
        <li className={styles.stat}>Admins: <strong>{stats.adminCount}</strong></li>
        <li className={styles.stat}>Top Spender: <strong>{formatCedis(stats.topSpend)}</strong></li>
      </ul>

      <CustomersToolbar query={query} role={role} />
      <CustomersTable customers={customers} />
      <Pagination page={page} totalPages={totalPages} query={query} role={role} />
    </div>
  );
}
