import Image from "next/image";
import Link from "next/link";
import styles from "./AboutPage.module.css";

// Copy below is the site owner's own existing About text and value cards.
// The invented team members, statistics ("50+ recipes", "1000+ customers")
// and the production "journey" were removed because nothing backs them up.
const VALUES = [
  {
    title: "Fresh Ingredients",
    description: "Sourced daily from trusted local suppliers, never frozen, never compromised.",
  },
  {
    title: "Fast Delivery",
    description: "From oven to doorstep in record time, without ever rushing the craft.",
  },
  {
    title: "Made with Passion",
    description: "Behind every pie is a team that genuinely loves what they make.",
  },
];

export function AboutPage() {
  return (
    <div className={styles.page}>
      <section className={styles.hero} aria-labelledby="about-heading">
        <div className={styles.text}>
          <h1 id="about-heading" className={styles.heading}>
            Our Story, Crafted with Passion.
          </h1>
          <p className={styles.paragraph}>
            PizzHub didn&apos;t start as a delivery app. It started as a single oven, a handful of
            recipes, and a stubborn refusal to cut corners. What began as pizza for the
            neighborhood slowly became something people planned their evenings around.
          </p>
          <p className={styles.paragraph}>
            Today, that same philosophy drives everything we do, from the suppliers we choose to
            the drivers who bring your order to the door. We didn&apos;t scale by changing the
            recipe. We scaled by protecting it.
          </p>
          <div className={`${styles.actions} hp-btn-pair`}>
            <Link href="/menu" className="hp-btn hp-btn-primary">Explore Menu</Link>
            <Link href="/contact" className="hp-btn hp-btn-secondary">Contact Us</Link>
          </div>
        </div>

        <div className={styles.plate}>
          <Image
            src="/img/img6.jpg"
            alt="Freshly baked pizzas topped with mushrooms and olives"
            fill
            sizes="(min-width: 900px) 440px, 78vw"
            className={styles.plateImage}
          />
        </div>
      </section>

      <section className={styles.values} aria-label="What we stand for">
        {VALUES.map((value) => (
          <article key={value.title} className={styles.valueCard}>
            <h2 className={styles.valueTitle}>{value.title}</h2>
            <p className={styles.valueText}>{value.description}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
