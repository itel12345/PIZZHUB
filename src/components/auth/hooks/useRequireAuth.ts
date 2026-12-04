// Guard for signed-in-only pages. Implements the strict three-state
// pattern: nothing redirects while the stored session is still being read
// ("loading"), and the caller renders a skeleton instead of a blank page
// or a redirect flash.

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./useAuth";
import type { AuthStatus } from "../context/AuthContext";

export function useRequireAuth(redirectTo: string): AuthStatus {
  const { status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") router.replace(redirectTo);
  }, [status, redirectTo, router]);

  return status;
}
