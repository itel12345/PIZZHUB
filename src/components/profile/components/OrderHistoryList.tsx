"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useOrders, useReorder, type Order } from "@/components/orders";
import { SlideInPanel } from "@/components/shared/SlideInPanel/SlideInPanel";
import { StatusPill } from "@/components/shared/StatusPill/StatusPill";
import { formatCedis } from "@/lib/format";
import styles from "./OrderHistoryList.module.css";

type Filter = "all" | Order["status"];

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All Orders" },
  { value: "confirmed", label: "Confirmed" },
  { value: "pending", label: "Pending" },
  { value: "cancelled", label: "Cancelled" },
];

const DELIVERY_LABELS: Record<string, string> = {
  standard: "Standard Delivery",
  express: "Express Delivery",
  pickup: "Pickup",
};

function formatPlacedAt(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-GB", { timeZone: "Africa/Accra", dateStyle: "medium", timeStyle: "short" });
}

const shortId = (order: Order) => order.id.slice(-8);

export function OrderHistoryList() {
  const { orders, page, totalPages, isLoading, hasError, goToPage, retry } = useOrders();
  const { reorder, pendingOrderId, message } = useReorder();
  const [filter, setFilter] = useState<Filter>("all");
  // "Track Order" on a notification links here as /profile/orders?order=<id>.
  // useSearchParams is route-aware, so it is correct during client-side
  // navigation (window.location is not updated until after the first render).
  const searchParams = useSearchParams();
  const [selectedId, setSelectedId] = useState<string | null>(() => searchParams.get("order"));

  if (isLoading) {
    return (
      <ul className={styles.grid} aria-hidden="true">
        {Array.from({ length: 4 }).map((_, i) => (
          <li key={i} className={`${styles.card} ${styles.skeleton}`} />
        ))}
      </ul>
    );
  }

  if (hasError) {
    return (
      <div className={styles.empty}>
        <p>We couldn&apos;t load your orders. This is usually temporary.</p>
        <button type="button" className="hp-btn hp-btn-primary" onClick={retry}>Try again</button>
      </div>
    );
  }

  if (orders.length === 0 && page === 1) {
    return (
      <div className={styles.empty}>
        <p>You haven&apos;t placed any orders yet.</p>
        <Link href="/menu" className="hp-btn hp-btn-primary">Browse the menu</Link>
      </div>
    );
  }

  const visible = orders.filter((o) => filter === "all" || o.status === filter);
  const selected = orders.find((o) => o.id === selectedId) ?? null;

  return (
    <>
      <div className={styles.filters} role="tablist" aria-label="Filter orders by status">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="tab"
            aria-selected={filter === f.value}
            className={`${styles.filter} ${filter === f.value ? styles.filterActive : ""}`}
            onClick={() => setFilter(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {message && <p role="alert" className={styles.notice}>{message}</p>}

      <div className={`${styles.layout} ${selected ? styles.layoutWithPanel : ""}`}>
        <div>
          {visible.length === 0 ? (
            <p className={styles.noMatch}>No {filter === "all" ? "" : filter} orders on this page.</p>
          ) : (
            <ul className={styles.grid}>
              {visible.map((order) => (
                <li key={order.id} className={`${styles.card} ${order.id === selectedId ? styles.cardSelected : ""}`}>
                  <button
                    type="button"
                    className={styles.cardMain}
                    onClick={() => setSelectedId(order.id)}
                    aria-pressed={order.id === selectedId}
                  >
                    <span className={styles.thumb}>
                      {order.items[0] && (
                        <Image src={order.items[0].image} alt="" fill sizes="64px" className={styles.thumbImage} />
                      )}
                    </span>
                    <span className={styles.cardText}>
                      <span className={styles.orderId}>#{shortId(order)}</span>
                      <span className={styles.placedAt}>{formatPlacedAt(order.placedAt)}</span>
                      <StatusPill status={order.status} />
                    </span>
                  </button>
                  <button
                    type="button"
                    className={styles.reorderMini}
                    onClick={() => reorder(order)}
                    disabled={pendingOrderId !== null}
                    aria-label={`Reorder ${shortId(order)}`}
                  >
                    {pendingOrderId === order.id ? "Adding…" : "Reorder"}
                  </button>
                </li>
              ))}
            </ul>
          )}

          {totalPages > 1 && (
            <nav className={styles.pagination} aria-label="Order pages">
              <button type="button" className="hp-btn hp-btn-outline" onClick={() => goToPage(page - 1)} disabled={page <= 1}>Previous</button>
              <span className={styles.pageInfo}>Page {page} of {totalPages}</span>
              <button type="button" className="hp-btn hp-btn-outline" onClick={() => goToPage(page + 1)} disabled={page >= totalPages}>Next</button>
            </nav>
          )}
        </div>

        {selected && (
          <SlideInPanel title="Order Details & Receipt" onClose={() => setSelectedId(null)}>
            <div className={styles.receiptHead}>
              <div>
                <p className={styles.receiptLabel}>Selected Order</p>
                <p className={styles.receiptId}>#{shortId(selected)}</p>
                <p className={styles.receiptDate}>{formatPlacedAt(selected.placedAt)}</p>
              </div>
              <StatusPill status={selected.status} />
            </div>

            <ul className={styles.receiptItems}>
              {selected.items.map((item) => (
                <li key={item.pizzaId} className={styles.receiptItem}>
                  <span className={styles.receiptThumb}>
                    <Image src={item.image} alt="" fill sizes="48px" className={styles.thumbImage} />
                  </span>
                  <span className={styles.receiptName}>{item.name}</span>
                  <span className={styles.receiptQty}>{item.quantity}×</span>
                  <span className={styles.receiptLine}>{formatCedis(item.price * item.quantity)}</span>
                </li>
              ))}
            </ul>

            <div className={styles.block}>
              <h3 className={styles.blockHeading}>Delivery Address</h3>
              <p className={styles.blockText}>
                {[selected.address.street, selected.address.city, selected.address.region].filter(Boolean).join(", ")}
              </p>
              <p className={styles.blockMuted}>{DELIVERY_LABELS[selected.deliveryMethod] ?? selected.deliveryMethod}</p>
            </div>

            <dl className={styles.totals}>
              <div className={styles.totalRow}><dt>Subtotal</dt><dd>{formatCedis(selected.subtotal)}</dd></div>
              <div className={styles.totalRow}><dt>Delivery Fee</dt><dd>{formatCedis(selected.deliveryFee)}</dd></div>
              {selected.tax > 0 && <div className={styles.totalRow}><dt>Tax</dt><dd>{formatCedis(selected.tax)}</dd></div>}
              <div className={styles.totalRow}>
                <dt>Payment</dt>
                <dd>
                  {selected.paymentMethod === "cod" ? (
                    "Cash on Delivery"
                  ) : (
                    <span className={styles.paystackMark}>Paystack</span>
                  )}
                </dd>
              </div>
              <div className={`${styles.totalRow} ${styles.grand}`}><dt>Total</dt><dd>{formatCedis(selected.total)}</dd></div>
            </dl>

            <button
              type="button"
              className="hp-btn hp-btn-primary"
              onClick={() => reorder(selected)}
              disabled={pendingOrderId !== null}
            >
              {pendingOrderId === selected.id ? "Adding to cart…" : "1-Click Reorder"}
            </button>
          </SlideInPanel>
        )}
      </div>
    </>
  );
}
