"use client";

import Link from "next/link";
import { usePublicSettings } from "@/hooks/usePublicSettings";
import { splitBrandName } from "@/lib/brand";
import styles from "./Navbar.module.css";

/** Two-tone wordmark built from the admin-editable store name. */
export default function NavbarLogo() {
  const { storeName } = usePublicSettings();
  const [plain, accent] = splitBrandName(storeName);

  return (
    <Link href="/" className={styles.logo}>
      {plain}
      {accent && <span className={styles.logoAccent}>{accent}</span>}
    </Link>
  );
}
