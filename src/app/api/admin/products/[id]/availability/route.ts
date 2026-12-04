// src/app/api/admin/products/[id]/availability/route.ts
//
// Available / Sold Out switch. A dedicated, tiny endpoint so the admin
// list can flip it in one click without resending (and re-validating) the
// whole product. Admin only; archived pizzas cannot be changed.

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parsePizzaId, toPizzaDTO } from "@/lib/pizza";
import { requireAdmin, authErrorResponse, AuthError } from "@/lib/auth";
import { availabilityInputSchema } from "@/lib/validation/product";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();

    const { id } = await params;
    const dbId = parsePizzaId(id);
    if (dbId === null) {
      return NextResponse.json({ error: "Invalid pizza id." }, { status: 400 });
    }

    const body = await request.json().catch(() => null);
    const result = availabilityInputSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json({ error: "isAvailable must be true or false." }, { status: 400 });
    }

    const updated = await prisma.pizza.updateMany({
      where: { id: dbId, isArchived: false },
      data: { isAvailable: result.data.isAvailable },
    });
    if (updated.count === 0) {
      return NextResponse.json({ error: "Pizza not found." }, { status: 404 });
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
