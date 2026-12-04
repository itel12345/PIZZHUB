"use client";

import { useEffect, type ReactNode } from "react";
import styles from "./SlideInPanel.module.css";

interface SlideInPanelProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Details panel that slides in from the right. On large screens it is a
 * sticky column beside the list; on phones it covers the screen. Only
 * `transform` and `opacity` are animated (no layout or blur cost).
 */
export function SlideInPanel({ title, onClose, children }: SlideInPanelProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <aside className={styles.panel} aria-label={title}>
      <div className={styles.header}>
        <h2 className={styles.title}>{title}</h2>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close details">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </div>
      <div className={styles.body}>{children}</div>
    </aside>
  );
}
