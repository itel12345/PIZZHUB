"use client";

import { useCart } from "../hooks/useCart";
import { CartItem } from "../components/CartItem";
import { CartSummary } from "../components/CartSummary";
import { EmptyCart } from "../components/EmptyCart";
import type { PublicSiteSettingsDTO } from "@/lib/settings";
import styles from "./CartPage.module.css";

interface CartPageProps {
  /** Server-fetched settings, threaded down from app/cart/page.tsx —
   * see CartSummary for why. */
  initialSettings?: PublicSiteSettingsDTO;
}

/**
 * CartPage
 *
 * Content for the /cart route. Renders as a <div>, not <main> — the
 * src/app/cart/page.tsx route already supplies its own <main> wrapper
 * (same convention as every other page), so this stays a plain
 * container to avoid nesting two <main> landmarks. No background is
 * set on `.page` (see Layer 4 note in globals.css) so the ambient glow
 * container shows through, matching Menu/PizzaDetails/Favorites pages.
 */
export function CartPage({ initialSettings }: CartPageProps) {
  const { items, isReady } = useCart();

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <h1 className={styles.heading}>Shopping Cart</h1>

        {!isReady ? (
          // Not known yet: never claim the cart is empty (or show a stale
          // one). Same two-column footprint as the loaded cart.
          <div className={styles.layout} role="status" aria-busy="true">
            <span className={styles.srOnly}>Loading your cart…</span>
            <div className={styles.itemsColumn} aria-hidden="true">
              <div className={styles.skeletonRow} />
              <div className={styles.skeletonRow} />
            </div>
            <div className={styles.summaryColumn} aria-hidden="true">
              <div className={styles.skeletonSummary} />
            </div>
          </div>
        ) : items.length === 0 ? (
          <EmptyCart />
        ) : (
          <div className={styles.layout}>
            <section className={styles.itemsColumn} aria-label="Cart items">
              {items.map((item) => (
                <CartItem key={item.pizzaId} item={item} />
              ))}
            </section>

            <div className={styles.summaryColumn}>
              <CartSummary initialSettings={initialSettings} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}