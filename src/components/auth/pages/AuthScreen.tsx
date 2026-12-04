"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import AuthHeader from "../components/AuthHeader";
import LoginForm from "../forms/LoginForm";
import SignupForm from "../forms/SignupForm";
import ForgotPasswordForm from "../forms/ForgotPasswordForm";
import { useAuth } from "../hooks/useAuth";
import type { AuthView } from "../types/auth";
import { BRAND_NAME } from "@/lib/brand";
import { isSafeRedirectTarget } from "@/lib/safe-redirect";
import styles from "./AuthScreen.module.css";

const VIEW_COPY: Record<AuthView, { title: string; subtitle: string }> = {
  login: { title: "Welcome Back", subtitle: `Sign in to continue to ${BRAND_NAME}.` },
  signup: { title: "Create Account", subtitle: `Join ${BRAND_NAME} and start ordering in minutes.` },
  "forgot-password": { title: "Reset Password", subtitle: "Enter your email and we'll send you a reset link." },
};

interface AuthScreenProps {
  initialView: AuthView;
  redirectTo: string | null;
}

/**
 * Dedicated full-screen sign-in page: form card on the left (full width on
 * phones), photo on the right (hidden on phones). All auth logic lives in
 * the existing forms; this component only lays them out and routes.
 */
export default function AuthScreen({ initialView, redirectTo }: AuthScreenProps) {
  const router = useRouter();
  const { isAuthenticated, isHydrated } = useAuth();
  const [view, setView] = useState<AuthView>(initialView);

  const safeRedirect = isSafeRedirectTarget(redirectTo) ? redirectTo : null;
  const afterLogin = safeRedirect ?? "/";
  // Cancelling must never bounce an unauthenticated visitor into a page that
  // sends them straight back here (the admin area), so that goes Home.
  const cancelTarget = safeRedirect && !safeRedirect.startsWith("/admin") ? safeRedirect : "/";

  // The admin area needs an admin account AND a recent sign-in (the server
  // rejects admin sessions older than 8 hours). A visitor who is "signed in"
  // in this browser but was sent here from /admin therefore has to sign in
  // again. Redirecting them straight back would loop forever, so for admin
  // targets we stay on this page and say why.
  const wantsAdmin = safeRedirect?.startsWith("/admin") ?? false;

  // Someone who is already signed in has no business on this page, unless
  // they were sent here to re-authenticate for the admin area.
  useEffect(() => {
    if (isHydrated && isAuthenticated && !wantsAdmin) router.replace(afterLogin);
  }, [isHydrated, isAuthenticated, wantsAdmin, router, afterLogin]);

  const { title, subtitle } = VIEW_COPY[view];

  return (
    <main className={styles.screen}>
      <section className={styles.formSide}>
        <Link href="/" className={styles.logo}>
          Pizz<span className={styles.logoAccent}>Hub</span>
        </Link>

        <div className={styles.cardWrap}>
          <div className={styles.card} role="region" aria-labelledby="auth-modal-title">
            <AuthHeader
              title={title}
              subtitle={subtitle}
              onClose={() => router.push(cancelTarget)}
              onBack={view === "forgot-password" ? () => setView("login") : undefined}
            />

            {wantsAdmin && isHydrated && isAuthenticated && view === "login" && (
              <p className={styles.notice} role="status">
                The admin area needs an administrator account that has signed in recently. Please sign in again to continue.
              </p>
            )}

            {view === "login" && (
              <LoginForm
                onSwitchToSignup={() => setView("signup")}
                onSwitchToForgotPassword={() => setView("forgot-password")}
                onSuccess={() => {
                  if (!safeRedirect) {
                    router.replace("/");
                    router.refresh();
                  }
                }}
                redirectTo={safeRedirect}
              />
            )}
            {view === "signup" && <SignupForm onSwitchToLogin={() => setView("login")} />}
            {view === "forgot-password" && (
              <ForgotPasswordForm onSwitchToLogin={() => setView("login")} />
            )}
          </div>
        </div>
      </section>

      <aside className={styles.photoSide} aria-hidden="true">
        <Image
          src="/img/login-hero.jpg"
          alt=""
          fill
          sizes="50vw"
          className={styles.photo}
        />
        <div className={styles.photoShade} />
        <p className={styles.tagline}>Handcrafted wood-fired flavors, delivered fresh.</p>
      </aside>
    </main>
  );
}
