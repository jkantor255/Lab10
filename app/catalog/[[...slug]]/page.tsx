import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getProduct, getProducts } from "@/lib/repository";
import { parseProductId } from "@/lib/catalog-params";
import type { ProductType } from "@/lib/products";
import ProductCatalog from "@/app/components/product-catalog";
import ProductDetails from "@/app/components/product-details";
import styles from "@/app/product-list/page.module.css";

const TYPES: ProductType[] = ["cpu", "gpu", "ram", "disk"];
const TYPE_LABELS: Record<ProductType, string> = {
  cpu: "Procesory",
  gpu: "Karty graficzne",
  ram: "Pamięć RAM",
  disk: "Dyski",
};

function asType(value: string): ProductType | null {
  return TYPES.find((type) => type === value) ?? null;
}

function CategoryIndex() {
  return (
    <main className={`${styles.page} mx-auto w-full max-w-[1600px]`}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>KATEGORIE</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Katalog — przeglądanie po kategoriach
          </h1>
        </div>
      </header>
      <p className={styles.categoryDescription}>
        Wybierz kategorię, aby przejrzeć produkty.
      </p>
      <ul className={styles.categoryList}>
        {TYPES.map((type) => (
          <li key={type}>
            <Link href={`/catalog/${type}`}>
              <span>{TYPE_LABELS[type]}</span>
              <strong>{type.toUpperCase()}</strong>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

export default async function CatalogSlugPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const { slug } = await params;

  if (!slug || slug.length === 0) return <CategoryIndex />;

  if (slug.length === 2) {
    await connection();
    const type = asType(slug[0]);
    const id = parseProductId(slug[1]);
    if (type === null || id === null) notFound();

    const product = await getProduct(id);
    if (product === null || product.type !== type) notFound();

    return <ProductDetails product={product} basePath="/catalog" />;
  }

  if (slug.length === 1) {
    await connection();
    const type = asType(slug[0]);
    if (type === null) notFound();

    const products = await getProducts({ type });
    return (
      <main className={styles.page}>
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>KATEGORIA</p>
            <h1>{type.toUpperCase()}</h1>
          </div>
          <p className={styles.count}>
            {products.length} {products.length === 1 ? "produkt" : "produktów"}
          </p>
        </header>
        {products.length === 0 ? (
          <p className={styles.empty}>Brak produktów w tej kategorii.</p>
        ) : (
          <ProductCatalog products={products} basePath="/catalog" />
        )}
        <Link href="/catalog" className={styles.backLink}>
          Wróć do kategorii
        </Link>
      </main>
    );
  }

  notFound();
}
