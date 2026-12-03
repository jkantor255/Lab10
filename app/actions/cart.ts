"use server";

import { revalidatePath } from "next/cache";
import {
  addProductToCart,
  CartRepositoryError,
  removeCartItem,
  setCartItemQuantity,
} from "@/lib/cart-repository";
import { getCurrentSession } from "@/lib/session";

type ActionResult = { ok: true } | { ok: false; error: string };

function errorMessage(error: CartRepositoryError): string {
  switch (error.code) {
    case "PRODUCT_UNAVAILABLE":
    case "OUT_OF_STOCK":
      return "Produkt jest niedostępny w wymaganej ilości.";
    case "QUANTITY_EXCEEDED":
      return "Przekroczono limit lub dostępny stan produktu.";
    case "ITEM_NOT_FOUND":
      return "Pozycja koszyka nie istnieje.";
    case "EMPTY_CART":
      return "Koszyk jest pusty.";
    case "INVALID_INPUT":
      return "Nieprawidłowe dane koszyka.";
  }
}

async function getUserId(): Promise<string | null> {
  const session = await getCurrentSession();
  return session?.user.id ?? null;
}

export async function addProduct(productId: number): Promise<ActionResult> {
  const userId = await getUserId();
  if (!userId) return { ok: false, error: "Zaloguj się, aby dodać produkt." };

  try {
    await addProductToCart(userId, productId);
  } catch (error) {
    if (error instanceof CartRepositoryError) {
      return { ok: false, error: errorMessage(error) };
    }
    throw error;
  }

  revalidatePath("/basket");
  return { ok: true };
}

export async function setQuantity(
  itemId: string,
  quantity: number,
): Promise<ActionResult> {
  const userId = await getUserId();
  if (!userId) return { ok: false, error: "Zaloguj się, aby zmienić koszyk." };

  try {
    await setCartItemQuantity(userId, itemId, quantity);
  } catch (error) {
    if (error instanceof CartRepositoryError) {
      return { ok: false, error: errorMessage(error) };
    }
    throw error;
  }

  revalidatePath("/basket");
  return { ok: true };
}

export async function removeItem(itemId: string): Promise<ActionResult> {
  const userId = await getUserId();
  if (!userId) return { ok: false, error: "Zaloguj się, aby zmienić koszyk." };

  const removed = await removeCartItem(userId, itemId);
  if (!removed) return { ok: false, error: "Pozycja koszyka nie istnieje." };

  revalidatePath("/basket");
  return { ok: true };
}