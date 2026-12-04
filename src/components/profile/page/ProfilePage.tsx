"use client";

import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@/components/auth";
import { useOrders, useReorder } from "@/components/orders";
import { useNotifications } from "@/components/notifications";
import { StatusPill } from "@/components/shared/StatusPill/StatusPill";
import { formatCedis } from "@/lib/format";
import ProfileHeader from "../components/ProfileHeader";
import LogoutSection from "../components/LogoutSection";
import { useRequireAuth } from "@/components/auth/hooks/useRequireAuth";
import { AccountPageSkeleton } from "@/components/shared/AccountPageSkeleton";
import styles from "./ProfilePage.module.css";

const shortId = (id: string) => id.slice(-8);
const formatDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { timeZone: "Africa/Accra", dateStyle: "medium" });
};

export function ProfilePage() {
  const { user, logout  } = useAuth();
  const authStatus = useRequireAuth("/login?redirect=%2Fprofile");
  const { orders, isLoading: ordersLoading, hasError: ordersError } = useOrders();
  const { unreadCount } = useNotifications();
  const { reorder, pendingOrderId, message } = useReorder();


  const handleLogout = () => {
    void logout();
  };

  if (authStatus !== "authenticated" || !user) {
    return <AccountPageSkeleton />;
  }

  const recent = orders.slice(0, 3);
  const lastOrder = orders[0];

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.grid}>
          <div className={styles.header}>
            <ProfileHeader user={user} />
          </div>

          <section className={`${styles.card} ${styles.quick}`} aria-labelledby="quick-heading">
            <h2 id="quick-heading" className={styles.cardHeading}>Quick Actions</h2>
            <div className={styles.pills}>
              <Link href="/profile/orders" className="hp-btn hp-btn-primary">Track Orders</Link>
              {lastOrder && (
                <button type="button" className="hp-btn hp-btn-primary" onClick={() => reorder(lastOrder)} disabled={pendingOrderId !== null}>
                  {pendingOrderId === lastOrder.id ? "Adding…" : "Reorder Last Meal"}
                </button>
              )}
              <Link href="/favorites" className="hp-btn hp-btn-outline">Favorites</Link>
            </div>
            {message && <p role="alert" className={styles.notice}>{message}</p>}
          </section>

          <section className={`${styles.card} ${styles.profile}`} aria-labelledby="profile-heading">
            <h2 id="profile-heading" className={styles.cardHeading}>My Profile</h2>
            <dl className={styles.facts}>
              <div><dt>Name</dt><dd>{user.name}</dd></div>
              <div><dt>Email</dt><dd>{user.email}</dd></div>
              <div><dt>Account</dt><dd>{user.role === "ADMIN" ? "Administrator" : "Customer"}</dd></div>
            </dl>
            <Link href="/profile/settings" className="hp-btn hp-btn-primary">Account Settings</Link>
          </section>

          <section className={`${styles.card} ${styles.orders}`} aria-labelledby="orders-heading">
            <div className={styles.cardHead}>
              <h2 id="orders-heading" className={styles.cardHeading}>Your Orders</h2>
              <Link href="/profile/orders" className={styles.viewAll}>View all orders</Link>
            </div>
            {ordersLoading ? (
              <div role="status" aria-busy="true" className={styles.skeletonList}><span className={styles.srOnly}>Loading your orders…</span><div className={styles.skeletonRow} /><div className={styles.skeletonRow} /></div>
            ) : ordersError ? (
              <p className={styles.muted}>We couldn&apos;t load your orders right now.</p>
            ) : recent.length === 0 ? (
              <p className={styles.muted}>No orders yet. <Link href="/menu" className={styles.inline}>Browse the menu</Link></p>
            ) : (
              <ul className={styles.orderList}>
                {recent.map((o) => (
                  <li key={o.id} className={styles.orderRow}>
                    <span className={styles.orderThumb}>
                      {o.items[0] && <Image src={o.items[0].image} alt="" fill sizes="44px" className={styles.thumbImg} />}
                    </span>
                    <Link href={`/profile/orders?order=${o.id}`} className={styles.orderId}>#{shortId(o.id)}</Link>
                    <span className={styles.orderDate}>{formatDate(o.placedAt)}</span>
                    <StatusPill status={o.status} />
                    <span className={styles.orderTotal}>{formatCedis(o.total)}</span>
                    <button type="button" className={styles.reorder} onClick={() => reorder(o)} disabled={pendingOrderId !== null}>
                      {pendingOrderId === o.id ? "Adding…" : "Reorder"}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <Link href="/profile/notifications" className={`${styles.card} ${styles.linkCard} ${styles.notifications}`}>
            <span>
              <span className={styles.cardHeading}>Notifications</span>
              <span className={styles.muted}>{unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}</span>
            </span>
            {unreadCount > 0 && <span className={styles.badge}>{unreadCount}</span>}
          </Link>

          <Link href="/profile/settings" className={`${styles.card} ${styles.linkCard} ${styles.settings}`}>
            <span>
              <span className={styles.cardHeading}>Settings</span>
              <span className={styles.muted}>Photo, password and preferences</span>
            </span>
          </Link>
        </div>

        <LogoutSection onLogout={handleLogout} />
      </div>
    </div>
  );
}
