// src/components/menu/menuResource.ts
//
// The public menu as a cached resource (see lib/client-cache.ts): shown
// immediately from cache on every revisit, revalidated silently. PUBLIC data
// only (identical for every visitor), so it is safe to persist in
// localStorage; no user-specific field may ever be added to it.

import { publicKey } from "@/lib/client-cache";
import type { Pizza } from "@/lib/pizza";

export const MENU_KEY = publicKey("menu");
export const MENU_PERSIST_KEY = "pizzhub:menu:v1";

export function isPizzaList(value: unknown): value is Pizza[] {
  return (
    Array.isArray(value) &&
    value.every(
      (p) =>
        typeof p === "object" &&
        p !== null &&
        typeof (p as Pizza).id === "string" &&
        typeof (p as Pizza).name === "string" &&
        typeof (p as Pizza).price === "number" &&
        typeof (p as Pizza).image === "string"
    )
  );
}

export async function fetchMenu(): Promise<Pizza[]> {
  // no-cache = always revalidate with the server; the database is the truth.
  const response = await fetch("/api/pizzas", { cache: "no-cache" });
  if (!response.ok) throw new Error(`Failed to load pizzas (${response.status}).`);
  const data: unknown = await response.json();
  if (!isPizzaList(data)) throw new Error("The menu response was not in the expected shape.");
  return data;
}
