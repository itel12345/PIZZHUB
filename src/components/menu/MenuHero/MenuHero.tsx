import styles from "./MenuHero.module.css";

export default function MenuHero() {
  return (
    <header className={styles.hero}>
      <h1 className={styles.heading}>Our Culinary Menu</h1>
      <p className={styles.paragraph}>Explore our delectable offerings</p>
    </header>
  );
}
