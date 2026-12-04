// src/components/profile/page/PaymentMethodsPage.tsx
//
// Same auth-guard pattern as ProfilePage.tsx, OrderHistoryPage.tsx, and
// SavedAddressesPage.tsx.

"use client";

import Link from "next/link";
import { PaymentMethodsList } from "../components/PaymentMethodsList";
import { useRequireAuth } from "@/components/auth/hooks/useRequireAuth";
import { AccountPageSkeleton } from "@/components/shared/AccountPageSkeleton";
import styles from "./PaymentMethodsPage.module.css";

export function PaymentMethodsPage() {
  const authStatus = useRequireAuth("/");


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
          <h1 className={styles.heading}>Payment Methods</h1>
          <p className={styles.subheading}>
            What PizzHub currently accepts at checkout.
          </p>
        </div>

        <PaymentMethodsList />
      </div>
    </div>
  );
}