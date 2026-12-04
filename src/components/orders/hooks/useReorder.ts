"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart";
import type { Order } from "./useOrder";

/**
 * "1-Click Reorder": puts every line of a past order back in the cart with
 * its original quantity, then continues to checkout. Prices are NOT copied
 * from the old order: the cart always prices from the live menu, and the
 * server re-prices at checkout. Items that no longer exist fail to add and
 * are reported instead of silently skipped.
 */
export function useReorder() {
  const router = useRouter();
  const { addToCart } = useCart();
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const reorder = useCallback(
    async (order: Order) => {
      setPendingOrderId(order.id);
      setMessage(null);
      let failed = 0;
      for (const item of order.items) {
        const ok = await addToCart(
          { pizzaId: item.pizzaId, name: item.name, image: item.image, price: item.price },
          item.quantity
        );
        if (!ok) failed += 1;
      }
      setPendingOrderId(null);
      if (failed === order.items.length) {
        setMessage("Those items aren't available right now.");
        return;
      }
      if (failed > 0) {
        setMessage(`${failed} item${failed === 1 ? " is" : "s are"} no longer available and was left out.`);
      }
      router.push("/checkout");
    },
    [addToCart, router]
  );

  return { reorder, pendingOrderId, message };
}
