// src/app/api/admin/products/[id]/restore/route.ts
//
// Un-archives a pizza (the undo for admin "Archive"). Admin only. It comes
// back to the menu exactly as it was, including its Available / Sold Out
// setting. Carts it was removed from are not refilled.

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parsePizzaId, toPizzaDTO } from "@/lib/pizza";
import { requireAdmin, authErrorResponse, AuthError } from "@/lib/auth";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();

    const { id } = await params;
    const dbId = parsePizzaId(id);
    if (dbId === null) {
      return NextResponse.json({ error: "Invalid pizza id." }, { status: 400 });
    }

    const restored = await prisma.pizza.updateMany({
      where: { id: dbId, isArchived: true },
      data: { isArchived: false },
    });
    if (restored.count === 0) {
      return NextResponse.json({ error: "Archived pizza not found." }, { status: 404 });
    }

    const pizza = await prisma.pizza.findUniqueOrThrow({ where: { id: dbId } });
    return NextResponse.json(toPizzaDTO(pizza), { status: 200 });
  } catch (error) {
    if (error instanceof AuthError) {
      const { status, body } = authErrorResponse(error);
      return NextResponse.json(body, { status });
    }
    console.error(error);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
