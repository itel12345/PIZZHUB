"use client";

import Link from "next/link";
import { NotificationsList } from "../components/NotificationsList";
import { useRequireAuth } from "@/components/auth/hooks/useRequireAuth";
import { AccountPageSkeleton } from "@/components/shared/AccountPageSkeleton";
import styles from "./NotificationsPage.module.css";

export function NotificationsPage() {
  const authStatus = useRequireAuth("/login?redirect=%2Fprofile%2Fnotifications");


  if (authStatus !== "authenticated") {
    return <AccountPageSkeleton />;
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.header}>
          <Link href="/profile" className={styles.backLink}>
            ← Back to profile
          </Link>
          <h1 className={styles.heading}>Notifications</h1>
          <p className={styles.subheading}>Manage your culinary updates.</p>
        </div>
        <NotificationsList />
      </div>
    </div>
  );
}
