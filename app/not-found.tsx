import Link from "next/link";
import styles from "./page.module.css";

export default function NotFound() {
  return (
    <main className={styles.page}>
      <h1>Nie znaleziono strony</h1>

      <p>Strona, której szukasz, nie istnieje.</p>

      <div>
        <Link href="/product-list">Wróć do katalogu</Link>
        {" · "}
        <Link href="/">Strona główna</Link>
      </div>
    </main>
  );
}
