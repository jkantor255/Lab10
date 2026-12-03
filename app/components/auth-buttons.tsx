"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { authClient } from "@/lib/auth-client";

export function AuthButtons({
  userName,
  configured,
}: {
  userName: string | null;
  configured: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function signIn() {
    startTransition(async () => {
      setError(null);
      try {
        const result = await authClient.signIn.social({
          provider: "github",
          callbackURL: "/basket",
        });
        if (result.error) {
          setError(result.error.message ?? "Nie udało się rozpocząć logowania.");
        }
      } catch (cause) {
        setError(
          cause instanceof Error
            ? cause.message
            : "Nie udało się rozpocząć logowania.",
        );
      }
    });
  }

  function signOut() {
    startTransition(async () => {
      setError(null);
      try {
        const result = await authClient.signOut();
        if (result.error) {
          setError(result.error.message ?? "Nie udało się wylogować.");
          return;
        }
        router.refresh();
      } catch (cause) {
        setError(
          cause instanceof Error ? cause.message : "Nie udało się wylogować.",
        );
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {userName ? (
        <>
          <span className="text-sm text-slate-600">{userName}</span>
          <button
            type="button"
            disabled={pending}
            onClick={signOut}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-60"
          >
            {pending ? "Wylogowywanie…" : "Wyloguj"}
          </button>
        </>
      ) : configured ? (
        <button
          type="button"
          disabled={pending}
          onClick={signIn}
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium hover:bg-slate-50 disabled:opacity-60"
        >
          {pending ? "Przekierowanie…" : "Zaloguj przez GitHub"}
        </button>
      ) : (
        <span className="text-sm text-slate-500">Logowanie wyłączone</span>
      )}
      {error && (
        <span role="alert" className="text-sm text-red-700">
          {error}
        </span>
      )}
    </div>
  );
}