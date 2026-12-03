import Link from "next/link";
import type { Availability, ProductType } from "@/lib/products";
import styles from "@/app/product-list/page.module.css";

const TYPES = ["all", "cpu", "gpu", "ram", "disk"] as const;
const STOCKS = ["all", "available", "unavailable"] as const;

const TYPE_LABELS: Record<(typeof TYPES)[number], string> = {
  all: "Wszystkie typy",
  cpu: "Procesory",
  gpu: "Karty graficzne",
  ram: "Pamięć RAM",
  disk: "Dyski",
};

const STOCK_LABELS: Record<Availability, string> = {
  all: "Wszystkie",
  available: "Dostępne",
  unavailable: "Niedostępne",
};

export default function CatalogControls({
  type,
  stock,
  sort,
}: {
  type: ProductType | "all";
  stock: Availability;
  sort: "name" | "newest";
}) {
  return (
    <form
      className={`${styles.filters} items-end`}
      method="get"
      action="/product-list"
      aria-label="Filtry katalogu"
    >
      <label>
        Typ produktu
        <select id="type" name="type" defaultValue={type}>
          {TYPES.map((value) => (
            <option key={value} value={value}>
              {TYPE_LABELS[value]}
            </option>
          ))}
        </select>
      </label>

      <label>
        Dostępność
        <select id="stock" name="stock" defaultValue={stock}>
          {STOCKS.map((value) => (
            <option key={value} value={value}>
              {STOCK_LABELS[value]}
            </option>
          ))}
        </select>
      </label>

      <label>
        Sortowanie
        <select id="sort" name="sort" defaultValue={sort}>
          <option value="name">Nazwa</option>
          <option value="newest">Najnowsze</option>
        </select>
      </label>

      <button type="submit">Filtruj</button>
      <Link href="/product-list">Wyczyść</Link>
    </form>
  );
}
