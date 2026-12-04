"use client";

import Link from "next/link";
import Image from "next/image";
import type { Pizza } from "@/lib/pizza";
import { formatCedis } from "@/lib/format";
import { toTitleCase } from "@/lib/text";
import { useQuickAdd } from "./useQuickAdd";
import { CartIcon } from "./CartIcon";
import styles from "./ChefPicks.module.css";

function PickCard({ pizza }: { pizza: Pizza }) {
  const { added, add } = useQuickAdd(pizza);
  const name = toTitleCase(pizza.name);
  return (
    <article className={styles.card}>
      <Link href={`/menu/${pizza.id}`} className={styles.link}>
        <div className={styles.photo}>
          <Image src={pizza.image} alt={name} fill sizes="(min-width: 900px) 560px, 100vw" className={styles.photoImg} />
        </div>
        <h3 className={styles.name}>{name}</h3>
        <p className={styles.sub}>{pizza.ingredients.slice(0, 4).join(", ") || pizza.category}</p>
      </Link>
      <div className={styles.row}>
        <span className={styles.price}>{formatCedis(pizza.price)}</span>
        {!pizza.isAvailable && <span className={styles.soldOut}>Sold out</span>}
        <button type="button" className={styles.cart} onClick={add} disabled={!pizza.isAvailable} aria-label={!pizza.isAvailable ? `${name} is sold out` : added ? `${name} added to cart` : `Add ${name} to cart`}>
          <CartIcon added={added} />
        </button>
      </div>
    </article>
  );
}

/**
 * Two featured dishes from the real menu. There are no combo products in the
 * database, so this is "Chef's Picks" (Chef's Selection items first, then the
 * best-rated food), not an invented combo with an invented price or time.
 */
export default function ChefPicks({ pizzas }: { pizzas: Pizza[] }) {
  const food = pizzas.filter((p) => p.category !== "Drinks" && p.category !== "Desserts");
  const picks = [...food]
    .sort((a, b) => Number(b.isPremium ?? false) - Number(a.isPremium ?? false) || b.rating - a.rating)
    .slice(0, 2);
  if (picks.length === 0) return null;

  return (
    <section className={styles.section} aria-labelledby="chef-picks-heading">
      <h2 id="chef-picks-heading" className={styles.heading}>Chef&apos;s Picks</h2>
      <div className={styles.grid}>
        {picks.map((pizza) => (
          <PickCard key={pizza.id} pizza={pizza} />
        ))}
      </div>
    </section>
  );
}
