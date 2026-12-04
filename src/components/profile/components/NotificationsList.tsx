"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useNotifications, type Notification } from "@/components/notifications";
import { useOrder, useOrders } from "@/components/orders";
import { SlideInPanel } from "@/components/shared/SlideInPanel/SlideInPanel";
import { StatusPill } from "@/components/shared/StatusPill/StatusPill";
import styles from "./NotificationsList.module.css";

type Filter = "all" | "unread" | "payments" | "status";

// "Payments" = the payment-related notifications the backend creates
// ("Payment confirmed" / "Payment failed"); "Order Status" = everything else.
const isPayment = (n: Notification) => n.type === "PAYMENT_FAILED" || n.title.toLowerCase().startsWith("payment");

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-GB", { timeZone: "Africa/Accra", dateStyle: "medium", timeStyle: "short" });
}

const shortOrderId = (id: string) => id.slice(-8);

/** Live preview of the order a notification is about. */
function LinkedOrder({ orderId }: { orderId: string }) {
  const { order, isLoading, notFound } = useOrder(orderId);
  if (isLoading) return <div className={`${styles.preview} ${styles.previewLoading}`} aria-hidden="true" />;
  if (notFound || !order) return <p className={styles.muted}>This order is no longer available.</p>;
  const first = order.items[0];
  return (
    <div className={styles.preview}>
      <div className={styles.previewImage}>
        {first && <Image src={first.image} alt={first.name} fill sizes="320px" className={styles.previewImg} />}
      </div>
      <div className={styles.previewRow}>
        <span className={styles.previewId}>#{shortOrderId(order.id)}</span>
        <StatusPill status={order.status} />
      </div>
      <p className={styles.muted}>
        {order.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
      </p>
      <Link href={`/profile/orders?order=${order.id}`} className="hp-btn hp-btn-primary">
        Track Order
      </Link>
    </div>
  );
}

export function NotificationsList() {
  const {
    notifications, unreadCount, total, isLoading, hasError, page, totalPages,
    goToPage, retry, markAsRead, markAllAsRead, deleteNotification, clearAll,
  } = useNotifications();
  // Used only to borrow each order's dish photo for the card thumbnails.
  const { orders } = useOrders();
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [confirmingClear, setConfirmingClear] = useState(false);

  if (isLoading) {
    return (
      <ul className={styles.grid} aria-hidden="true">
        {Array.from({ length: 4 }).map((_, i) => <li key={i} className={`${styles.card} ${styles.skeleton}`} />)}
      </ul>
    );
  }
  if (hasError) {
    return (
      <div className={styles.empty}>
        <p>We couldn&apos;t load your notifications. This is usually temporary.</p>
        <button type="button" className="hp-btn hp-btn-primary" onClick={retry}>Try again</button>
      </div>
    );
  }
  if (notifications.length === 0 && page === 1) {
    return <div className={styles.empty}><p>You don&apos;t have any notifications yet.</p></div>;
  }

  const imageFor = (orderId: string | null) =>
    orderId ? orders.find((o) => o.id === orderId)?.items[0]?.image ?? null : null;

  const visible = notifications.filter((n) =>
    filter === "all" ? true : filter === "unread" ? !n.isRead : filter === "payments" ? isPayment(n) : !isPayment(n)
  );
  const selected = notifications.find((n) => n.id === selectedId) ?? null;

  const open = (n: Notification) => {
    setSelectedId(n.id);
    if (!n.isRead) void markAsRead(n.id);
  };

  const actions = (
    <div className={styles.actions}>
      <button type="button" className="hp-btn hp-btn-primary" onClick={() => void markAllAsRead()} disabled={unreadCount === 0}>
        Mark all as read
      </button>
      {confirmingClear ? (
        <span className={styles.confirm}>
          <button type="button" className="hp-btn hp-btn-secondary" onClick={() => { void clearAll(); setConfirmingClear(false); setSelectedId(null); }}>
            Yes, clear all
          </button>
          <button type="button" className="hp-btn hp-btn-outline" onClick={() => setConfirmingClear(false)}>Cancel</button>
        </span>
      ) : (
        <button type="button" className="hp-btn hp-btn-outline" onClick={() => setConfirmingClear(true)}>Clear all</button>
      )}
    </div>
  );

  const FILTERS: { value: Filter; label: string }[] = [
    { value: "all", label: `All (${total})` },
    { value: "unread", label: "Unread" },
    { value: "payments", label: "Payments" },
    { value: "status", label: "Order Status" },
  ];

  return (
    <>
      <div className={styles.filters} role="tablist" aria-label="Filter notifications">
        {FILTERS.map((f) => (
          <button key={f.value} type="button" role="tab" aria-selected={filter === f.value}
            className={`${styles.filter} ${filter === f.value ? styles.filterActive : ""}`} onClick={() => setFilter(f.value)}>
            {f.label}
          </button>
        ))}
      </div>

      <div className={`${styles.layout} ${selected ? styles.layoutWithPanel : ""}`}>
        <div>
          {visible.length === 0 ? (
            <p className={styles.noMatch}>Nothing here for this filter.</p>
          ) : (
            <ul className={styles.grid}>
              {visible.map((n) => {
                const img = imageFor(n.orderId);
                return (
                  <li key={n.id} className={`${styles.card} ${n.id === selectedId ? styles.cardSelected : ""}`}>
                    <button type="button" className={styles.cardMain} onClick={() => open(n)} aria-pressed={n.id === selectedId}>
                      <span className={styles.thumb}>
                        {img ? (
                          <Image src={img} alt="" fill sizes="56px" className={styles.thumbImage} />
                        ) : (
                          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={styles.thumbIcon}>
                            <path d="M6 10a6 6 0 1 1 12 0c0 4 1.5 5.5 1.5 5.5H4.5S6 14 6 10Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
                            <path d="M10 19a2 2 0 0 0 4 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                          </svg>
                        )}
                      </span>
                      <span className={styles.cardText}>
                        {n.orderId && <span className={styles.orderId}>#{shortOrderId(n.orderId)}</span>}
                        <span className={styles.title}>{n.title}</span>
                        <span className={styles.message}>{n.message}</span>
                        <span className={styles.timestamp}>{formatTimestamp(n.createdAt)}</span>
                      </span>
                    </button>
                    {!n.isRead && <span className={styles.unreadDot} role="img" aria-label="Unread" />}
                    <button type="button" className={styles.dismiss} onClick={() => void deleteNotification(n.id)} aria-label={`Dismiss: ${n.title}`}>
                      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {totalPages > 1 && (
            <nav className={styles.pagination} aria-label="Notification pages">
              <button type="button" className="hp-btn hp-btn-outline" onClick={() => goToPage(page - 1)} disabled={page <= 1}>Previous</button>
              <span className={styles.pageInfo}>Page {page} of {totalPages}</span>
              <button type="button" className="hp-btn hp-btn-outline" onClick={() => goToPage(page + 1)} disabled={page >= totalPages}>Next</button>
            </nav>
          )}
        </div>

        {selected && (
          <SlideInPanel title="Notification Activity & Quick Actions" onClose={() => setSelectedId(null)}>
            {actions}
            <div>
              <h3 className={styles.panelHeading}>{selected.title}</h3>
              <p className={styles.muted}>{selected.message}</p>
              <p className={styles.timestamp}>{formatTimestamp(selected.createdAt)}</p>
            </div>
            {selected.orderId && <LinkedOrder orderId={selected.orderId} />}
          </SlideInPanel>
        )}
      </div>
    </>
  );
}
