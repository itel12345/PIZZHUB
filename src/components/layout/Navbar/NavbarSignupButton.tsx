import Link from "next/link";
import styles from "./Navbar.module.css";

interface NavbarSignupButtonProps {
  href: string;
}

/** Crimson pill that opens /login on the Create Account view. */
export default function NavbarSignupButton({ href }: NavbarSignupButtonProps) {
  return (
    <Link href={href} className={`${styles.navButton} ${styles.SignupButton}`}>
      Sign Up
    </Link>
  );
}
