import Link from "next/link";
import type { PizzaCategory } from "@/lib/pizza";
import styles from "./ProductsToolbar.module.css";

interface ProductsToolbarProps {
  query: string;
  sort: string;
  category?: string;
  categories: PizzaCategory[];
  view?: "active" | "archived";
}

const SORT_LABELS: Record<string, string> = {
  newest: "Newest first",
  oldest: "Oldest first",
  "name-asc": "Name (A–Z)",
  "name-desc": "Name (Z–A)",
  "price-asc": "Price (low to high)",
  "price-desc": "Price (high to low)",
};

function hrefFor(query: string, sort: string, category?: string, view?: "active" | "archived") {
  const params = new URLSearchParams();
  if (view === "archived") params.set("view", "archived");
  if (query) params.set("q", query);
  if (sort && sort !== "newest") params.set("sort", sort);
  if (category) params.set("category", category);
  const qs = params.toString();
  return qs ? `/admin/products?${qs}` : "/admin/products";
}

/**
 * Search + sort are a plain GET form; category pills are links that keep the
 * current search and sort. Everything is URL-driven, so the server page
 * (which does the filtering) stays unchanged.
 */
export default function ProductsToolbar({ query, sort, category, categories, view = "active" }: ProductsToolbarProps) {
  return (
    <div className={styles.wrap}>
      <form method="get" className={styles.toolbar} role="search" aria-label="Search and sort products">
        {category && <input type="hidden" name="category" value={category} />}
        {view === "archived" && <input type="hidden" name="view" value="archived" />}
        <div className={styles.field}>
          <label htmlFor="q" className={styles.visuallyHidden}>Search by name</label>
          <input id="q" name="q" type="search" defaultValue={query} placeholder="Search products…" className={styles.searchInput} />
        </div>
        <div className={styles.field}>
          <label htmlFor="sort" className={styles.visuallyHidden}>Sort</label>
          <select id="sort" name="sort" defaultValue={sort} className={styles.select}>
            {Object.entries(SORT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <button type="submit" className={styles.applyButton}>Apply</button>
      </form>

      <nav className={styles.pills} aria-label="Filter by category">
        <Link href={hrefFor(query, sort, undefined, view)} className={`${styles.pill} ${!category ? styles.pillActive : ""}`} aria-current={!category ? "true" : undefined}>
          All Categories
        </Link>
        {categories.map((option) => (
          <Link
            key={option}
            href={hrefFor(query, sort, option, view)}
            className={`${styles.pill} ${category === option ? styles.pillActive : ""}`}
            aria-current={category === option ? "true" : undefined}
          >
            {option}
          </Link>
        ))}
      </nav>
    </div>
  );
}
