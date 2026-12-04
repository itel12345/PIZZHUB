"use client";

import { useCallback, useState } from "react";
import { useCart, useCartToast } from "@/components/cart";
import type { Pizza } from "@/lib/pizza";

/** Same add-to-cart behaviour as PizzaCard, for the homepage-only cards. */
export function useQuickAdd(pizza: Pizza) {
  const [added, setAdded] = useState(false);
  const { items, addToCart } = useCart();
  const { showAddedToast, showQuantityUpdatedToast } = useCartToast();

  const add = useCallback(async () => {
    if (!pizza.isAvailable) return; // Sold Out; the server refuses it too
    const already = items.some((item) => item.pizzaId === String(pizza.dbId));
    const ok = await addToCart(
      { pizzaId: String(pizza.dbId), name: pizza.name, image: pizza.image, price: pizza.price },
      1
    );
    if (!ok) return;
    if (already) showQuantityUpdatedToast(pizza.name);
    else showAddedToast(pizza.name);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1600);
  }, [items, addToCart, pizza, showAddedToast, showQuantityUpdatedToast]);

  return { added, add };
}
