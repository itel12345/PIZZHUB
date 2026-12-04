"use client";

import { Suspense } from "react";
import Link from "next/link";
import { OrderHistoryList } from "../components/OrderHistoryList";
import { useRequireAuth } from "@/components/auth/hooks/useRequireAuth";
import { AccountPageSkeleton } from "@/components/shared/AccountPageSkeleton";
import styles from "./OrderHistoryPage.module.css";

export function OrderHistoryPage() {
  const authStatus = useRequireAuth("/login?redirect=%2Fprofile%2Forders");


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
          <h1 className={styles.heading}>Order History</h1>
          <p className={styles.subheading}>Everything you&apos;ve ordered from us.</p>
        </div>
        {/* useSearchParams (inside the list) needs a Suspense boundary on a prerendered page */}
        <Suspense fallback={null}>
          <OrderHistoryList />
        </Suspense>
      </div>
    </div>
  );
}
