"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useCart } from "../hooks/useCart";
import { usePublicSettings } from "@/hooks/usePublicSettings";
import { formatCedis } from "@/lib/format";
import styles from "./CartPanel.module.css";

interface CartPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * The small "Your Cart" box that opens from the navbar cart icon. It can be
 * hidden at any time: the X button, the Escape key, a tap outside the box,
 * or navigating anywhere all close it. Totals use the same inputs as the
 * server (subtotal + delivery fee + tax from site settings); the server
 * still recomputes everything at checkout.
 */
export default function CartPanel({ isOpen, onClose }: CartPanelProps) {
  const { items, itemCount, subtotal, increaseQuantity, decreaseQuantity, removeFromCart } = useCart();
  const { deliveryFee, taxRate } = usePublicSettings();
  const pathname = usePathname();
  const panelRef = useRef<HTMLElement | null>(null);

  // Close when the page changes (e.g. after tapping Checkout).
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current !== pathname) {
      lastPath.current = pathname;
      if (isOpen) onClose();
    }
  }, [pathname, isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    panelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const tax = Math.round(subtotal * (taxRate / 100) * 100) / 100;
  const total = subtotal + deliveryFee + tax;

  return (
    <>
      <div className={styles.scrim} onClick={onClose} aria-hidden="true" />
      <aside
        ref={panelRef}
        className={styles.panel}
        role="dialog"
        aria-label="Your cart"
        tabIndex={-1}
      >
        <div className={styles.header}>
          <h2 className={styles.title}>
            Your Cart
            {itemCount > 0 && <span className={styles.count}>{itemCount}</span>}
          </h2>
          <button type="button" className={styles.hideButton} onClick={onClose} aria-label="Hide cart">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {items.length === 0 ? (
          <div className={styles.empty}>
            <p>Your cart is empty.</p>
            <Link href="/menu" className="hp-btn hp-btn-primary" onClick={onClose}>
              Browse the menu
            </Link>
          </div>
        ) : (
          <>
            <ul className={styles.list}>
              {items.map((item) => (
                <li key={item.pizzaId} className={styles.item}>
                  <div className={styles.thumb}>
                    <Image src={item.image} alt="" fill sizes="52px" className={styles.thumbImage} />
                  </div>
                  <div className={styles.details}>
                    <p className={styles.name}>{item.name}</p>
                    <p className={styles.unit}>{formatCedis(item.price)}</p>
                    <div className={styles.stepper} role="group" aria-label={`Quantity for ${item.name}`}>
                      <button
                        type="button"
                        onClick={() => decreaseQuantity(item.pizzaId)}
                        disabled={item.quantity <= 1}
                        aria-label={`Decrease quantity of ${item.name}`}
                      >
                        −
                      </button>
                      <span aria-live="polite">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => increaseQuantity(item.pizzaId)}
                        aria-label={`Increase quantity of ${item.name}`}
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className={styles.lineEnd}>
                    <span className={styles.lineTotal}>{formatCedis(item.price * item.quantity)}</span>
                    <button
                      type="button"
                      className={styles.remove}
                      onClick={() => removeFromCart(item.pizzaId)}
                      aria-label={`Remove ${item.name} from cart`}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <dl className={styles.totals}>
              <div className={styles.row}>
                <dt>Subtotal</dt>
                <dd>{formatCedis(subtotal)}</dd>
              </div>
              <div className={styles.row}>
                <dt>Delivery Fee</dt>
                <dd>{formatCedis(deliveryFee)}</dd>
              </div>
              {tax > 0 && (
                <div className={styles.row}>
                  <dt>Tax</dt>
                  <dd>{formatCedis(tax)}</dd>
                </div>
              )}
              <div className={`${styles.row} ${styles.totalRow}`}>
                <dt>Total</dt>
                <dd>{formatCedis(total)}</dd>
              </div>
            </dl>

            <div className={styles.footer}>
              <Link href="/checkout" className="hp-btn hp-btn-primary" onClick={onClose}>
                Checkout · {formatCedis(total)}
              </Link>
              <Link href="/cart" className={styles.viewCart} onClick={onClose}>
                View full cart
              </Link>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
