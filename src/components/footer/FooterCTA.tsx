import Link from "next/link";
import SafeImage from "@/components/home/SafeImage";
import { HOME_ASSETS } from "@/lib/home-assets";
import styles from "./Footer.module.css";

/**
 * "Craving Something Unforgettable?" banner: the CTA photo fills the card and
 * the heading and actions sit centred over it. If the photo file is missing
 * the plain surface card shows (SafeImage hides the broken image).
 */
export function FooterCTA() {
  return (
    <section className={styles.cta} aria-labelledby="footer-cta-title">
      <SafeImage
        src={HOME_ASSETS.ctaBanner}
        alt=""
        fill
        loading="eager"
        sizes="(min-width: 1200px) 1200px, 100vw"
        className={styles.ctaImage}
      />
      <div className={styles.ctaShade} aria-hidden="true" />
      <div className={styles.ctaText}>
        <h2 id="footer-cta-title" className={styles.ctaTitle}>
          Craving Something Unforgettable?
        </h2>
        <div className={`${styles.ctaActions} hp-btn-pair`}>
          <Link href="/menu" className="hp-btn hp-btn-primary">
            Order Now
          </Link>
          <Link href="/contact" className="hp-btn hp-btn-secondary">
            Contact Us
          </Link>
        </div>
      </div>
    </section>
  );
}
