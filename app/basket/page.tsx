import { connection } from "next/server";
import Link from "next/link";
import { BasketList } from "@/app/basket/components/basket-list";
import { CheckoutButton } from "@/app/basket/components/checkout-button";
import { LoginPrompt } from "@/app/basket/components/login-prompt";
import { isAuthenticationConfigured } from "@/lib/auth";
import { getMyCart } from "@/lib/cart-repository";
import { getCurrentSession } from "@/lib/session";

export default async function BasketPage() {
  await connection();

  const session = await getCurrentSession();
  if (!session) return <LoginPrompt configured={isAuthenticationConfigured()} />;

  const cart = await getMyCart(session.user.id);

  const total =
    cart?.items.reduce(
      (sum, item) =>
        sum + BigInt(item.quantity) * BigInt(item.product.price),
      BigInt(0),
    ) ?? BigInt(0);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">
          Twoje konto
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Koszyk</h1>
        <p className="mt-3 max-w-2xl text-slate-600">
          Sprawdź dostępność i ilość produktów przed złożeniem zamówienia.
        </p>
      </header>

      {!cart || cart.items.length === 0 ? (
        <p
          role="status"
          className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-slate-700"
        >
          Koszyk jest pusty.{" "}
          <Link
            className="font-medium text-teal-800 underline"
            href="/product-list"
          >
            Przejdź do katalogu produktów
          </Link>
          .
        </p>
      ) : (
        <>
          <BasketList
            items={cart.items.map((item) => ({
              id: item.id,
              name: item.product.name,
              image: item.product.image,
              price: item.product.price,
              quantity: item.quantity,
              available: item.product.amount,
            }))}
            total={total}
          />
          <CheckoutButton />
        </>
      )}
    </main>
  );
}
