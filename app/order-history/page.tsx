import { connection } from "next/server";
import { LoginPrompt } from "@/app/basket/components/login-prompt";
import { listMyOrders } from "@/lib/cart-repository";
import { formatCents } from "@/lib/format-cents";
import type { OrderStatus } from "@/lib/generated/prisma/enums";
import { getCurrentSession } from "@/lib/session";
import { isAuthenticationConfigured } from "@/lib/auth";

const statusLabels: Record<OrderStatus, string> = {
  PENDING: "Oczekujące",
  PAID: "Opłacone",
  PROCESSING: "W realizacji",
  SHIPPED: "Wysłane",
  DELIVERED: "Dostarczone",
  CANCELLED: "Anulowane",
};

const dateFormatter = new Intl.DateTimeFormat("pl-PL", {
  dateStyle: "long",
  timeZone: "Europe/Warsaw",
});

export default async function OrderHistoryPage() {
  await connection();
  const session = await getCurrentSession();
  if (!session) {
    return (
      <LoginPrompt configured={isAuthenticationConfigured()} />
    );
  }
  const orders = await listMyOrders(session.user.id);

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-wide text-teal-700">
          Twoje konto
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">
          Historia zamówień
        </h1>
        <p className="mt-3 max-w-2xl text-slate-600">
          Pozycje zachowują nazwę, kod i cenę z chwili zakupu, niezależnie od
          późniejszych zmian w katalogu.
        </p>
      </header>

      {orders.length === 0 ? (
        <p
          role="status"
          className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-slate-700"
        >
          Nie masz jeszcze zamówień.
        </p>
      ) : (
        <ol className="space-y-5">
          {orders.map((order) => (
            <li
              key={order.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
            >
              <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4">
                <div>
                  <h2 className="font-semibold text-slate-950">
                    Zamówienie {order.orderNumber}
                  </h2>
                  <time
                    className="mt-1 block text-sm text-slate-600"
                    dateTime={order.createdAt.toISOString()}
                  >
                    {dateFormatter.format(order.createdAt)}
                  </time>
                </div>
                <span className="rounded-full bg-teal-50 px-3 py-1 text-sm font-medium text-teal-900">
                  {statusLabels[order.status]}
                </span>
              </header>

              <ul className="divide-y divide-slate-100">
                {order.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="font-medium text-slate-900">
                        {item.productName}
                      </p>
                      <p className="text-sm text-slate-600">
                        Kod: {item.productCode} · Ilość: {item.quantity}
                      </p>
                    </div>
                    <dl className="flex gap-6 text-sm sm:text-right">
                      <div>
                        <dt className="text-slate-500">Cena przy zakupie</dt>
                        <dd>{formatCents(item.unitPrice)}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Wartość pozycji</dt>
                        <dd className="font-medium">
                          {formatCents(item.lineTotal)}
                        </dd>
                      </div>
                    </dl>
                  </li>
                ))}
              </ul>

              <p className="border-t border-slate-200 pt-4 text-right font-semibold">
                Razem: {formatCents(order.totalAmount)}
              </p>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
