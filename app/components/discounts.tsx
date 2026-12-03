import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { getProducts } from "@/lib/repository";
import styles from "@/app/product-list/page.module.css";

export default async function Discounts() {
  await connection();
  const products = await getProducts();

  return (
    <section
      className={`${styles.discounts} bg-slate-900 p-6 shadow-lg`}
      aria-labelledby="discounts-title"
    >
      <h2 id="discounts-title" className="text-xl font-semibold tracking-tight">
        Promocje (-10%)
      </h2>
      <ul className={styles.discountProducts}>
        {products.slice(0, 3).map((product) => (
          <li key={product.id} className={styles.discountProduct}>
            <Link href={`/product-list/${product.id}`}>
              <div className={styles.discountImage}>
                {product.image ? (
                  <Image
                    src={product.image}
                    alt={product.name}
                    fill
                    sizes="(max-width: 700px) 100vw, 33vw"
                  />
                ) : (
                  <span>{product.type.toUpperCase()}</span>
                )}
              </div>
              <div className={styles.discountInfo}>
                <p>{product.name}</p>
                <span className={styles.oldPrice}>
                  {(product.price / 100).toFixed(2)} zł
                </span>
                <span className={styles.salePrice}>
                  {((product.price * 0.9) / 100).toFixed(2)} zł
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
