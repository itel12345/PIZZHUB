import styles from "./NavActions.module.css";

interface CartButtonProps {
  count: number;
  isOpen: boolean;
  onToggle: () => void;
}

/** Opens/hides the small cart box (see components/cart/panel/CartPanel). */
export default function CartButton({ count, isOpen, onToggle }: CartButtonProps) {
  return (
    <button
      type="button"
      className={styles.iconButton}
      onClick={onToggle}
      aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
    >
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={styles.icon}>
        <path
          d="M3 4h2l2.4 12.2a2 2 0 002 1.8h8.2a2 2 0 002-1.6L21 8H6"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="9.5" cy="20.5" r="1.4" fill="currentColor" />
        <circle cx="17.5" cy="20.5" r="1.4" fill="currentColor" />
      </svg>
      {count > 0 && <span className={styles.badge}>{count}</span>}
    </button>
  );
}
