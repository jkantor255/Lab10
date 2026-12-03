import Image from "next/image";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getProduct } from "@/lib/repository";
import { parseProductId } from "@/lib/catalog-params";
import styles from "@/app/product-list/page.module.css";

export default async function ImagePage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  await connection();
  const { productId } = await params;
  const id = parseProductId(productId);
  if (id === null) notFound();

  const product = await getProduct(id);
  if (product === null) notFound();

  return (
    <main className={styles.imagePage}>
      <h1 className={styles.imagePageTitle}>{product.name}</h1>
      <div className={styles.fullImage}>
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
      </div>
    </main>
  );
}
