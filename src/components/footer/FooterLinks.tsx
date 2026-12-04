import Link from "next/link";
import styles from "./Footer.module.css";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Menu", href: "/menu" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export function FooterLinks() {
  return (
    <nav aria-label="Footer navigation" className={styles.column}>
      <h3 className={styles.columnHeading}>Quick Links</h3>
      <ul className={styles.linkList}>
        {NAV_LINKS.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className={styles.link}>
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
