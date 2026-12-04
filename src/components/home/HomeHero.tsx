import Image from "next/image";
import Link from "next/link";
import { BRAND_TAGLINE } from "@/lib/brand";
import { HOME_ASSETS } from "@/lib/home-assets";
import styles from "./HomeHero.module.css";

// z-order: "behind" pieces sit under the pizza, "front" pieces overlap it.
const INGREDIENTS = [
  { className: "basil", src: HOME_ASSETS.heroBasil, w: 308, h: 281 },
  { className: "tomatoes", src: HOME_ASSETS.heroTomatoes, w: 332, h: 357 },
  { className: "tomatoSlice", src: HOME_ASSETS.heroTomatoSlice, w: 420, h: 416 },
  { className: "chili", src: HOME_ASSETS.heroChili, w: 520, h: 270 },
  { className: "tomatoHalf", src: HOME_ASSETS.heroTomatoHalf, w: 240, h: 234 },
] as const;

export default function HomeHero() {
  return (
    <section className={styles.hero} aria-labelledby="home-heading">
      <div className={styles.text}>
        <h1 id="home-heading" className={styles.headline}>
          {BRAND_TAGLINE}
        </h1>
        <p className={styles.description}>
          Handcrafted pizzas made with quality ingredients, baked fresh, and
          delivered fast to your door wherever you are in Ghana.
        </p>
        <div className={`${styles.actions} hp-btn-pair`}>
          <Link href="/menu" className="hp-btn hp-btn-primary">
            View Menu
          </Link>
          <Link href="/about" className="hp-btn hp-btn-secondary">
            Our Story
          </Link>
        </div>
      </div>

      <div className={styles.plate}>
        {/* Ingredients around the slice. Decorative (alt=""), static (no
            filter/blur/animation, see black-screen-fix.patch), positioned
            in % of the square plate so the cluster scales as one unit and
            stays centred on phones. Not priority: only the pizza is. */}
        <div className={styles.ingredients} aria-hidden="true">
          {INGREDIENTS.map((item) => (
            <span key={item.className} className={`${styles.ingredient} ${styles[item.className]}`}>
              <Image
                src={item.src}
                alt=""
                width={item.w}
                height={item.h}
                loading="eager"
                fetchPriority="low"
                sizes="(min-width: 900px) 160px, 34vw"
                className={styles.ingredientImage}
              />
            </span>
          ))}
        </div>
        <Image
          src={HOME_ASSETS.heroPizza}
          alt="A freshly baked pepperoni pizza"
          width={500}
          height={500}
          priority
          decoding="sync"
          sizes="(min-width: 900px) 440px, 78vw"
          className={styles.plateImage}
        />
      </div>
    </section>
  );
}
