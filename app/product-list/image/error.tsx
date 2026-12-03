"use client";

import ErrorFallback from "@/app/components/error-fallback";

export default function ProductImageError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorFallback reset={reset} />;
}
