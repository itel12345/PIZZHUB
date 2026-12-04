"use client";

import Link from "next/link";
import Image from "next/image";
import type { Pizza } from "@/lib/pizza";
import { formatCedis } from "@/lib/format";
import { shortSubtitle, toTitleCase } from "@/lib/text";
import { useQuickAdd } from "./useQuickAdd";
import { CartIcon } from "./CartIcon";
import styles from "./DishCard.module.css";

/** Homepage-only minimalist card with a concave cradle for the plate. */
export default function DishCard({ pizza, eager = false }: { pizza: Pizza; eager?: boolean }) {
  const { added, add } = useQuickAdd(pizza);
  const name = toTitleCase(pizza.name);

  return (
    <article className={styles.card}>
      <div className={styles.shape} aria-hidden="true" />
      <Link href={`/menu/${pizza.id}`} className={styles.plate} aria-label={name}>
        <Image
          src={pizza.image}
          alt=""
          fill
          sizes="160px"
          className={styles.plateImage}
          loading={eager ? "eager" : undefined}
        />
      </Link>
      <div className={styles.body}>
        <Link href={`/menu/${pizza.id}`} className={styles.text}>
          <h3 className={styles.name}>{name}</h3>
          <p className={styles.subtitle}>{shortSubtitle(pizza.ingredients, pizza.category)}</p>
        </Link>
        <div className={styles.row}>
          <span className={styles.price}>{formatCedis(pizza.price)}</span>
          {!pizza.isAvailable && <span className={styles.soldOut}>Sold out</span>}
          <button
            type="button"
            className={styles.cart}
            onClick={add}
            disabled={!pizza.isAvailable}
            aria-label={!pizza.isAvailable ? `${name} is sold out` : added ? `${name} added to cart` : `Add ${name} to cart`}
          >
            <CartIcon added={added} />
          </button>
        </div>
      </div>
    </article>
  );
}
