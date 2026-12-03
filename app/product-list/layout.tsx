import type { ReactNode } from "react";

const layoutClasses =
  "mx-auto grid w-full max-w-[1600px] grid-cols-1 items-start gap-8 px-4 py-8 md:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)] md:px-8";

export default function ProductListLayout({
  children,
  products,
  discounts,
  modal,
}: {
  children: ReactNode;
  products: ReactNode;
  discounts: ReactNode;
  modal: ReactNode;
}) {
  return (
    <div className={layoutClasses}>
      <div className="min-w-0">
        {children}
        <section aria-label="Produkty">{products}</section>
      </div>
      <aside className="min-w-0" aria-label="Promocje">
        {discounts}
      </aside>
      {modal}
    </div>
  );
}
