import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { DB_SKIP, testEmail, uniq, req, freshIp } from "./helpers";

// ── pure rule: no database needed ─────────────────────────────────
describe("assertPurchasableRows (pure)", () => {
  let C: typeof import("../src/lib/catalog");
  before(async () => {
    C = await import("../src/lib/catalog");
  });
  const row = (id: number, over: Partial<{ isArchived: boolean; isAvailable: boolean }> = {}) => ({
    id,
    name: `Pizza ${id}`,
    isArchived: false,
    isAvailable: true,
    ...over,
  });

  it("accepts live, available pizzas", () => {
    assert.doesNotThrow(() => C.assertPurchasableRows([1, 2], [row(1), row(2)]));
  });
  it("rejects an archived pizza", () => {
    assert.throws(
      () => C.assertPurchasableRows([1], [row(1, { isArchived: true })]),
      (e: unknown) => e instanceof C.ProductUnavailableError && e.kind === "archived"
    );
  });
  it("rejects a sold-out pizza and names it", () => {
    assert.throws(
      () => C.assertPurchasableRows([1], [row(1, { isAvailable: false })]),
      (e: unknown) =>
        e instanceof C.ProductUnavailableError && e.kind === "sold-out" && /Pizza 1/.test(e.message)
    );
  });
  it("rejects a pizza that no longer exists", () => {
    assert.throws(
      () => C.assertPurchasableRows([9], []),
      (e: unknown) => e instanceof C.ProductUnavailableError && e.kind === "missing"
    );
  });
});

// ── real handlers, real database ──────────────────────────────────
describe("product archive/availability + account deletion (real database)", { skip: DB_SKIP }, () => {
  let prisma: typeof import("../src/lib/prisma").prisma;
  let S: typeof import("../src/lib/session");
  let C: typeof import("../src/lib/catalog");
  let cartRoute: typeof import("../src/app/api/cart/route");
  let pizzasRoute: typeof import("../src/app/api/pizzas/route");
  let accountRoute: typeof import("../src/app/api/account/route");
  let orders: typeof import("../src/lib/orders");
  let HASH: string;
  const PASSWORD = "correct horse battery";
  const tag = uniq("cat");

  const pizzaData = (name: string, over: Record<string, unknown> = {}) => ({
    name: `${tag} ${name}`,
    description: "test",
    price: 50,
    image: "/img/x.png",
    category: "Classic",
    rating: 4,
    addedAt: Math.floor(Date.now() / 1000),
    ingredients: ["a"],
    ...over,
  });
  async function mkUser(over: Record<string, unknown> = {}) {
    return prisma.user.create({
      data: { name: "Cat Tester", email: testEmail("cat"), password: HASH, cart: { create: {} }, ...over },
    });
  }
  async function cookieFor(userId: string) {
    return (await S.createSession(userId)).token;
  }
  const checkout = {
    fullName: "Ama Mensah",
    email: "ama@test.invalid",
    phone: "0240000000",
    street: "12 Oxford Street",
    city: "Accra",
    region: "Greater Accra",
    postalCode: "GA-1",
    deliveryInstructions: "Gate 3",
    deliveryMethod: "standard" as const,
    paymentMethod: "cod" as const,
  };

  before(async () => {
    ({ prisma } = await import("../src/lib/prisma"));
    S = await import("../src/lib/session");
    C = await import("../src/lib/catalog");
    cartRoute = await import("../src/app/api/cart/route");
    pizzasRoute = await import("../src/app/api/pizzas/route");
    accountRoute = await import("../src/app/api/account/route");
    orders = await import("../src/lib/orders");
    const { hashPassword } = await import("../src/lib/password");
    HASH = await hashPassword(PASSWORD);
  });

  after(async () => {
    const users = await prisma.user.findMany({
      where: { OR: [{ email: { endsWith: "@test.invalid" } }, { email: { endsWith: "@deleted.invalid" } }] },
      select: { id: true },
    });
    const ids = users.map((u) => u.id);
    await prisma.order.deleteMany({ where: { userId: { in: ids } } });
    await prisma.cart.deleteMany({ where: { userId: { in: ids } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
    await prisma.pizza.deleteMany({ where: { name: { startsWith: tag } } });
    await prisma.$disconnect();
  });

  describe("public menu", () => {
    it("hides archived pizzas, keeps sold-out ones (flagged), and is cacheable", async () => {
      const live = await prisma.pizza.create({ data: pizzaData("live") });
      const sold = await prisma.pizza.create({ data: pizzaData("sold", { isAvailable: false }) });
      const gone = await prisma.pizza.create({ data: pizzaData("gone", { isArchived: true }) });

      const res = await pizzasRoute.GET();
      assert.equal(res.status, 200);
      assert.match(res.headers.get("cache-control") ?? "", /stale-while-revalidate/);
      assert.equal(res.headers.get("set-cookie"), null, "public response must never set cookies");
      const list = (await res.json()) as Array<{ id: string; isAvailable: boolean }>;
      const { formatPizzaId } = await import("../src/lib/pizza");
      const byId = new Map(list.map((p) => [p.id, p]));
      assert.ok(byId.has(formatPizzaId(live.id)));
      assert.equal(byId.get(formatPizzaId(sold.id))?.isAvailable, false);
      assert.equal(byId.has(formatPizzaId(gone.id)), false);
    });
  });

  describe("cart enforcement", () => {
    it("refuses to add archived and sold-out pizzas (409) but adds a normal one", async () => {
      const user = await mkUser();
      const cookie = await cookieFor(user.id);
      const ok = await prisma.pizza.create({ data: pizzaData("ok") });
      const sold = await prisma.pizza.create({ data: pizzaData("sold2", { isAvailable: false }) });
      const gone = await prisma.pizza.create({ data: pizzaData("gone2", { isArchived: true }) });

      const add = (pizzaId: number) =>
        cartRoute.POST(req("/api/cart", { json: { pizzaId, quantity: 1 }, cookie, ip: freshIp() }));

      assert.equal((await add(ok.id)).status, 200);
      const rs = await add(sold.id);
      assert.equal(rs.status, 409);
      assert.equal((await rs.json()).code, "SOLD_OUT");
      assert.equal((await add(gone.id)).status, 409);
      assert.equal(await prisma.cartItem.count({ where: { cart: { userId: user.id } } }), 1);
    });
  });

  describe("archiving", () => {
    it("flags the pizza, empties it from EVERY cart, and keeps order history intact", async () => {
      const pizza = await prisma.pizza.create({ data: pizzaData("arch") });
      const other = await prisma.pizza.create({ data: pizzaData("stays") });
      const a = await mkUser();
      const b = await mkUser();
      for (const u of [a, b]) {
        const cart = await prisma.cart.findUniqueOrThrow({ where: { userId: u.id } });
        await prisma.cartItem.create({ data: { cartId: cart.id, pizzaId: pizza.id, quantity: 2 } });
        await prisma.cartItem.create({ data: { cartId: cart.id, pizzaId: other.id, quantity: 1 } });
      }
      const order = await prisma.order.create({
        data: {
          userId: a.id, status: "CANCELLED", paymentMethod: "COD", fullName: "A", email: "a@test.invalid", phone: "1",
          street: "s", city: "c", region: "r", postalCode: "", deliveryMethod: "standard",
          subtotal: 100, deliveryFee: 15, total: 115,
          items: { create: [{ pizzaId: pizza.id, name: pizza.name, price: 50, quantity: 2 }] },
        },
      });

      const result = await C.archivePizza(pizza.id);
      assert.equal(result?.removedFromCarts, 2);

      const row = await prisma.pizza.findUniqueOrThrow({ where: { id: pizza.id } });
      assert.equal(row.isArchived, true);
      assert.equal(await prisma.cartItem.count({ where: { pizzaId: pizza.id } }), 0);
      assert.equal(await prisma.cartItem.count({ where: { pizzaId: other.id } }), 2, "unrelated cart lines untouched");

      const kept = await prisma.order.findUniqueOrThrow({ where: { id: order.id }, include: { items: true } });
      assert.equal(kept.total, 115);
      assert.equal(kept.items.length, 1);
      assert.equal(kept.items[0].pizzaId, pizza.id);

      assert.equal(await C.archivePizza(987654321), null, "unknown id -> null, not a throw");
    });
  });

  describe("checkout enforcement", () => {
    it("refuses a cart containing a sold-out pizza and creates no order", async () => {
      const user = await mkUser();
      const pizza = await prisma.pizza.create({ data: pizzaData("co") });
      const cart = await prisma.cart.findUniqueOrThrow({ where: { userId: user.id } });
      await prisma.cartItem.create({ data: { cartId: cart.id, pizzaId: pizza.id, quantity: 1 } });

      await prisma.pizza.update({ where: { id: pizza.id }, data: { isAvailable: false } });
      await assert.rejects(
        () => orders.createCodOrder(user.id, checkout),
        (e: unknown) => e instanceof C.ProductUnavailableError && e.kind === "sold-out"
      );
      assert.equal(await prisma.order.count({ where: { userId: user.id } }), 0);

      await prisma.pizza.update({ where: { id: pizza.id }, data: { isAvailable: true } });
      const order = await orders.createCodOrder(user.id, checkout);
      assert.ok(order.id);
      assert.equal(await prisma.order.count({ where: { userId: user.id } }), 1);
    });
  });

  describe("admin archive -> Archived list -> Restore", () => {
    it("archive hides it, restore brings it back unchanged; non-admins are refused", async () => {
      const adminRoute = await import("../src/app/api/admin/products/[id]/route");
      const restoreRoute = await import("../src/app/api/admin/products/[id]/restore/route");
      const { SESSION_COOKIE } = await import("../src/lib/authConstants");
      const { formatPizzaId } = await import("../src/lib/pizza");
      const g = globalThis as unknown as { __TEST_COOKIES?: Record<string, string> };

      const admin = await mkUser({ role: "ADMIN" });
      const customer = await mkUser();
      const pizza = await prisma.pizza.create({ data: pizzaData("restore-me", { isAvailable: false }) });
      const ctx = { params: Promise.resolve({ id: formatPizzaId(pizza.id) }) };
      const call = (route: { DELETE?: unknown; POST?: unknown }, method: "DELETE" | "POST") =>
        (route[method] as (r: Request, c: typeof ctx) => Promise<Response>)(
          req("/api/admin/products/x", { method, ip: freshIp() }),
          ctx
        );

      try {
        // a customer cannot archive or restore
        g.__TEST_COOKIES = { [SESSION_COOKIE]: await cookieFor(customer.id) };
        assert.ok([401, 403].includes((await call(adminRoute, "DELETE")).status));
        assert.ok([401, 403].includes((await call(restoreRoute, "POST")).status));
        assert.equal((await prisma.pizza.findUniqueOrThrow({ where: { id: pizza.id } })).isArchived, false);

        // admin archives it
        g.__TEST_COOKIES = { [SESSION_COOKIE]: await cookieFor(admin.id) };
        assert.equal((await call(adminRoute, "DELETE")).status, 200);
        assert.equal((await prisma.pizza.findUniqueOrThrow({ where: { id: pizza.id } })).isArchived, true);

        // restoring something that is not archived is a 404, not a silent success
        assert.equal((await call(restoreRoute, "POST")).status, 200);
        assert.equal((await call(restoreRoute, "POST")).status, 404);

        const back = await prisma.pizza.findUniqueOrThrow({ where: { id: pizza.id } });
        assert.equal(back.isArchived, false);
        assert.equal(back.isAvailable, false, "Sold Out setting is preserved");
      } finally {
        g.__TEST_COOKIES = undefined;
      }
    });
  });

  describe("DELETE /api/account", () => {
    const del = (cookie: string, json: unknown) =>
      accountRoute.DELETE(req("/api/account", { method: "DELETE", json, cookie, ip: freshIp() }));

    async function orderFor(userId: string, status: "PENDING" | "CONFIRMED" | "CANCELLED") {
      const pizza = await prisma.pizza.create({ data: pizzaData(`del-${status}`) });
      return prisma.order.create({
        data: {
          userId, status, paymentMethod: "COD", paystackRef: uniq("ref"), paidAt: new Date(),
          fullName: "Real Name", email: "real@test.invalid", phone: "0241112222",
          street: "1 Secret Road", city: "Accra", region: "Greater Accra", postalCode: "GA-9",
          deliveryInstructions: "Ring twice", deliveryMethod: "standard",
          subtotal: 100, deliveryFee: 15, tax: 5, total: 120,
          items: { create: [{ pizzaId: pizza.id, name: pizza.name, price: 100, quantity: 1 }] },
        },
      });
    }

    it("requires the typed confirmation and the password (server-side)", async () => {
      const user = await mkUser();
      const cookie = await cookieFor(user.id);
      assert.equal((await del(cookie, { currentPassword: PASSWORD })).status, 400);
      assert.equal((await del(cookie, { currentPassword: PASSWORD, confirmation: "delete" })).status, 400);
      assert.equal((await del(cookie, { currentPassword: "wrong", confirmation: "DELETE" })).status, 400);
      assert.equal((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).name, "Cat Tester");
    });

    it("requires a session", async () => {
      const res = await accountRoute.DELETE(
        req("/api/account", { method: "DELETE", json: { currentPassword: PASSWORD, confirmation: "DELETE" }, ip: freshIp() })
      );
      assert.equal(res.status, 401);
    });

    for (const status of ["PENDING", "CONFIRMED"] as const) {
      it(`is blocked (409) while a ${status} order exists, and changes NOTHING`, async () => {
        const user = await mkUser();
        const cookie = await cookieFor(user.id);
        const order = await orderFor(user.id, status);
        const res = await del(cookie, { currentPassword: PASSWORD, confirmation: "DELETE" });
        assert.equal(res.status, 409);
        assert.equal((await res.json()).code, "ACTIVE_ORDERS");

        const u = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
        assert.equal(u.name, "Cat Tester");
        assert.equal(await prisma.session.count({ where: { userId: user.id } }), 1, "session untouched");
        const o = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
        assert.equal(o.fullName, "Real Name");
      });
    }

    it("anonymizes, revokes everything, and keeps the financial record when only CANCELLED orders exist", async () => {
      const user = await mkUser();
      const cookie = await cookieFor(user.id);
      await createExtras(user.id);
      const order = await orderFor(user.id, "CANCELLED");

      const res = await del(cookie, { currentPassword: PASSWORD, confirmation: "DELETE" });
      assert.equal(res.status, 200);
      assert.ok(res.headers.getSetCookie().some((c) => /pizzhub_session=;|Max-Age=0|expires=/i.test(c)), "cookie expired");

      const u = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
      assert.equal(u.name, "Deleted user");
      assert.equal(u.email, `deleted-${user.id}@deleted.invalid`);
      assert.equal(u.image, null);
      assert.notEqual(u.password, HASH);
      assert.equal(u.authVersion, user.authVersion + 1);

      assert.equal(await prisma.session.count({ where: { userId: user.id } }), 0);
      assert.equal(await prisma.authToken.count({ where: { userId: user.id } }), 0);
      assert.equal(await prisma.address.count({ where: { userId: user.id } }), 0);
      assert.equal(await prisma.cart.count({ where: { userId: user.id } }), 0);
      assert.equal(await S.validateSessionToken(cookie), null, "old cookie no longer works");

      const o = await prisma.order.findUniqueOrThrow({ where: { id: order.id }, include: { items: true } });
      assert.equal(o.fullName, "Deleted customer");
      assert.equal(o.phone, "");
      assert.equal(o.street, "");
      assert.equal(o.deliveryInstructions, null);
      assert.ok(!o.email.includes("real@"));
      // financial integrity preserved
      assert.equal(o.total, 120);
      assert.equal(o.tax, 5);
      assert.equal(o.status, "CANCELLED");
      assert.ok(o.paystackRef);
      assert.ok(o.paidAt);
      assert.equal(o.items.length, 1);
    });

    it("two deleted accounts never collide on the unique email column", async () => {
      const a = await mkUser();
      const b = await mkUser();
      for (const u of [a, b]) {
        const res = await del(await cookieFor(u.id), { currentPassword: PASSWORD, confirmation: "DELETE" });
        assert.equal(res.status, 200);
      }
      const rows = await prisma.user.findMany({ where: { id: { in: [a.id, b.id] } }, select: { email: true } });
      assert.equal(new Set(rows.map((r) => r.email)).size, 2);
    });

    it("refuses admin accounts (403)", async () => {
      const admin = await mkUser({ role: "ADMIN" });
      const res = await del(await cookieFor(admin.id), { currentPassword: PASSWORD, confirmation: "DELETE" });
      assert.equal(res.status, 403);
    });

    async function createExtras(userId: string) {
      await prisma.address.create({
        data: {
          userId, label: "Home", fullName: "Real Name", phone: "0241112222", street: "1 Secret Road",
          city: "Accra", region: "Greater Accra", postalCode: "GA-9", isDefault: true,
        },
      });
      await prisma.authToken.create({
        data: { userId, type: "PASSWORD_RESET", tokenHash: uniq("th"), expiresAt: new Date(Date.now() + 3600_000) },
      });
    }
  });
});
