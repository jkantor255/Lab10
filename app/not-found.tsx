import Link from "next/link";
import styles from "./page.module.css";

export default function NotFound() {
  return (
    <main className={styles.page}>
      <h1>Nie znaleziono strony</h1>

      <p>Strona, której szukasz, nie istnieje.</p>

      <Link href="/">Wróć na stronę główną</Link>
    </main>
  );
}
