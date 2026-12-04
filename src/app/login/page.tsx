import type { Metadata } from "next";
import AuthScreen from "@/components/auth/pages/AuthScreen";
import type { AuthView } from "@/components/auth/types/auth";
import { BRAND_NAME } from "@/lib/brand";

export const metadata: Metadata = {
  title: `Sign in — ${BRAND_NAME}`,
};

interface LoginPageProps {
  searchParams: Promise<{ view?: string; redirect?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { view, redirect } = await searchParams;
  const initialView: AuthView = view === "signup" ? "signup" : "login";
  return <AuthScreen initialView={initialView} redirectTo={redirect ?? null} />;
}
