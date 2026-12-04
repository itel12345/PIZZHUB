// src/components/profile/components/settings/DangerZoneSection.tsx
//
// Delete account. The button opens a confirmation modal that requires the
// person to (1) re-enter their password and (2) type DELETE. The server
// enforces both again (see app/api/account/route.ts), and also refuses when
// there are active orders, in which case the server's message is shown here.
// What happens after success (clear browser data, redirect to "/") belongs
// to the parent via onDeleted, because it needs auth state.

"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import styles from "./SettingsSection.module.css";

interface DangerZoneSectionProps {
  deleteAccount: (
    currentPassword: string,
    confirmation: string
  ) => Promise<{ error?: string }>;
  onDeleted: () => void;
}

const CONFIRM_PHRASE = "DELETE";

export function DangerZoneSection({ deleteAccount, onDeleted }: DangerZoneSectionProps) {
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleId = useId();
  const descId = useId();
  const confirmRef = useRef<HTMLInputElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);

  const canSubmit = currentPassword.length > 0 && confirmText === CONFIRM_PHRASE && !submitting;

  const close = () => {
    if (submitting) return;
    setOpen(false);
    setCurrentPassword("");
    setConfirmText("");
    setError(null);
    openerRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    confirmRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;

    setError(null);
    setSubmitting(true);
    const result = await deleteAccount(currentPassword, confirmText);

    if (result.error) {
      setSubmitting(false);
      setError(result.error);
      return;
    }

    // Leave `submitting` true: the page is about to be replaced.
    onDeleted();
  };

  return (
    <section className={styles.dangerPanel} aria-labelledby="danger-zone-heading">
      <h2 id="danger-zone-heading" className={styles.dangerHeading}>
        Delete Account
      </h2>
      <p className={styles.description}>
        Permanently delete your account. Past orders stay in our records for accounting
        purposes, but your name, email, phone number, addresses and saved details are removed.
        You can&apos;t delete your account while you have an order that is pending or
        confirmed. This can&apos;t be undone.
      </p>

      <button
        ref={openerRef}
        type="button"
        className={styles.dangerButton}
        onClick={() => setOpen(true)}
      >
        Delete my account
      </button>

      {open ? (
        <div
          className={styles.modalBackdrop}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) close();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descId}
            className={styles.modal}
            onKeyDown={(event) => {
              if (event.key === "Escape") close();
            }}
          >
            <h3 id={titleId} className={styles.modalTitle}>
              Delete your account?
            </h3>
            <p id={descId} className={styles.description}>
              This signs you out everywhere and can&apos;t be undone.
            </p>

            <form onSubmit={handleSubmit} className={styles.form}>
              <label className={styles.field}>
                <span>
                  Type <strong>{CONFIRM_PHRASE}</strong> to confirm
                </span>
                <input
                  ref={confirmRef}
                  type="text"
                  className={styles.confirmInput}
                  value={confirmText}
                  onChange={(event) => setConfirmText(event.target.value)}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  required
                />
              </label>

              <label className={styles.field}>
                <span>Current password</span>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
              </label>

              {error ? (
                <p className={styles.errorMessage} role="alert">
                  {error}
                </p>
              ) : null}

              <div className={styles.modalActions}>
                <button type="button" className={styles.cancelButton} onClick={close} disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" className={styles.dangerButton} disabled={!canSubmit}>
                  {submitting ? "Deleting…" : "Delete account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </section>
  );
}
