// src/components/profile/page/SavedAddressesPage.tsx
//
// Same auth-guard pattern as ProfilePage.tsx and OrderHistoryPage.tsx.

"use client";

import Link from "next/link";
import { AddressList } from "../components/AddressList";
import { useRequireAuth } from "@/components/auth/hooks/useRequireAuth";
import { AccountPageSkeleton } from "@/components/shared/AccountPageSkeleton";
import styles from "./SavedAddressesPage.module.css";

export function SavedAddressesPage() {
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
          <h1 className={styles.heading}>Saved Addresses</h1>
          <p className={styles.subheading}>Manage the addresses you deliver to.</p>
        </div>

        <AddressList />
      </div>
    </div>
  );
}