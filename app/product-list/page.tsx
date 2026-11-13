import Image from "next/image";
import { getProducts } from "@/lib/repository";
import type { ProductType } from "@/lib/products";
import styles from "./page.module.css";

const productTypes = ["cpu", "gpu", "ram", "disk"] as const satisfies readonly ProductType[];

const typeLabels: Record<ProductType, string> = {
  cpu: "Procesory",
  gpu: "Karty graficzne",
  ram: "Pamięć RAM",
  disk: "Dyski",
};

export default async function ProductListPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string | string[] }>;
}) {
  const { type: requestedType } = await searchParams;
  const selectedType = productTypes.find((type) => type === requestedType);
  const products = await getProducts({
    sort: "name",
    type: selectedType,
  });

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>PRODUKTY</p>
          <h1>Katalog produktów</h1>
        </div>
        <p className={styles.count}>
          {products.length} {products.length === 1 ? "produkt" : "produktów"}
        </p>
      </header>
      <form className={styles.filters} method="get">
        <label htmlFor="type">Typ produktu</label>
        <select id="type" name="type" defaultValue={selectedType ?? "all"}>
          <option value="all">Wszystkie typy</option>
          {productTypes.map((type) => (
            <option key={type} value={type}>
              {typeLabels[type]}
            </option>
          ))}
        </select>
        <button type="submit">Filtruj</button>
      </form>
      {products.length === 0 ? (
        <p className={styles.empty}>Brak produktów do wyświetlenia.</p>
      ) : (
        <ul className={styles.products}>
          {products.map((product) => (
            <li key={product.id} className={styles.product}>
              <div className={styles.image}>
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
              </div>

              <div className={styles.info}>
                <div className={styles.category}>
                  {product.type.toUpperCase()}
                </div>

                <h2>{product.name}</h2>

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

                  <span className={styles.arrow}>→</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
