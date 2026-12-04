// src/lib/account.ts
//
// Service layer for a customer managing their OWN account: password,
// marketing preferences, and deletion. Every function takes the userId
// that requireUser() already verified — nothing here accepts a userId
// from a request body, and nothing here decides *who* may act; that is
// the route's job (requireUser). The request-shape schemas live in
// lib/validation/account.ts; this file never parses raw input.
//
// Intentionally imports nothing from lib/admin-account.ts: customer and
// admin account management are separate audiences with separate auth
// mechanisms (see lib/auth.ts), and sharing an error class or helper
// across them would couple two features that change for unrelated
// reasons. Password hashing itself is shared via lib/password.ts so the
// cost factor can't drift between the two.

import "server-only";
import { randomBytes } from "node:crypto";
import { prisma } from "./prisma";
import { Prisma } from "@/generated/prisma/client";
import { AuthError } from "./auth";
import { revokeAllSessionsForUser } from "./session";
import { hashPassword, verifyPassword } from "./password";
import { deleteStoredAvatar } from "./avatar";
import type {
  ChangeUserPasswordInput,
  MarketingPreferencesInput,
} from "./validation/account";

export class InvalidCurrentPasswordError extends Error {}
export class AdminAccountProtectedError extends Error {}

export interface MarketingPreferencesDTO {
  emailMarketingOptIn: boolean;
  smsMarketingOptIn: boolean;
}

// A user id that passed requireUser() but no longer has a row means the
// account was removed between the two calls. Reported as an auth failure
// (the routes already map AuthError to 401) rather than a new error type
// every route would need to learn about.
function accountMissing(): AuthError {
  return new AuthError(401, "Not authenticated.");
}

export async function getMarketingPreferences(
  userId: string
): Promise<MarketingPreferencesDTO> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { emailMarketingOptIn: true, smsMarketingOptIn: true },
  });

  if (!user) throw accountMissing();
  return user;
}

export async function updateMarketingPreferences(
  userId: string,
  input: MarketingPreferencesInput
): Promise<MarketingPreferencesDTO> {
  // Fields are copied one by one instead of spreading `input` into
  // `data`, so the only columns this function can ever write are the two
  // consent flags, whatever shape the caller passes in. `undefined`
  // leaves a column untouched, which is what makes a partial PATCH work.
  return prisma.user.update({
    where: { id: userId },
    data: {
      emailMarketingOptIn: input.emailMarketingOptIn,
      smsMarketingOptIn: input.smsMarketingOptIn,
    },
    select: { emailMarketingOptIn: true, smsMarketingOptIn: true },
  });
}

/**
 * Requires the current password, then sets the new one and bumps
 * authVersion and deletes every OTHER session row for this account, so
 * a stolen or forgotten login on another device stops working at once.
 * The caller's own session (keepSessionId) is kept, so changing your
 * password doesn't sign you out of the tab you changed it in.
 */
export async function changeUserPassword(
  userId: string,
  input: ChangeUserPasswordInput,
  keepSessionId?: string
): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { password: true },
  });
  if (!user) throw accountMissing();

  const isCurrentPasswordValid = await verifyPassword(input.currentPassword, user.password);
  if (!isCurrentPasswordValid) {
    throw new InvalidCurrentPasswordError("Current password is incorrect.");
  }

  const hashed = await hashPassword(input.newPassword);

  await prisma.user.update({
    where: { id: userId },
    data: { password: hashed, authVersion: { increment: 1 } },
  });

  await revokeAllSessionsForUser(userId, keepSessionId);
}

/**
 * Order statuses that mean "not finished yet", taken from the real
 * OrderStatus enum in schema.prisma (PENDING | CONFIRMED | CANCELLED).
 * CANCELLED is the only terminal state, so an account with any order that
 * is not cancelled is refused.
 *
 * KNOWN LIMITATION: the schema has no delivered/completed status, so a
 * CONFIRMED order never leaves this list. Until a completed status is added
 * (a separate, deliberate schema change), a customer with a confirmed order
 * must ask the store to cancel it before deleting their account.
 */
export const ACTIVE_ORDER_STATUSES = ["PENDING", "CONFIRMED"] as const;

export class ActiveOrdersError extends Error {
  constructor(public readonly count: number) {
    super(
      `You have ${count} active order${count === 1 ? "" : "s"}. Please wait until ${count === 1 ? "it is" : "they are"} cancelled or contact the store before deleting your account.`
    );
    this.name = "ActiveOrdersError";
  }
}

/** Raised when a concurrent change made the transaction unsafe to commit. */
export class AccountDeletionConflictError extends Error {}

/**
 * "Delete" means anonymize + selectively hard-delete, never a raw delete of
 * the User row: Order.userId has no ON DELETE rule, and past orders must
 * stay for accounting.
 *
 * Everything below happens in ONE Serializable transaction, so it is all or
 * nothing, and an order placed concurrently with the deletion forces one of
 * the two to retry instead of slipping through the active-order check:
 *   - active orders are re-checked inside the transaction (blocks deletion)
 *   - cart, favorites, addresses, notifications are deleted
 *   - sessions and password-reset / verification tokens are deleted
 *   - the User row is emptied of identity (unique email stays unique by
 *     embedding the user id), the password becomes an unusable hash, and
 *     authVersion is bumped so any token still in flight is rejected
 *   - personal details on past orders (name, email, phone, street, postal
 *     code, delivery notes) are blanked. Amounts, items, status, payment
 *     method, Paystack reference, paidAt, city/region and dates are kept so
 *     the financial record and analytics stay intact.
 *
 * Admin accounts are refused (the owner could lock the store out).
 */
export async function deleteUserAccount(
  userId: string,
  currentPassword: string
): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { password: true, role: true, image: true },
  });
  if (!user) throw accountMissing();

  if (user.role === "ADMIN") {
    throw new AdminAccountProtectedError(
      "Admin accounts can't be deleted here. Ask the store owner to remove your admin access first."
    );
  }

  const isCurrentPasswordValid = await verifyPassword(currentPassword, user.password);
  if (!isCurrentPasswordValid) {
    throw new InvalidCurrentPasswordError("Current password is incorrect.");
  }

  // Hashed before the transaction: bcrypt is deliberately slow and a
  // transaction should not be held open for it.
  const unusablePasswordHash = await hashPassword(randomBytes(32).toString("hex"));
  const anonymizedEmail = `deleted-${userId}@deleted.invalid`;

  try {
    await prisma.$transaction(
      async (tx) => {
        const activeOrders = await tx.order.count({
          where: { userId, status: { in: [...ACTIVE_ORDER_STATUSES] } },
        });
        if (activeOrders > 0) throw new ActiveOrdersError(activeOrders);

        await tx.cart.deleteMany({ where: { userId } });
        await tx.favorite.deleteMany({ where: { userId } });
        await tx.address.deleteMany({ where: { userId } });
        await tx.notification.deleteMany({ where: { userId } });
        await tx.session.deleteMany({ where: { userId } });
        await tx.authToken.deleteMany({ where: { userId } });

        await tx.order.updateMany({
          where: { userId },
          data: {
            fullName: "Deleted customer",
            email: anonymizedEmail,
            phone: "",
            street: "",
            postalCode: "",
            deliveryInstructions: null,
          },
        });

        await tx.user.update({
          where: { id: userId },
          data: {
            name: "Deleted user",
            // `.invalid` is a reserved TLD that can never receive mail.
            email: anonymizedEmail,
            password: unusablePasswordHash,
            image: null,
            emailVerifiedAt: null,
            emailMarketingOptIn: false,
            smsMarketingOptIn: false,
            authVersion: { increment: 1 },
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  } catch (error) {
    // P2034 = write conflict / serialization failure: something (typically
    // a just-placed order) changed underneath us. Nothing was committed.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      throw new AccountDeletionConflictError(
        "Your account changed while we were deleting it. Please try again."
      );
    }
    throw error;
  }

  // Defence in depth: the in-transaction delete above already removed them.
  await revokeAllSessionsForUser(userId);

  // The row no longer points at their photo, but the file would still sit
  // in the bucket. Best-effort (never throws): the account is already
  // anonymized, and a storage hiccup must not turn a completed deletion
  // into an error.
  await deleteStoredAvatar(userId, user.image);
}
