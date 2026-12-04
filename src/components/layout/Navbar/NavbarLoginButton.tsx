import Link from "next/link";
import styles from "./Navbar.module.css";

interface NavbarLoginButtonProps {
  href: string;
}

/** Outline pill that navigates to the dedicated /login page. */
export default function NavbarLoginButton({ href }: NavbarLoginButtonProps) {
  return (
    <Link href={href} className={`${styles.navButton} ${styles.loginButton}`}>
      Log In
    </Link>
  );
}
