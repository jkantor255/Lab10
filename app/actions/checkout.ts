"use server";

import { revalidatePath } from "next/cache";
import { CartRepositoryError, checkoutCart } from "@/lib/cart-repository";
import { getCurrentSession } from "@/lib/session";

export type CheckoutResult =
  | { ok: true; orderNumber: string }
  | { ok: false; error: string };

function errorMessage(error: CartRepositoryError): string {
  switch (error.code) {
    case "EMPTY_CART":
      return "Koszyk jest pusty.";
    case "OUT_OF_STOCK":
    case "PRODUCT_UNAVAILABLE":
      return "Brak wystarczającego stanu magazynowego.";
    case "INVALID_INPUT":
      return "Nieprawidłowe dane zamówienia.";
    case "QUANTITY_EXCEEDED":
      return "Przekroczono limit ilości produktu.";
    case "ITEM_NOT_FOUND":
      return "Pozycja koszyka nie istnieje.";
  }
}

export async function checkout(): Promise<CheckoutResult> {
  const session = await getCurrentSession();
  if (!session) return { ok: false, error: "Zaloguj się, aby złożyć zamówienie." };

  try {
    const order = await checkoutCart(session.user.id);
    revalidatePath("/basket");
    revalidatePath("/order-history");
    return { ok: true, orderNumber: order.orderNumber };
  } catch (error) {
    if (error instanceof CartRepositoryError) {
      return { ok: false, error: errorMessage(error) };
    }
    throw error;
  }
}