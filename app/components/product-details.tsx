import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/products";
import { AddToCartButton } from "@/app/components/add-to-cart";
import styles from "@/app/product-list/page.module.css";

export default function ProductDetails({
  product,
  basePath = "/product-list",
}: {
  product: Product;
  basePath?: "/product-list" | "/catalog";
}) {
  const returnHref =
    basePath === "/catalog" ? `${basePath}/${product.type}` : basePath;

  return (
    <main className={`${styles.page} mx-auto w-full max-w-[1600px]`}>
      <section className={styles.details}>
        <Link
          href={`/product-list/image/${product.id}`}
          className={styles.detailImage}
          aria-label={`Otwórz zdjęcie produktu: ${product.name}`}
        >
          {product.image ? (
            <Image
              src={product.image}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 50vw"
            />
          ) : (
            <span>{product.type.toUpperCase()}</span>
          )}
        </Link>

        <div className={styles.detailInfo}>
          <p className={styles.eyebrow}>{product.type.toUpperCase()}</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {product.name}
          </h1>
          <p className={styles.detailMeta}>
            Kod: <strong>{product.code}</strong>
          </p>
          <p className={styles.detailMeta}>
            Dodano: <strong>{product.date.substring(0, 10)}</strong>
          </p>
          <p className="mt-6 text-base leading-7 text-slate-300">
            {product.description}
          </p>
          <p className="mt-8 text-3xl font-bold text-teal-300">
            {(product.price / 100).toFixed(2)} zł
          </p>
          <p
            className={
              product.amount > 0 ? styles.available : styles.unavailable
            }
          >
            {product.amount > 0
              ? `Dostępny (${product.amount} szt.)`
              : "Niedostępny"}
          </p>
          <AddToCartButton
            productId={product.id}
            disabled={product.amount <= 0}
          />
          <Link href={returnHref} className={styles.backLink}>
            Wróć do katalogu
          </Link>
        </div>
      </section>
    </main>
  );
}
