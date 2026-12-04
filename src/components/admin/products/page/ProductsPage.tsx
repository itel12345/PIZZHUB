import Link from "next/link";
import type { Pizza } from "@/lib/pizza";
import { CATEGORY_OPTIONS } from "../types";
import ProductsTable from "../components/ProductsTable";
import ProductsToolbar from "../components/ProductsToolbar";
import Pagination from "../components/Pagination";
import styles from "./ProductsPage.module.css";

interface ProductsPageProps {
  pizzas: Pizza[];
  total: number;
  stats: { menuTotal: number; topRating: number | null; premiumCount: number };
  page: number;
  totalPages: number;
  query: string;
  sort: string;
  category?: string;
  view?: "active" | "archived";
  archivedCount?: number;
}

export default function ProductsPage({
  pizzas,
  total,
  stats,
  page,
  totalPages,
  query,
  sort,
  category,
  view = "active",
  archivedCount = 0,
}: ProductsPageProps) {
  const isArchivedView = view === "archived";
  const hasFilters = query.length > 0 || Boolean(category);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        {/* suppressHydrationWarning: some antivirus "web protection"
            extensions inject a bis_skin_checked attribute onto this div
            between server render and hydration. Scoped to this one node. */}
        <div suppressHydrationWarning>
          <h1 className={styles.title}>Products Management</h1>
          <p className={styles.subtitle}>
            Manage your {stats.menuTotal} menu {stats.menuTotal === 1 ? "item" : "items"}
            {hasFilters ? ` · ${total} shown` : ""}
          </p>
        </div>
        <Link href="/admin/products/new" className={styles.addButton}>
          + Add New Product
        </Link>
      </div>

      <nav className={styles.viewTabs} aria-label="Product list">
        <Link
          href="/admin/products"
          className={`${styles.viewTab} ${!isArchivedView ? styles.viewTabActive : ""}`}
          aria-current={!isArchivedView ? "page" : undefined}
        >
          Active ({stats.menuTotal})
        </Link>
        <Link
          href="/admin/products?view=archived"
          className={`${styles.viewTab} ${isArchivedView ? styles.viewTabActive : ""}`}
          aria-current={isArchivedView ? "page" : undefined}
        >
          Archived ({archivedCount})
        </Link>
      </nav>

      {isArchivedView && (
        <p className={styles.archivedNote}>
          These pizzas are hidden from customers. Past orders still include them. Restore one to put it
          back on the menu.
        </p>
      )}

      <ul className={styles.stats} aria-label="Menu summary">
        <li className={styles.stat}>Total Items: <strong>{stats.menuTotal}</strong></li>
        <li className={styles.stat}>
          Top Rated: <strong>{stats.topRating !== null ? stats.topRating.toFixed(1) : "–"}</strong>
        </li>
        <li className={styles.stat}>Premium Items: <strong>{stats.premiumCount}</strong></li>
      </ul>

      <ProductsToolbar query={query} sort={sort} category={category} categories={CATEGORY_OPTIONS} view={view} />
      <ProductsTable pizzas={pizzas} archived={isArchivedView} />
      <Pagination page={page} totalPages={totalPages} query={query} sort={sort} category={category} view={view} />
    </div>
  );
}
