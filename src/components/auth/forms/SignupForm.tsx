// src/components/auth/forms/SignupForm.tsx
//
// Signup screen. Now wired to a real POST /api/auth/signup endpoint —
// no longer the frontend-only TODO stub from earlier phases.

"use client";

import { useState } from "react";
import AuthInput from "../components/AuthInput";
import PasswordField from "../components/PasswordField";
import SocialLogin from "../components/SocialLogin";
import styles from "./SignupForm.module.css";

interface SignupFormValues {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

type SignupFormErrors = Partial<Record<keyof SignupFormValues, string>>;

interface SignupFormProps {
  onSwitchToLogin: () => void;
}

export default function SignupForm({ onSwitchToLogin }: SignupFormProps) {
  const [values, setValues] = useState<SignupFormValues>({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [errors, setErrors] = useState<SignupFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdMessage, setCreatedMessage] = useState<string | null>(null);

  const updateField = (field: keyof SignupFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const validate = (): SignupFormErrors => {
    const nextErrors: SignupFormErrors = {};

    if (!values.fullName.trim()) {
      nextErrors.fullName = "Please enter your full name.";
    }
    if (!values.email.trim()) {
      nextErrors.email = "Please enter your email.";
    }
    if (!values.password) {
      nextErrors.password = "Please create a password.";
    } else if (values.password.length < 8) {
      nextErrors.password = "Password must be at least 8 characters.";
    }
    if (!values.confirmPassword) {
      nextErrors.confirmPassword = "Please confirm your password.";
    } else if (values.confirmPassword !== values.password) {
      nextErrors.confirmPassword = "Passwords don't match.";
    }

    return nextErrors;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: values.fullName.trim(),
          email: values.email.trim().toLowerCase(),
          password: values.password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setIsSubmitting(false);
        setFormError(data.error ?? "Signup failed.");
        return;
      }

      setCreatedMessage(data.message ?? "Account created successfully!");
      setValues({
        fullName: "",
        email: "",
            password: "",
        confirmPassword: "",
      });
    } catch (error) {
      console.error(error);
      setFormError("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (createdMessage) {
    return (
      <div className={styles.form} role="status">
        <p className={styles.successText}>{createdMessage}</p>
        <button type="button" className={styles.submitButton} onClick={onSwitchToLogin}>
          Go to Sign In
        </button>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <AuthInput
        id="signup-fullName"
        label="Full Name"
        type="text"
        autoComplete="name"
        required
        value={values.fullName}
        onChange={(value) => updateField("fullName", value)}
        error={errors.fullName}
      />

      <AuthInput
        id="signup-email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        value={values.email}
        onChange={(value) => updateField("email", value)}
        error={errors.email}
      />

      <PasswordField
        id="signup-password"
        label="Password"
        autoComplete="new-password"
        required
        value={values.password}
        onChange={(value) => updateField("password", value)}
        error={errors.password}
      />

      <PasswordField
        id="signup-confirmPassword"
        label="Confirm Password"
        autoComplete="new-password"
        required
        value={values.confirmPassword}
        onChange={(value) => updateField("confirmPassword", value)}
        error={errors.confirmPassword}
      />

      {formError && (
        <p className={styles.error} role="alert">
          {formError}
        </p>
      )}

      <button type="submit" className={styles.submitButton} disabled={isSubmitting}>
        {isSubmitting ? "Creating Account..." : "Create Account"}
      </button>

      <SocialLogin />

      <p className={styles.bottomText}>
        Already have an account?{" "}
        <button
          type="button"
          className={styles.linkButton}
          onClick={onSwitchToLogin}
        >
          Sign In
        </button>
      </p>
    </form>
  );
}