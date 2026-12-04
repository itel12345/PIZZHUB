// The desktop auth slot of the navbar. It renders exactly one of the three
// auth states, and the slot has a FIXED width (see .authGroup in
// Navbar.module.css) so the header never changes size when the stored
// session is read after hydration.
//
//   loading         -> two inert placeholder pills (same size as the buttons).
//                      Never sign-in UI: a signed-in visitor would see it
//                      flash and then turn into an avatar.
//   authenticated   -> avatar
//   unauthenticated -> Log In / Sign Up

import type { AuthStatus } from "@/components/auth/context";
import type { AuthUser } from "@/components/auth/types/auth";
import AvatarButton from "../NavActions/AvatarButton";
import NavbarLoginButton from "./NavbarLoginButton";
import NavbarSignupButton from "./NavbarSignupButton";
import styles from "./Navbar.module.css";

interface AuthControlsProps {
  status: AuthStatus;
  user: AuthUser | null;
  loginHref: string;
  signupHref: string;
}

export default function AuthControls({ status, user, loginHref, signupHref }: AuthControlsProps) {
  return (
    <div className={styles.authGroup} data-auth-status={status}>
      {status === "loading" ? (
        <span className={styles.authPlaceholder} aria-hidden="true" data-testid="auth-placeholder">
          <span className={styles.authPlaceholderPill} />
          <span className={styles.authPlaceholderPill} />
        </span>
      ) : status === "authenticated" && user ? (
        <AvatarButton user={user} />
      ) : (
        <>
          <NavbarLoginButton href={loginHref} />
          <NavbarSignupButton href={signupHref} />
        </>
      )}
    </div>
  );
}
