import Link from "next/link";
import AdminNavLinks from "../AdminNavLinks/AdminNavLinks";
import { BRAND_NAME, splitBrandName } from "@/lib/brand";
import styles from "./AdminSidebar.module.css";

export default function AdminSidebar() {
  const [plain, accent] = splitBrandName(BRAND_NAME);
  return (
    <nav className={styles.sidebar} aria-label="Admin navigation">
      <Link href="/" className={styles.logo}>
        {plain}
        <span className={styles.logoAccent}>{accent}</span>
      </Link>
      <AdminNavLinks />
    </nav>
  );
}
