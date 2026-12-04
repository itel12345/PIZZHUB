"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { CATEGORIES } from "@/components/menu/hooks/useMenuFilters";
import type { Pizza, PizzaCategory } from "@/lib/pizza";
import { formatCedis } from "@/lib/format";
import { toTitleCase } from "@/lib/text";
import { useQuickAdd } from "./useQuickAdd";
import { CartIcon } from "./CartIcon";
import styles from "./QuickCategories.module.css";

function MiniCard({ pizza, eager }: { pizza: Pizza; eager: boolean }) {
  const { added, add } = useQuickAdd(pizza);
  const name = toTitleCase(pizza.name);
  return (
    <article className={styles.card}>
      <Link href={`/menu/${pizza.id}`} className={styles.link}>
        <span className={styles.thumb}>
          <Image src={pizza.image} alt="" fill sizes="56px" className={styles.thumbImg} loading={eager ? "eager" : undefined} />
        </span>
        <h3 className={styles.name}>{name}</h3>
        {!pizza.isAvailable && <span className={styles.soldOut}>Sold out</span>}
      </Link>
      <div className={styles.row}>
        <span className={styles.price}>{formatCedis(pizza.price)}</span>
        <button type="button" className={styles.cart} onClick={add} disabled={!pizza.isAvailable} aria-label={!pizza.isAvailable ? `${name} is sold out` : added ? `${name} added to cart` : `Add ${name} to cart`}>
          <CartIcon added={added} />
        </button>
      </div>
    </article>
  );
}

/** Newest dishes, filtered by the real menu categories (no sales data exists, so no "bestseller" claim). */
export default function QuickCategories({ pizzas }: { pizzas: Pizza[] }) {
  const [category, setCategory] = useState<PizzaCategory | "All">("All");
  const categories = useMemo(
    () => CATEGORIES.filter((c) => c === "All" || pizzas.some((p) => p.category === c)),
    [pizzas]
  );
  const visible = useMemo(
    () =>
      pizzas
        .filter((p) => category === "All" || p.category === category)
        .sort((a, b) => b.addedAt - a.addedAt)
        .slice(0, 4),
    [pizzas, category]
  );
  if (pizzas.length === 0) return null;

  return (
    <section className={styles.section} aria-labelledby="quick-categories-heading">
      <h2 id="quick-categories-heading" className={styles.heading}>Quick Categories</h2>
      <div className={styles.pills} role="tablist" aria-label="Browse by category">
        {categories.map((c) => (
          <button key={c} type="button" role="tab" aria-selected={c === category} className={`${styles.pill} ${c === category ? styles.pillActive : ""}`} onClick={() => setCategory(c)}>
            {c}
          </button>
        ))}
      </div>
      <ul className={styles.grid}>
        {visible.map((pizza, i) => (
          <li key={pizza.id}><MiniCard pizza={pizza} eager={i < 4} /></li>
        ))}
      </ul>
    </section>
  );
}
