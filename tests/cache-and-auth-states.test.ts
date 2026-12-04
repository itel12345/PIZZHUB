import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createElement as h, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

// ── shared cache semantics ─────────────────────────────────────────
describe("resource cache (stale-while-revalidate)", () => {
  it("serves cached data on revisit while revalidating: no loading state", async () => {
    const { createResourceCache } = await import("../src/lib/client-cache");
    const cache = createResourceCache();
    await cache.revalidate("public:menu", async () => ["A"]);

    // "Revisit": data is available synchronously, before any new fetch resolves.
    let release!: (v: string[]) => void;
    const slow = new Promise<string[]>((resolve) => (release = resolve));
    const pending = cache.revalidate("public:menu", () => slow);

    const during = cache.get<string[]>("public:menu")!;
    assert.deepEqual(during.data, ["A"], "cached data still shown");
    assert.equal(during.isValidating, true, "refresh is silent (isValidating)");
    // The skeleton condition used by every hook is `data === undefined`:
    assert.notEqual(during.data, undefined);

    release(["A", "B"]);
    await pending;
    assert.deepEqual(cache.get<string[]>("public:menu")!.data, ["A", "B"]);
  });

  it("shows a skeleton state only when nothing is cached", async () => {
    const { createResourceCache } = await import("../src/lib/client-cache");
    const cache = createResourceCache();
    assert.equal(cache.get("public:menu"), undefined); // -> isLoading true
    const p = cache.revalidate("public:menu", async () => [1]);
    assert.equal(cache.get("public:menu")!.data, undefined); // still no data -> skeleton
    await p;
    assert.deepEqual(cache.get("public:menu")!.data, [1]);
  });

  it("a failed background refresh keeps the data and records the error", async () => {
    const { createResourceCache } = await import("../src/lib/client-cache");
    const cache = createResourceCache();
    await cache.revalidate("k", async () => "good");
    await cache.revalidate("k", async () => {
      throw new Error("boom");
    });
    const entry = cache.get<string>("k")!;
    assert.equal(entry.data, "good");
    assert.equal(entry.error?.message, "boom");
  });

  it("a first-load failure is an error with no data (never fake data)", async () => {
    const { createResourceCache } = await import("../src/lib/client-cache");
    const cache = createResourceCache();
    await cache.revalidate("k", async () => {
      throw new Error("down");
    });
    const entry = cache.get("k")!;
    assert.equal(entry.data, undefined);
    assert.equal(entry.error?.message, "down");
  });

  it("concurrent callers share one request", async () => {
    const { createResourceCache } = await import("../src/lib/client-cache");
    const cache = createResourceCache();
    let calls = 0;
    const fetcher = async () => ++calls;
    await Promise.all([cache.revalidate("k", fetcher), cache.revalidate("k", fetcher), cache.revalidate("k", fetcher)]);
    assert.equal(calls, 1);
  });

  it("private entries are scoped per user and wiped by clearPrivate; public ones survive", async () => {
    const { createResourceCache, privateKey, publicKey } = await import("../src/lib/client-cache");
    const cache = createResourceCache();
    cache.setData(privateKey("alice", "orders"), ["alice-order"]);
    cache.setData(publicKey("menu"), ["pizza"]);

    assert.equal(cache.get(privateKey("bob", "orders")), undefined, "bob never sees alice's entry");
    cache.clearPrivate();
    assert.equal(cache.get(privateKey("alice", "orders")), undefined);
    assert.deepEqual(cache.get(publicKey("menu"))!.data, ["pizza"]);
  });
});

// ── three-state auth ───────────────────────────────────────────────
describe("deriveAuthStatus", () => {
  it("covers loading, authenticated and unauthenticated", async () => {
    const { deriveAuthStatus } = await import("../src/components/auth/context/AuthContext");
    const user = { id: "u1", name: "Ama", email: "a@b.c" } as never;
    assert.equal(deriveAuthStatus(false, null), "loading");
    assert.equal(deriveAuthStatus(false, user), "loading", "never trust a user before hydration");
    assert.equal(deriveAuthStatus(true, user), "authenticated");
    assert.equal(deriveAuthStatus(true, null), "unauthenticated");
  });
});

describe("navbar auth slot renders exactly one of three states", () => {
  const user = { id: "u1", name: "Ama Mensah", email: "ama@test.invalid" } as never;
  async function slot(status: "loading" | "authenticated" | "unauthenticated") {
    const { default: AuthControls } = await import("../src/components/layout/Navbar/AuthControls");
    return renderToStaticMarkup(
      h(AuthControls, { status, user: status === "authenticated" ? user : null, loginHref: "/login", signupHref: "/login?view=signup" })
    );
  }

  it("loading: placeholder only, NEVER sign-in UI", async () => {
    const html = await slot("loading");
    assert.match(html, /data-testid="auth-placeholder"/);
    assert.doesNotMatch(html, /Log In|Sign Up|login/i);
    assert.doesNotMatch(html, /\/profile/);
  });
  it("authenticated: avatar link, no sign-in UI, no placeholder", async () => {
    const html = await slot("authenticated");
    assert.match(html, /href="\/profile"/);
    assert.doesNotMatch(html, /Log In|Sign Up|auth-placeholder/);
  });
  it("unauthenticated: sign-in UI, no placeholder", async () => {
    const html = await slot("unauthenticated");
    assert.match(html, /Log In/);
    assert.match(html, /Sign Up/);
    assert.doesNotMatch(html, /auth-placeholder/);
  });
  it("all three states share one fixed-size wrapper", async () => {
    for (const s of ["loading", "authenticated", "unauthenticated"] as const) {
      assert.match(await slot(s), /class="authGroup"/);
    }
  });
});

describe("first render (== server HTML) never contains sign-in UI", () => {
  it("full Navbar inside the real providers renders the loading state", async () => {
    const { AuthProvider } = await import("../src/components/auth");
    const { FavoritesProvider } = await import("../src/components/favorites");
    const { CartProvider, CartToastProvider } = await import("../src/components/cart");
    const { default: Navbar } = await import("../src/components/layout/Navbar/Navbar");
    const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
    const { PathnameContext } = await import("next/dist/shared/lib/hooks-client-context.shared-runtime");
    const noop = () => {};
    const router = { push: noop, replace: noop, refresh: noop, back: noop, forward: noop, prefetch: noop } as never;
    const wrap = (child: ReactNode) =>
      h(
        AppRouterContext.Provider,
        { value: router },
        h(
          PathnameContext.Provider,
          { value: "/" },
          h(AuthProvider, null, h(FavoritesProvider, null, h(CartProvider, null, h(CartToastProvider, null, child))))
        )
      );
    const html = renderToStaticMarkup(wrap(h(Navbar)));
    assert.match(html, /data-auth-status="loading"/);
    assert.doesNotMatch(html, />Log In<|>Sign Up</);
    // No visible counter badge before the real numbers are known.
    assert.doesNotMatch(html, /class="badge/);
    // The heart has a reserved (empty) slot, so signing in can't shift the header.
    assert.match(html, /class="favoritesSlot"><\/span>/);
  });

  it("protected-page skeleton renders instead of a blank page", async () => {
    const { default: Skeleton } = await import("../src/components/shared/AccountPageSkeleton/AccountPageSkeleton");
    const html = renderToStaticMarkup(h(Skeleton));
    assert.match(html, /data-testid="account-skeleton"/);
    assert.match(html, /aria-busy="true"/);
  });
});

describe("cart and checkout never claim 'empty' before the cart is known", () => {
  async function renderWithProviders(load: () => Promise<{ default?: unknown } & Record<string, unknown>>, pick: string) {
    const { AuthProvider } = await import("../src/components/auth");
    const { FavoritesProvider } = await import("../src/components/favorites");
    const { CartProvider, CartToastProvider } = await import("../src/components/cart");
    const { AppRouterContext } = await import("next/dist/shared/lib/app-router-context.shared-runtime");
    const noop = () => {};
    const router = { push: noop, replace: noop, refresh: noop, back: noop, forward: noop, prefetch: noop } as never;
    const mod = await load();
    const Component = (mod[pick] ?? mod.default) as never;
    return renderToStaticMarkup(
      h(
        AppRouterContext.Provider,
        { value: router },
        h(AuthProvider, null, h(FavoritesProvider, null, h(CartProvider, null, h(CartToastProvider, null, h(Component)))))
      )
    );
  }

  it("/cart first render is a skeleton, not the empty-cart message", async () => {
    const html = await renderWithProviders(() => import("../src/components/cart/page/CartPage"), "CartPage");
    assert.match(html, /aria-busy="true"/);
    assert.doesNotMatch(html, /empty/i);
  });

  it("/checkout first render is a placeholder (no redirect-trigger state, no form)", async () => {
    const html = await renderWithProviders(() => import("../src/components/checkout/page/CheckoutPage"), "CheckoutPage");
    assert.match(html, /aria-busy="true"/);
    assert.doesNotMatch(html, /<form/);
  });

  it("/favorites first render does not say 'No favorites yet'", async () => {
    const html = await renderWithProviders(() => import("../src/components/favorites/page/FavoritesPage"), "default");
    assert.doesNotMatch(html, /No favorites yet/);
  });
});
