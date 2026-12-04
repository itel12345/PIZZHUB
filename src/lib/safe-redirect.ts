// src/lib/safe-redirect.ts
//
// Shared by the login form, the /login page and the navbar. A redirect
// target is only ever a same-site path: "/x" is fine; "//evil.example",
// "/\evil" and absolute URLs are not (open-redirect protection).

export function isSafeRedirectTarget(value: string | null | undefined): value is string {
  if (!value) return false;
  if (!value.startsWith("/")) return false;
  if (value.startsWith("//") || value.startsWith("/\\")) return false;
  return true;
}

/** Builds the /login link for the navbar, remembering where the visitor was. */
export function buildLoginHref(pathname: string | null, view: "login" | "signup" = "login"): string {
  const params = new URLSearchParams();
  if (view === "signup") params.set("view", "signup");
  if (pathname && pathname !== "/" && !pathname.startsWith("/login") && isSafeRedirectTarget(pathname)) {
    params.set("redirect", pathname);
  }
  const query = params.toString();
  return query ? `/login?${query}` : "/login";
}
