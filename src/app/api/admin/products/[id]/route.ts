// src/app/api/admin/products/[id]/route.ts

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { parsePizzaId, toPizzaDTO } from "@/lib/pizza";
import { requireAdmin, authErrorResponse, AuthError } from "@/lib/auth";
import { productInputSchema, flattenProductErrors } from "@/lib/validation/product";
import { isOwnCloudinaryUrl } from "@/lib/cloudinary";
import { archivePizza } from "@/lib/catalog";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();

    const { id } = await params;
    const dbId = parsePizzaId(id);

    if (dbId === null) {
      return NextResponse.json(
        { error: "Invalid pizza id." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const result = productInputSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          error: "Please fix the highlighted fields.",
          fieldErrors: flattenProductErrors(result.error),
        },
        { status: 400 }
      );
    }

    const { name, description, price, image, category, rating, ingredients, isPremium, isAvailable } =
      result.data;

    const existing = await prisma.pizza.findUnique({ where: { id: dbId } });

    // An archived pizza is gone as far as the admin UI is concerned.
    if (!existing || existing.isArchived) {
      return NextResponse.json(
        { error: "Pizza not found." },
        { status: 404 }
      );
    }

    // Grandfather in the existing image if it's untouched (older rows
    // may predate the Cloudinary upload pipeline and point at other
    // hosts) — but any *new* value must have gone through our signed
    // upload flow. This is what stops someone from bypassing
    // ImageUploadField entirely and PATCHing an arbitrary external URL
    // straight into the API.
    if (image !== existing.image && !isOwnCloudinaryUrl(image)) {
      return NextResponse.json(
        {
          error: "Please fix the highlighted fields.",
          fieldErrors: { image: "Upload an image using the image field above." },
        },
        { status: 400 }
      );
    }

    const pizza = await prisma.pizza.update({
      where: { id: dbId },
      data: {
        name,
        description,
        price,
        image,
        category,
        rating,
        ingredients,
        isPremium,
        ...(isAvailable !== undefined ? { isAvailable } : {}),
        // addedAt is intentionally left untouched — editing a pizza
        // shouldn't bump it to the top of "newest" sorting.
      },
    });

    return NextResponse.json(toPizzaDTO(pizza), { status: 200 });
  } catch (error) {
    if (error instanceof AuthError) {
      const { status, body } = authErrorResponse(error);
      return NextResponse.json(body, { status });
    }

    console.error(error);

    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500 }
    );
  }
}

/**
 * "Delete" is a soft delete (archive). The row is kept so every historical
 * OrderItem still points at a real pizza and analytics are unaffected; the
 * pizza is flagged archived and removed from all active carts in one
 * transaction. The image is deliberately NOT deleted from Cloudinary:
 * order history still displays it.
 */
export async function DELETE(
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

    const result = await archivePizza(dbId);

    if (!result) {
      return NextResponse.json({ error: "Pizza not found." }, { status: 404 });
    }

    return NextResponse.json(
      { success: true, archived: true, removedFromCarts: result.removedFromCarts },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof AuthError) {
      const { status, body } = authErrorResponse(error);
      return NextResponse.json(body, { status });
    }

    console.error(error);

    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }
}
