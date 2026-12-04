"use client";

import Link from "next/link";
import MobileMenuButton from "@/components/layout/Navbar/MobileMenuButton";
import styles from "./AdminHeader.module.css";

interface AdminHeaderProps {
  isMenuOpen: boolean;
  onMenuClick: () => void;
}

export default function AdminHeader({ isMenuOpen, onMenuClick }: AdminHeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.menuButtonWrapper}>
        <MobileMenuButton isOpen={isMenuOpen} onToggle={onMenuClick} />
      </div>
      <span className={styles.userName}>Admin</span>
      <Link href="/" className={styles.storeLink}>View store</Link>
    </header>
  );
}
