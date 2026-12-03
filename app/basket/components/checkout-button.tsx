"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { checkout } from "@/app/actions/checkout";

export function CheckoutButton() {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);

  function placeOrder() {
    startTransition(async () => {
      setMessage(null);
      setOrderNumber(null);
      const result = await checkout();
      if (!result.ok) {
        setMessage(result.error);
        return;
      }
      setOrderNumber(result.orderNumber);
    });
  }

  return (
    <div className="mt-6 flex flex-col items-end gap-3">
      <button
        type="button"
        onClick={placeOrder}
        disabled={pending}
        className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
      >
        {pending ? "Składanie zamówienia…" : "Złóż zamówienie"}
      </button>
      {message && (
        <p role="alert" className="text-sm text-red-700">
          {message}
        </p>
      )}
      {orderNumber && (
        <p role="status" className="text-sm text-teal-800">
          Zamówienie {orderNumber} zostało złożone.{" "}
          <Link className="font-semibold underline" href="/order-history">
            Zobacz historię
          </Link>
        </p>
      )}
    </div>
  );
}