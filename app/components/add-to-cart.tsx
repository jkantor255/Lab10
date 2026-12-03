"use client";

import { useState, useTransition } from "react";
import { addProduct } from "@/app/actions/cart";

export function AddToCartButton({
  productId,
  disabled,
}: {
  productId: number;
  disabled: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function add() {
    startTransition(async () => {
      setMessage(null);
      const result = await addProduct(productId);
      setMessage(result.ok ? "Dodano do koszyka." : result.error);
    });
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        disabled={disabled || pending}
        onClick={add}
        className="rounded-lg bg-teal-700 px-4 py-2 font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "Dodawanie…" : "Dodaj do koszyka"}
      </button>
      {message && (
        <p role="status" className="mt-2 text-sm text-teal-800">
          {message}
        </p>
      )}
    </div>
  );
}