"use client";

import { useState, useTransition } from "react";
import { authClient } from "@/lib/auth-client";

export function LoginPrompt({ configured = true }: { configured?: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <main className="mx-auto flex min-h-[50vh] max-w-3xl flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-lg text-slate-600">
        Zaloguj się przez GitHuba, aby zobaczyć swoje konto i koszyk.
      </p>
      {configured ? (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              setError(null);
              try {
                const result = await authClient.signIn.social({
                  provider: "github",
                  callbackURL: "/basket",
                });
                if (result.error) {
                  setError(
                    result.error.message ??
                      "Nie udało się rozpocząć logowania.",
                  );
                }
              } catch (cause) {
                setError(
                  cause instanceof Error
                    ? cause.message
                    : "Nie udało się rozpocząć logowania.",
                );
              }
            })
          }
          className="rounded-lg bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {pending ? "Przekierowanie…" : "Zaloguj przez GitHub"}
        </button>
      ) : (
        <p role="status" className="text-sm text-amber-800">
          Logowanie nie jest skonfigurowane. Uzupełnij dane OAuth GitHub w pliku
          .env.
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </main>
  );
}