// Shown by signed-in-only pages while the session is being read (and for
// the instant before a signed-out visitor is redirected), instead of
// rendering nothing. Same container width as the real pages, so the layout
// does not jump when the content arrives.

import styles from "./AccountPageSkeleton.module.css";

export default function AccountPageSkeleton() {
  return (
    <div className={styles.wrap} role="status" aria-busy="true" data-testid="account-skeleton">
      <span className={styles.srOnly}>Loading…</span>
      <div className={styles.title} aria-hidden="true" />
      <div className={styles.row} aria-hidden="true" />
      <div className={styles.row} aria-hidden="true" />
      <div className={styles.row} aria-hidden="true" />
    </div>
  );
}
