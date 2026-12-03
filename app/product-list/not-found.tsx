import Link from "next/link";
import styles from "./page.module.css";

export default function ProductListNotFound() {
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
