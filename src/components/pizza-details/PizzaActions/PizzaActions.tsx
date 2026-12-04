// src/components/pizza-details/PizzaActions/PizzaActions.tsx
//
// Ordering controls for the details page. Reuses the same FavoriteButton
// component PizzaCard uses (no duplicated favorite logic) and mirrors the
// same stepper + Add to Cart pattern, just laid out for a wider page.
//
// NOTE: now requires pizzaImage + pizzaPrice in addition to the existing
// pizzaId/pizzaName props, since a real cart line needs an image and a
// price to render on the /cart page. Update the call site in
// PizzaDetailsPage.tsx to pass these two new props through from the
// pizza object it already has in scope.

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import FavoriteButton from "@/components/menu/PizzaCard/FavoriteButton";
import { useFavorites } from "@/components/favorites";
import { useCart, useCartToast } from "@/components/cart";
import styles from "./PizzaActions.module.css";

interface PizzaActionsProps {
  pizzaId: string;
  pizzaName: string;
  pizzaImage: string;
  pizzaPrice: number;
  /** false = Sold Out: ordering is disabled (the server enforces it too). */
  isAvailable?: boolean;
}

export default function PizzaActions({
  pizzaId,
  pizzaName,
  pizzaImage,
  pizzaPrice,
  isAvailable = true,
}: PizzaActionsProps) {
  const router = useRouter();
  const [quantity, setQuantity] = useState(1);
  const [ordering, setOrdering] = useState(false);
  const [added, setAdded] = useState(false);
  // Same global favorites source as PizzaCard and the Navbar badge — one
  // source of truth, per the spec.
  const { isFavorite, toggleFavorite } = useFavorites();
  // Same global cart source as PizzaCard and the Navbar badge.
  const { items, addToCart } = useCart();
  const { showAddedToast, showQuantityUpdatedToast } = useCartToast();

  const handleAdd = async () => {
    if (!isAvailable) return;
    // Captured before the add resolves — same reasoning as PizzaCard's
    // handleAdd: items only reflects the post-add state once this
    // component re-renders after the promise settles.
    const wasAlreadyInCart = items.some((item) => item.pizzaId === pizzaId);

    const succeeded = await addToCart(
      { pizzaId, name: pizzaName, image: pizzaImage, price: pizzaPrice },
      quantity
    );

    if (succeeded) {
      if (wasAlreadyInCart) {
        showQuantityUpdatedToast(pizzaName);
      } else {
        showAddedToast(pizzaName);
      }

      setAdded(true);
      window.setTimeout(() => setAdded(false), 1600);
    }
  };

  // "Order Now": add the chosen quantity, then go straight to checkout.
  const handleOrderNow = async () => {
    if (!isAvailable) return;
    setOrdering(true);
    const succeeded = await addToCart(
      { pizzaId, name: pizzaName, image: pizzaImage, price: pizzaPrice },
      quantity
    );
    if (succeeded) {
      router.push("/checkout");
    } else {
      setOrdering(false);
    }
  };

  return (
    <div className={styles.actions}>
      <div className={styles.stepper}>
        <button
          type="button"
          className={styles.stepperButton}
          disabled={!isAvailable}
          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
          aria-label={`Decrease quantity of ${pizzaName}`}
        >
          −
        </button>
        <span className={styles.quantity} aria-live="polite">
          {quantity}
        </span>
        <button
          type="button"
          className={styles.stepperButton}
          disabled={!isAvailable}
          onClick={() => setQuantity((q) => Math.min(9, q + 1))}
          aria-label={`Increase quantity of ${pizzaName}`}
        >
          +
        </button>
      </div>

      <button
        type="button"
        className={`${styles.addButton} ${added ? styles.addButtonActive : ""}`}
        onClick={handleAdd}
        disabled={!isAvailable}
      >
        {!isAvailable ? "Sold Out" : added ? "Added" : "Add to Cart"}
      </button>
      <button
        type="button"
        className={styles.orderButton}
        onClick={handleOrderNow}
        disabled={ordering || !isAvailable}
      >
        {ordering ? "Opening checkout…" : "Order Now"}
      </button>

      <div className={styles.favoriteSlot}>
        <FavoriteButton
          isFavorite={isFavorite(pizzaId)}
          onToggle={() => toggleFavorite(pizzaId)}
          pizzaName={pizzaName}
        />
      </div>
    </div>
  );
}