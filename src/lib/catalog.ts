// src/lib/catalog.ts
//
// Server-only. The ONE place that decides which pizzas the public may see
// and buy. Every customer-facing read goes through PUBLIC_PIZZA_WHERE, and
// every purchase path goes through assertPurchasable(), so "archived" and
// "sold out" are enforced on the server and not just hidden in the UI.

import "server-only";
import { prisma } from "./prisma";
import type { Prisma } from "@/generated/prisma/client";

/** Archived pizzas never appear anywhere customers can see. */
export const PUBLIC_PIZZA_WHERE = { isArchived: false } satisfies Prisma.PizzaWhereInput;

/**
 * P2021/P2022 = a table/column the code expects is missing, i.e. the
 * database has not had the latest migrations applied. Returns an actionable
 * hint (for server logs only; never sent to the browser).
 */
export function schemaDriftHint(error: unknown): string | null {
  const code = (error as { code?: string } | null)?.code;
  if (code === "P2021" || code === "P2022") {
    return "DATABASE SCHEMA IS OUT OF DATE: run `npx prisma migrate deploy` against this database, then `npx prisma generate`, then restart the server.";
  }
  return null;
}

export class ProductUnavailableError extends Error {
  constructor(
    message: string,
    public readonly kind: "archived" | "sold-out" | "missing",
    public readonly pizzaIds: number[] = []
  ) {
    super(message);
    this.name = "ProductUnavailableError";
  }
}

export interface PurchasableCheck {
  id: number;
  name: string;
  isArchived: boolean;
  isAvailable: boolean;
}

/** Pure rule, exported for tests. Throws ProductUnavailableError. */
export function assertPurchasableRows(
  requestedIds: number[],
  rows: PurchasableCheck[]
): void {
  const byId = new Map(rows.map((row) => [row.id, row]));

  const missing = requestedIds.filter((id) => !byId.has(id));
  if (missing.length > 0) {
    throw new ProductUnavailableError("That pizza is no longer on the menu.", "missing", missing);
  }

  const archived = rows.filter((row) => row.isArchived);
  if (archived.length > 0) {
    throw new ProductUnavailableError(
      `${archived.map((row) => row.name).join(", ")} is no longer on the menu. Please remove it from your cart.`,
      "archived",
      archived.map((row) => row.id)
    );
  }

  const soldOut = rows.filter((row) => !row.isAvailable);
  if (soldOut.length > 0) {
    throw new ProductUnavailableError(
      `${soldOut.map((row) => row.name).join(", ")} is sold out right now. Please remove it from your cart.`,
      "sold-out",
      soldOut.map((row) => row.id)
    );
  }
}

/** Loads the pizzas fresh from the database and enforces the rule above. */
export async function assertPurchasable(
  pizzaIds: number[],
  db: Pick<typeof prisma, "pizza"> = prisma
): Promise<void> {
  const ids = [...new Set(pizzaIds)];
  if (ids.length === 0) return;
  const rows = await db.pizza.findMany({
    where: { id: { in: ids } },
    select: { id: true, name: true, isArchived: true, isAvailable: true },
  });
  assertPurchasableRows(ids, rows);
}

/**
 * Soft delete. In ONE transaction: flag the pizza archived and remove it
 * from every cart. Order rows are untouched, so order history, payment
 * records and analytics keep working. Favorites are kept (they are simply
 * hidden while archived). Returns null when the pizza does not exist.
 */
export async function archivePizza(
  pizzaId: number
): Promise<{ image: string; removedFromCarts: number } | null> {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.pizza.findUnique({
      where: { id: pizzaId },
      select: { id: true, image: true },
    });
    if (!existing) return null;

    await tx.pizza.update({ where: { id: pizzaId }, data: { isArchived: true } });
    const removed = await tx.cartItem.deleteMany({ where: { pizzaId } });
    return { image: existing.image, removedFromCarts: removed.count };
  });
}
