import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/products";
import styles from "@/app/product-list/page.module.css";

export default function ProductCatalog({
  products,
  basePath = "/product-list",
}: {
  products: Product[];
  basePath?: "/product-list" | "/catalog";
}) {
  return (
    <ul className={`${styles.products} auto-rows-fr`}>
      {products.map((product) => {
        const detailHref =
          basePath === "/product-list"
            ? `${basePath}/${product.id}`
            : `${basePath}/${product.type}/${product.id}`;

        return (
          <li key={product.id} className={styles.product}>
            <div className={styles.image}>
              <Link
                href={`/product-list/image/${product.id}`}
                aria-label={`Powiększ zdjęcie: ${product.name}`}
                className={styles.imageLink}
              >
                {product.image ? (
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    sizes="(max-width: 700px) 100vw, (max-width: 1100px) 50vw, 33vw"
                  />
                ) : (
                  <span>{product.type.toUpperCase()}</span>
                )}
              </Link>
            </div>

            <div className={styles.info}>
              <div className={styles.category}>
                {product.type.toUpperCase()}
              </div>
              <h2 className="tracking-tight">
                <Link href={detailHref}>{product.name}</Link>
              </h2>
              <p className={styles.description}>{product.description}</p>
              <div className={styles.bottom}>
                <div>
                  <p className={styles.price}>
                    {(product.price / 100).toFixed(2)} zł
                  </p>
                  <p
                    className={
                      product.amount > 0
                        ? styles.available
                        : styles.unavailable
                    }
                  >
                    {product.amount > 0
                      ? `Dostępny (${product.amount} szt.)`
                      : "Niedostępny"}
                  </p>
                </div>
                <Link
                  href={detailHref}
                  className={styles.arrow}
                  aria-label={`Szczegóły produktu: ${product.name}`}
                >
                  →
                </Link>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
