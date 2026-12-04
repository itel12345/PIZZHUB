"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@/components/auth/context";
import { getStoredAuthToken } from "@/components/auth";
import { privateKey, useCachedResource } from "@/lib/client-cache";
import { useCart, useCartToast } from "@/components/cart";
import type { Pizza } from "@/lib/pizza";
import type { OrderDTO } from "@/lib/orders";
import type { AddressDTO } from "@/lib/addresses";
import styles from "./HomeTopBar.module.css";

/**
 * Only shows what existing data supports: the signed-in customer's default
 * saved address (GET /api/addresses) and a reorder of their latest order
 * (GET /api/orders) priced from the live menu. No delivery-time promise.
 */
export default function HomeTopBar({ pizzas }: { pizzas: Pizza[] }) {
  const { status, user } = useAuth();
  const isAuthenticated = status === "authenticated";
  const { addToCart } = useCart();
  const { showAddedToast } = useCartToast();
  const [state, setState] = useState<"idle" | "busy" | "done" | "failed">("idle");

  // Shared, per-user cache: coming back to the homepage renders the saved
  // address and "Order Again" immediately and refreshes them silently.
  const userId = isAuthenticated && user ? user.id : null;
  const authHeaders = (): HeadersInit => {
    const token = getStoredAuthToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  };
  const { data: addresses } = useCachedResource<AddressDTO[]>(
    userId ? privateKey(userId, "addresses") : null,
    async () => {
      const response = await fetch("/api/addresses", { headers: authHeaders() });
      if (!response.ok) throw new Error(`addresses ${response.status}`);
      return ((await response.json()) as { addresses: AddressDTO[] }).addresses;
    }
  );
  const { data: recentOrders } = useCachedResource<OrderDTO[]>(
    userId ? privateKey(userId, "orders:recent") : null,
    async () => {
      const response = await fetch("/api/orders?page=1&pageSize=5", { headers: authHeaders() });
      if (!response.ok) throw new Error(`orders ${response.status}`);
      return ((await response.json()) as { orders: OrderDTO[] }).orders;
    }
  );
  const address = addresses ? (addresses.find((a) => a.isDefault) ?? addresses[0] ?? null) : null;
  const lastOrder = recentOrders ? (recentOrders.find((o) => o.status !== "cancelled") ?? null) : null;

  const menuById = new Map(pizzas.map((p) => [String(p.dbId), p]));
  const reorderable = isAuthenticated && lastOrder
    ? lastOrder.items.filter((i) => menuById.has(i.pizzaId))
    : [];
  const thumb = reorderable[0] ? menuById.get(reorderable[0].pizzaId)?.image : undefined;

  const reorder = async () => {
    setState("busy");
    let ok = true;
    for (const item of reorderable) {
      const pizza = menuById.get(item.pizzaId);
      if (!pizza) continue;
      const added = await addToCart(
        { pizzaId: String(pizza.dbId), name: pizza.name, image: pizza.image, price: pizza.price },
        item.quantity
      );
      if (!added) ok = false;
    }
    if (ok) showAddedToast("Your last order");
    setState(ok ? "done" : "failed");
    window.setTimeout(() => setState("idle"), 2200);
  };

  const addressText = address ? `${address.street}, ${address.city}` : null;

  return (
    <div className={styles.wrap}>
      <div className={styles.bar}>
        <div className={styles.address}>
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={styles.pin}>
            <path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            <circle cx="12" cy="10" r="2.4" stroke="currentColor" strokeWidth="1.8" />
          </svg>
          {addressText ? (
            <Link href="/profile/addresses" className={styles.addressLink}>{addressText}</Link>
          ) : status === "loading" || (isAuthenticated && addresses === undefined) ? (
            // Reserves the link's line while the session / saved addresses are
            // still unknown, so "Add a delivery address" never flashes for a
            // customer who has one (it used to, on every refresh).
            <span className={styles.addressLink} aria-hidden="true">&nbsp;</span>
          ) : (
            <Link href={isAuthenticated ? "/profile/addresses" : "/login?redirect=/"} className={styles.addressLink}>
              {isAuthenticated ? "Add a delivery address" : "Sign in to save a delivery address"}
            </Link>
          )}
        </div>

        {reorderable.length > 0 && (
          <>
            <span className={styles.divider} aria-hidden="true" />
            <div className={styles.again}>
              <span className={styles.againLabel}>Order Again</span>
              {thumb && (
                <span className={styles.thumb}>
                  <Image src={thumb} alt="" fill sizes="36px" className={styles.thumbImg} />
                </span>
              )}
              <button type="button" className={styles.reorder} onClick={reorder} disabled={state === "busy"}>
                {state === "done" ? "Added to cart" : state === "failed" ? "Try again" : state === "busy" ? "Adding…" : "1-Click Reorder"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
