import "server-only";

import { randomUUID } from "node:crypto";
import { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/db";

const MAX_QUANTITY = 99;
const MAX_RETRIES = 3;

export type CartRepositoryErrorCode =
  | "INVALID_INPUT"
  | "PRODUCT_UNAVAILABLE"
  | "QUANTITY_EXCEEDED"
  | "ITEM_NOT_FOUND"
  | "EMPTY_CART"
  | "OUT_OF_STOCK";

export class CartRepositoryError extends Error {
  constructor(readonly code: CartRepositoryErrorCode) {
    super(code);
    this.name = "CartRepositoryError";
  }
}

function requireIdentifier(value: string): void {
  if (typeof value !== "string" || value.trim().length === 0 || value.length > 128) {
    throw new CartRepositoryError("INVALID_INPUT");
  }
}

function requireQuantity(quantity: number): void {
  if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
    throw new CartRepositoryError("INVALID_INPUT");
  }
}

function isRetryableTransactionError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2034"
  );
}

async function withTransactionRetry<T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await prisma.$transaction(operation, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (error) {
      if (!isRetryableTransactionError(error) || attempt >= MAX_RETRIES) {
        throw error;
      }
    }
  }
}

export function getMyCart(userId: string) {
  requireIdentifier(userId);

  return prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        include: { product: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });
}

export async function addProductToCart(
  userId: string,
  productId: number,
  quantity = 1,
): Promise<void> {
  requireIdentifier(userId);
  requireQuantity(quantity);

  if (!Number.isSafeInteger(productId) || productId < 1 || productId > 2147483647) {
    throw new CartRepositoryError("INVALID_INPUT");
  }

  await withTransactionRetry(async (tx) => {
    const product = await tx.product.findFirst({
      where: { id: productId, archivedAt: null },
      select: { id: true, amount: true },
    });

    if (!product || product.amount < quantity) {
      throw new CartRepositoryError("PRODUCT_UNAVAILABLE");
    }

    const cart = await tx.cart.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
    const existing = await tx.cartItem.findUnique({
      where: {
        cartId_productId: { cartId: cart.id, productId },
      },
      select: { quantity: true },
    });
    const nextQuantity = (existing?.quantity ?? 0) + quantity;

    if (nextQuantity > MAX_QUANTITY || nextQuantity > product.amount) {
      throw new CartRepositoryError("QUANTITY_EXCEEDED");
    }

    await tx.cartItem.upsert({
      where: {
        cartId_productId: { cartId: cart.id, productId },
      },
      create: { cartId: cart.id, productId, quantity },
      update: { quantity: nextQuantity },
    });
  });
}

export async function setCartItemQuantity(
  userId: string,
  itemId: string,
  quantity: number,
): Promise<void> {
  requireIdentifier(userId);
  requireIdentifier(itemId);
  requireQuantity(quantity);

  await withTransactionRetry(async (tx) => {
    const item = await tx.cartItem.findFirst({
      where: { id: itemId, cart: { userId } },
      include: {
        product: { select: { amount: true, archivedAt: true } },
      },
    });

    if (!item) throw new CartRepositoryError("ITEM_NOT_FOUND");
    if (item.product.archivedAt || item.product.amount < quantity) {
      throw new CartRepositoryError("PRODUCT_UNAVAILABLE");
    }

    await tx.cartItem.updateMany({
      where: { id: item.id, cart: { userId } },
      data: { quantity },
    });
  });
}

export async function removeCartItem(
  userId: string,
  itemId: string,
): Promise<boolean> {
  requireIdentifier(userId);
  requireIdentifier(itemId);

  const result = await prisma.cartItem.deleteMany({
    where: { id: itemId, cart: { userId } },
  });
  return result.count === 1;
}

export async function checkoutCart(userId: string) {
  requireIdentifier(userId);

  return withTransactionRetry(async (tx) => {
    const cart = await tx.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: { product: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      throw new CartRepositoryError("EMPTY_CART");
    }

    let totalAmount = BigInt(0);
    const orderItems = cart.items.map((item) => {
      if (
        item.quantity < 1 ||
        item.quantity > MAX_QUANTITY ||
        item.product.archivedAt ||
        item.product.amount < item.quantity
      ) {
        throw new CartRepositoryError("OUT_OF_STOCK");
      }

      const unitPrice = BigInt(item.product.price);
      const lineTotal = unitPrice * BigInt(item.quantity);
      totalAmount += lineTotal;

      return {
        productId: item.productId,
        productName: item.product.name,
        productCode: item.product.code,
        quantity: item.quantity,
        unitPrice,
        lineTotal,
      };
    });

    for (const item of cart.items) {
      const updated = await tx.product.updateMany({
        where: {
          id: item.productId,
          amount: { gte: item.quantity },
          archivedAt: null,
        },
        data: { amount: { decrement: item.quantity } },
      });

      if (updated.count !== 1) {
        throw new CartRepositoryError("OUT_OF_STOCK");
      }
    }

    const order = await tx.order.create({
      data: {
        orderNumber: `ORD-${randomUUID()}`,
        userId,
        totalAmount,
        items: { create: orderItems },
      },
      select: { orderNumber: true },
    });

    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    return order;
  });
}

export async function listMyOrders(userId: string, limit = 50) {
  requireIdentifier(userId);

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new CartRepositoryError("INVALID_INPUT");
  }

  return prisma.order.findMany({
    where: { userId },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    take: limit,
    include: {
      items: { orderBy: { productName: "asc" } },
    },
  });
}