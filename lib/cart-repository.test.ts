import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({
  prisma: {
    $transaction: vi.fn(),
    cart: { findUnique: vi.fn() },
    cartItem: { deleteMany: vi.fn() },
    order: { findMany: vi.fn() },
  },
}));

import { prisma } from "@/lib/db";
import {
  addProductToCart,
  checkoutCart,
  getMyCart,
  removeCartItem,
  setCartItemQuantity,
} from "@/lib/cart-repository";
import { Prisma } from "@/lib/generated/prisma/client";

const findCart = vi.mocked(prisma.cart.findUnique);
const deleteCartItem = vi.mocked(prisma.cartItem.deleteMany);
const transaction = vi.mocked(prisma.$transaction);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("cart repository", () => {
  it("only reads the cart belonging to the requested user", async () => {
    findCart.mockResolvedValue(null);

    await expect(getMyCart("user-17")).resolves.toBeNull();
    expect(findCart).toHaveBeenCalledWith({
      where: { userId: "user-17" },
      include: {
        items: {
          include: { product: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });
  });

  it("only removes an item owned by the requested user", async () => {
    deleteCartItem.mockResolvedValue({ count: 0 });

    await expect(removeCartItem("user-17", "item-42")).resolves.toBe(false);
    expect(deleteCartItem).toHaveBeenCalledWith({
      where: { id: "item-42", cart: { userId: "user-17" } },
    });
  });

  it("sets quantity only on an item owned by the requested user", async () => {
    const tx = {
      cartItem: {
        findFirst: vi.fn().mockResolvedValue({
          id: "item-42",
          product: { amount: 5, archivedAt: null },
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    } as unknown as Prisma.TransactionClient;

    transaction.mockImplementation((operation, options) => {
      expect(options).toEqual({
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
      if (Array.isArray(operation)) {
        throw new Error("Expected a callback transaction.");
      }
      return operation(tx);
    });

    await expect(
      setCartItemQuantity("user-17", "item-42", 3),
    ).resolves.toBeUndefined();
    expect(tx.cartItem.findFirst).toHaveBeenCalledWith({
      where: { id: "item-42", cart: { userId: "user-17" } },
      include: {
        product: { select: { amount: true, archivedAt: true } },
      },
    });
    expect(tx.cartItem.updateMany).toHaveBeenCalledWith({
      where: { id: "item-42", cart: { userId: "user-17" } },
      data: { quantity: 3 },
    });
  });

  it("rejects quantities outside the database constraint before writing", async () => {
    await expect(addProductToCart("user-17", 1, 100)).rejects.toMatchObject({
      code: "INVALID_INPUT",
    });
    await expect(
      setCartItemQuantity("user-17", "item-42", 0),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" });

    expect(deleteCartItem).not.toHaveBeenCalled();
  });

  it("checks stock and saves order item snapshots in one transaction", async () => {
    const cart = {
      id: "cart-1",
      items: [
        {
          productId: 7,
          quantity: 2,
          product: {
            name: "Karta graficzna",
            code: "GPU0000007",
            price: 1250,
            amount: 2,
            archivedAt: null,
          },
        },
      ],
    };
    const tx = {
      cart: { findUnique: vi.fn().mockResolvedValue(cart) },
      product: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      order: { create: vi.fn().mockResolvedValue({ orderNumber: "ORD-test" }) },
      cartItem: { deleteMany: vi.fn().mockResolvedValue({ count: 1 }) },
    } as unknown as Prisma.TransactionClient;

    transaction.mockImplementation((operation, options) => {
      expect(options).toEqual({
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
      if (Array.isArray(operation)) {
        throw new Error("Expected a callback transaction.");
      }
      return operation(tx);
    });

    await expect(checkoutCart("user-17")).resolves.toEqual({
      orderNumber: "ORD-test",
    });
    expect(tx.product.updateMany).toHaveBeenCalledWith({
      where: {
        id: 7,
        amount: { gte: 2 },
        archivedAt: null,
      },
      data: { amount: { decrement: 2 } },
    });
    expect(tx.order.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "user-17",
          totalAmount: BigInt(2500),
          items: {
            create: [
              {
                productId: 7,
                productName: "Karta graficzna",
                productCode: "GPU0000007",
                quantity: 2,
                unitPrice: BigInt(1250),
                lineTotal: BigInt(2500),
              },
            ],
          },
        }),
      }),
    );
    expect(tx.cartItem.deleteMany).toHaveBeenCalledWith({
      where: { cartId: "cart-1" },
    });
  });
});
