"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { resourceCache } from "@/lib/client-cache";
import { MENU_KEY, fetchMenu } from "@/components/menu/menuResource";
import styles from "./Navbar.module.css";

import NavbarLogo from "./NavbarLogo";
import AuthControls from "./AuthControls";
import MobileMenuButton from "./MobileMenuButton";

import { useFavorites } from "@/components/favorites";
import { useCart } from "@/components/cart";
import CartPanel from "@/components/cart/panel/CartPanel";
import { useAuth } from "@/components/auth";
import { buildLoginHref, isSafeRedirectTarget } from "@/lib/safe-redirect";

import FavoritesButton from "../NavActions/FavoritesButton";
import CartButton from "../NavActions/CartButton";
import MobileNavLinks from "../NavActions/MobileNavLinks";
import { MobileDrawer } from "../NavActions/MobileDrawer";

const PAGE_LINKS = [
  { label: "Home", href: "/" },
  { label: "Menu", href: "/menu" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const pathname = usePathname();
  const router = useRouter();

  const { status, user } = useAuth();

  // Warm the shared menu cache while the browser is idle, so navigating to
  // Menu/Favorites renders instantly. Skipped if the menu is already cached.
  useEffect(() => {
    if (resourceCache.get(MENU_KEY)?.data) return;
    const run = () => void resourceCache.revalidate(MENU_KEY, fetchMenu);
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback;
    const handle = idle ? idle(run) : window.setTimeout(run, 1200);
    return () => {
      if (!idle) window.clearTimeout(handle);
    };
  }, []);
  const { favoriteCount, isReady: favoritesReady } = useFavorites();
  const { itemCount, isReady: cartReady } = useCart();
  // Counters stay hidden until the real number is known, so they never
  // flash 0 (or a stale number) and then jump.
  const cartCount = cartReady ? itemCount : 0;

  const loginHref = buildLoginHref(pathname, "login");
  const signupHref = buildLoginHref(pathname, "signup");

  // Old links of the form /?admin_auth_required=1&redirect=/admin/... (from
  // before login had its own page) are forwarded to /login once, so
  // bookmarks and emails sent earlier keep working.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("admin_auth_required") !== "1") return;
    const redirectTarget = params.get("redirect");
    const next = isSafeRedirectTarget(redirectTarget) && redirectTarget !== "/"
      ? `/login?redirect=${encodeURIComponent(redirectTarget)}`
      : "/login";
    router.replace(next);
  }, [router]);

  return (
    <header className={styles.navbar}>
      <div className={styles.inner}>
        <NavbarLogo />

        <nav className={styles.desktopLinks} aria-label="Primary">
          {PAGE_LINKS.map((link) => {
            const isActive =
              link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`${styles.navLink} ${isActive ? styles.navLinkActive : ""}`}
                aria-current={isActive ? "page" : undefined}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className={styles.actions}>
          {/* Own fixed-size slot, so signing in/out never shifts the header. */}
          <span className={styles.favoritesSlot}>
            {status === "authenticated" && user && (
              <FavoritesButton count={favoritesReady ? favoriteCount : 0} />
            )}
          </span>
          <CartButton
            count={cartCount}
            isOpen={isCartOpen}
            onToggle={() => setIsCartOpen((open) => !open)}
          />

          <AuthControls status={status} user={user} loginHref={loginHref} signupHref={signupHref} />

          <div className={styles.mobileOnly}>
            <MobileMenuButton
              isOpen={isMenuOpen}
              onToggle={() => setIsMenuOpen((open) => !open)}
            />
          </div>
        </div>
      </div>

      <CartPanel isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />

      <MobileDrawer isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)}>
        <MobileNavLinks
          isOpen={isMenuOpen}
          onNavigate={() => setIsMenuOpen(false)}
          loginHref={loginHref}
          signupHref={signupHref}
        />
      </MobileDrawer>
    </header>
  );
}
