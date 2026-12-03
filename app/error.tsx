"use client";

import ErrorFallback from "@/app/components/error-fallback";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main>
      <ErrorFallback reset={reset} />
    </main>
  );
}
