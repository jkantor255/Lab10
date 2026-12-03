import { getProducts } from "@/lib/repository";
import { parseCatalogParams } from "@/lib/catalog-params";
import { connection } from "next/server";
import CatalogControls from "@/app/components/catalog-controls";
import ProductCatalog from "@/app/components/product-catalog";
import Link from "next/link";
import styles from "../page.module.css";

export default async function ProductsSlot({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const criteria = parseCatalogParams(await searchParams);
  const products = await getProducts({
    sort: criteria.sort,
    availability: criteria.stock,
    type: criteria.type === "all" ? undefined : criteria.type,
  });

  return (
    <main className={`${styles.page} mx-auto w-full max-w-[1600px]`}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>PRODUKTY</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Katalog produktów
          </h1>
        </div>
        <p className={styles.count}>
          {products.length} {products.length === 1 ? "produkt" : "produktów"}
        </p>
      </header>

      {criteria.skipped.length > 0 && (
        <p className={styles.warning} role="status">
          Pominięto błędne ustawienia: {criteria.skipped.join(", ")} — użyto
          wartości domyślnych.
        </p>
      )}

      <CatalogControls
        type={criteria.type}
        stock={criteria.stock}
        sort={criteria.sort === "date" ? "newest" : "name"}
      />

      {products.length === 0 ? (
        <p className={styles.empty}>
          Brak produktów dla wybranych filtrów.{" "}
          <Link href="/product-list">Wyczyść filtry</Link>
        </p>
      ) : (
        <ProductCatalog products={products} />
      )}
    </main>
  );
}
