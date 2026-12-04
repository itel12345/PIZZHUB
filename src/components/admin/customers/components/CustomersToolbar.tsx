import Link from "next/link";
import styles from "./CustomersToolbar.module.css";

interface CustomersToolbarProps {
  query: string;
  role: string;
}

const ROLE_OPTIONS: { value: string; label: string }[] = [
  { value: "all", label: "All Roles" },
  { value: "user", label: "Customer" },
  { value: "admin", label: "Admin" },
];

function hrefFor(query: string, role: string) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (role !== "all") params.set("role", role);
  const qs = params.toString();
  return qs ? `/admin/customers?${qs}` : "/admin/customers";
}

/** Search is a GET form; role pills are links that keep the search term. */
export default function CustomersToolbar({ query, role }: CustomersToolbarProps) {
  return (
    <div className={styles.wrap}>
      <form method="get" className={styles.toolbar} role="search" aria-label="Search customers">
        {role !== "all" && <input type="hidden" name="role" value={role} />}
        <label htmlFor="q" className={styles.visuallyHidden}>Search by name or email</label>
        <input id="q" name="q" type="search" defaultValue={query} placeholder="Search by name or email…" className={styles.searchInput} />
        <button type="submit" className={styles.applyButton}>Search</button>
      </form>
      <nav className={styles.pills} aria-label="Filter by role">
        {ROLE_OPTIONS.map((option) => (
          <Link
            key={option.value}
            href={hrefFor(query, option.value)}
            className={`${styles.pill} ${role === option.value ? styles.pillActive : ""}`}
            aria-current={role === option.value ? "true" : undefined}
          >
            {option.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
