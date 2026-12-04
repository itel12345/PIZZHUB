// Public menu. Archived pizzas are excluded on the server. The response
// carries no per-user data, so it is safe for a shared cache: the CDN may
// serve it for 15s and then serve it stale for up to 2 minutes while it
// revalidates against the database (the source of truth). Nothing here
// reads cookies, so no account can ever be served another account's data.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toPizzaDTO } from "@/lib/pizza";
import { PUBLIC_PIZZA_WHERE, schemaDriftHint } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const pizzas = await prisma.pizza.findMany({
      where: PUBLIC_PIZZA_WHERE,
      orderBy: { addedAt: "desc" },
    });

    return NextResponse.json(pizzas.map(toPizzaDTO), {
      headers: {
        "Cache-Control": "public, s-maxage=15, stale-while-revalidate=120",
      },
    });
  } catch (error) {
    const hint = schemaDriftHint(error);
    if (hint) console.error(hint);
    else console.error("GET /api/pizzas failed:", error);
    return NextResponse.json(
      { error: "Could not load the menu." },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
