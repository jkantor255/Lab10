"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { removeItem, setQuantity } from "@/app/actions/cart";
import { formatCents } from "@/lib/format-cents";

type BasketItem = {
  id: string;
  name: string;
  image: string;
  price: number;
  quantity: number;
  available: number;
};

export function BasketList({
  items,
  total,
}: {
  items: BasketItem[];
  total: bigint;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    startTransition(async () => {
      const result = await action();
      setError(
        result.ok ? null : (result.error ?? "Nie udało się zapisać koszyka."),
      );
    });
  }

  return (
    <section aria-label="Pozycje koszyka" className="space-y-4">
      <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center"
          >
            <Image
              src={item.image}
              alt=""
              width={80}
              height={80}
              className="h-20 w-20 rounded-lg object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-950">{item.name}</p>
              <p className="mt-1 text-sm text-slate-600">
                {formatCents(BigInt(item.price))} za sztukę
              </p>
              <p className="mt-1 text-sm text-slate-700">
                Wartość:{" "}
                {formatCents(BigInt(item.price) * BigInt(item.quantity))}
              </p>
            </div>
            <label className="text-sm text-slate-700">
              Ilość
              <input
                type="number"
                min={1}
                max={Math.min(99, item.available)}
                defaultValue={item.quantity}
                disabled={pending}
                onBlur={(event) => {
                  const quantity = Number(event.currentTarget.value);
                  if (quantity !== item.quantity) {
                    run(() => setQuantity(item.id, quantity));
                  }
                }}
                className="ml-2 w-20 rounded-md border border-slate-300 px-2 py-1"
              />
            </label>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => removeItem(item.id))}
              className="rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-60"
            >
              Usuń
            </button>
          </li>
        ))}
      </ul>

      <p className="text-right text-lg font-semibold text-slate-950">
        Razem: {formatCents(total)}
      </p>
      {pending && (
        <p role="status" className="text-right text-sm text-slate-500">
          Zapisywanie…
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {error}
        </p>
      )}
    </section>
  );
}