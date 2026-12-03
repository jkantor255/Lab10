import { notFound } from "next/navigation";
import Image from "next/image";
import { connection } from "next/server";
import ModalBackdrop from "@/app/components/modal-backdrop";
import { getProduct } from "@/lib/repository";
import { parseProductId } from "@/lib/catalog-params";
import styles from "@/app/product-list/page.module.css";

export default async function ProductModalPage({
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
    <ModalBackdrop>
      <div className={styles.modalContent}>
        {product.image ? (
          <Image
            src={product.image}
            alt={product.name}
            fill
            priority
            sizes="(max-width: 700px) 90vw, 1024px"
          />
        ) : (
          <span>{product.type.toUpperCase()}</span>
        )}
      </div>
    </ModalBackdrop>
  );
}
