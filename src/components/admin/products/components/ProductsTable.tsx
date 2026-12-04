// src/components/admin/products/components/ProductsTable.tsx
//
// "Delete" is an archive (soft delete). Now a client component (needed for delete state + the confirm
// dialog). After a successful delete, router.refresh() re-runs the
// server component at /admin/products/page.tsx, which re-fetches from
// Postgres — so the table never holds its own "source of truth" copy
// of the list, it just re-renders with what the server just fetched.

"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Pizza } from "@/lib/pizza";
import { useAdminProducts } from "../hooks/useAdminProducts";
import DeleteProductDialog from "./DeleteProductDialog";
import styles from "./ProductsTable.module.css";
import { formatCedis } from "@/lib/format";

interface ProductsTableProps {
  pizzas: Pizza[];
  /** Archived view: show a Restore button instead of the edit actions. */
  archived?: boolean;
}

export default function ProductsTable({ pizzas, archived = false }: ProductsTableProps) {
  const router = useRouter();
  const { deletePizza, deleting, deleteError, setAvailability, restorePizza } = useAdminProducts();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);
  const [pizzaToDelete, setPizzaToDelete] = useState<Pizza | null>(null);

  const handleConfirmDelete = async () => {
    if (!pizzaToDelete) return;

    try {
      await deletePizza(pizzaToDelete.id);
      setPizzaToDelete(null);
      router.refresh();
    } catch {
      // deleteError is already set by the hook; dialog stays open so
      // the admin can see why (e.g. the FK-conflict message) and decide.
    }
  };

  const handleToggleAvailability = async (pizza: Pizza) => {
    setBusyId(pizza.id);
    setAvailabilityError(null);
    try {
      await setAvailability(pizza.id, !pizza.isAvailable);
      router.refresh();
    } catch (err) {
      setAvailabilityError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusyId(null);
    }
  };

  const handleRestore = async (pizza: Pizza) => {
    setBusyId(pizza.id);
    setAvailabilityError(null);
    try {
      await restorePizza(pizza.id);
      router.refresh();
    } catch (err) {
      setAvailabilityError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusyId(null);
    }
  };

  if (pizzas.length === 0) {
    return (
      <p className={styles.empty}>
        {archived ? "No archived products." : "No products match these filters."}
      </p>
    );
  }

  return (
    <>
      {availabilityError && (
        <p className={styles.errorNote} role="alert">
          {availabilityError}
        </p>
      )}
      <ul className={styles.grid}>
        {pizzas.map((pizza) => (
          <li key={pizza.id} className={styles.card}>
            <div className={styles.top}>
              <div className={styles.thumbnailWrapper}>
                <Image src={pizza.image} alt="" fill sizes="64px" className={styles.thumbnail} />
              </div>
              <div className={styles.titleBlock}>
                <h2 className={styles.pizzaName}>{pizza.name}</h2>
                <p className={styles.price}>{formatCedis(pizza.price)}</p>
              </div>
            </div>
            <div className={styles.meta}>
              <span className={styles.categoryPill}>{pizza.category}</span>
              <span className={styles.rating}>
                <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.star}>
                  <path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.7 7-6.3-3.9L5.7 21l1.7-7-5.4-4.7 7.1-.6L12 2z" fill="currentColor" />
                </svg>
                {pizza.rating.toFixed(1)} / 5
              </span>
              {pizza.isPremium ? (
                <span className={styles.badge}>Premium</span>
              ) : (
                <span className={styles.badgeMuted}>Standard</span>
              )}
              {!pizza.isAvailable && <span className={styles.soldOut}>Sold Out</span>}
            </div>
            {archived ? (
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.editLink}
                  onClick={() => handleRestore(pizza)}
                  disabled={busyId === pizza.id}
                  aria-label={`Restore ${pizza.name} to the menu`}
                >
                  {busyId === pizza.id ? "Restoring…" : "Restore"}
                </button>
              </div>
            ) : (
            <div className={styles.actions}>
              <Link href={`/admin/products/${pizza.id}`} className={styles.editLink} aria-label={`Edit ${pizza.name}`}>
                Edit
              </Link>
              <button
                type="button"
                className={styles.editLink}
                onClick={() => handleToggleAvailability(pizza)}
                disabled={busyId === pizza.id}
                aria-label={pizza.isAvailable ? `Mark ${pizza.name} as sold out` : `Mark ${pizza.name} as available`}
              >
                {busyId === pizza.id ? "Saving…" : pizza.isAvailable ? "Mark sold out" : "Mark available"}
              </button>
              <button type="button" className={styles.deleteButton} onClick={() => setPizzaToDelete(pizza)} aria-label={`Archive ${pizza.name}`}>
                Archive
              </button>
            </div>
            )}
          </li>
        ))}
      </ul>
      <DeleteProductDialog
        pizza={pizzaToDelete}
        deleting={deleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onClose={() => setPizzaToDelete(null)}
      />
    </>
  );
}