// Placeholder cards shown while the menu loads: same grid, same card
// proportions as PizzaCard, so nothing jumps when the real cards arrive.

import styles from "./PizzaGrid.module.css";

export default function PizzaGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className={styles.grid} role="status" aria-live="polite" aria-busy="true">
      <span className={styles.srOnly}>Loading the menu…</span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={styles.skeletonCard} aria-hidden="true">
          <div className={styles.skeletonImage} />
          <div className={styles.skeletonLine} />
          <div className={`${styles.skeletonLine} ${styles.skeletonShort}`} />
        </div>
      ))}
    </div>
  );
}
