import { FooterLogo } from "./FooterLogo";
import { FooterLinks } from "./FooterLinks";
import { FooterContact } from "./FooterContact";
import { FooterCTA } from "./FooterCTA";
import { BRAND_NAME } from "@/lib/brand";
import styles from "./Footer.module.css";

interface FooterProps {
  /** Shows the "Craving Something Unforgettable?" banner above the footer. */
  showCta?: boolean;
}

export function Footer({ showCta = false }: FooterProps) {
  return (
    <>
      {showCta && <FooterCTA />}
      <footer className={styles.footer}>
        <div className={styles.columns}>
          <div className={styles.brandColumn}>
            <FooterLogo />
            <p className={styles.description}>
              Fresh artisan pizza crafted with premium ingredients and
              delivered hot every single day.
            </p>
          </div>
          <FooterLinks />
          <FooterContact />
        </div>

        <p className={styles.copyright}>
          &copy; <span suppressHydrationWarning>{new Date().getFullYear()}</span>{" "}
          {BRAND_NAME}. Crafted in Ghana.
        </p>
      </footer>
    </>
  );
}
