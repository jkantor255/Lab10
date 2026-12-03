import Link from "next/link";
import styles from "@/app/product-list/page.module.css";

export default function ProductSlotNotFound() {
  return (
    <main className={styles.page}>
      <h1>Produkt nie istnieje</h1>
      <p>Nie znaleziono produktu o podanym identyfikatorze.</p>
      <Link href="/product-list" className={styles.backLink}>
        Wróć do katalogu
      </Link>
    </main>
  );
}
