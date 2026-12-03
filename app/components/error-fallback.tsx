"use client";

export default function ErrorFallback({ reset }: { reset: () => void }) {
  return (
    <section
      role="alert"
      className="mx-auto my-8 w-full max-w-3xl rounded-xl border border-red-300 bg-red-50 p-6 text-red-950"
    >
      <h2 className="text-xl font-semibold">Wystąpił błąd</h2>
      <p className="mt-2">Nie udało się załadować strony.</p>
      <button
        className="mt-4 rounded-md bg-red-800 px-4 py-2 font-medium text-white hover:bg-red-900"
        onClick={() => {
          reset();
          window.location.reload();
        }}
      >
        Spróbuj ponownie
      </button>
    </section>
  );
}
