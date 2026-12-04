import Link from "next/link";
import styles from "./Footer.module.css";

/**
 * Only verified information is shown here. The earlier hardcoded personal
 * phone number, email address and Facebook profile were removed, and the
 * generic Instagram/TikTok links (which pointed at those sites' homepages,
 * not at PizzHub accounts) went with them. The location "Accra, Ghana" is
 * the one fact stated in the design brief; everything else lives on the
 * Contact page.
 */
export function FooterContact() {
  return (
    <div className={styles.column}>
      <h3 className={styles.columnHeading}>Contact Us</h3>
      <ul className={styles.contactList}>
        <li className={styles.contactItem}>
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={styles.contactIcon}>
            <path d="M12 21s-6.5-5.7-6.5-11A6.5 6.5 0 0 1 12 3.5 6.5 6.5 0 0 1 18.5 10c0 5.3-6.5 11-6.5 11Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <circle cx="12" cy="10" r="2.25" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          <span>Accra, Ghana</span>
        </li>
      </ul>
      <Link href="/contact" className={styles.link}>
        Send us a message
      </Link>
    </div>
  );
}
