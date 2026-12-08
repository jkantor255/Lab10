import { test, expect } from "@playwright/test";
import { createHmac, randomUUID } from "node:crypto";
import { Pool } from "pg";

const connectionString =
  "postgresql://shop:shoppass@127.0.0.1:5433/shop_test?schema=public";
const secret =
  "playwright-test-secret-that-is-at-least-32-characters";

function signedSessionCookie(token: string): string {
  const signature = createHmac("sha256", secret)
    .update(token)
    .digest("base64");
  return `${token}.${signature}`;
}

test("koszyk odmawia działania bez sesji", async ({ page }) => {
  await page.goto("/basket");
  await expect(
    page.getByText("Zaloguj się przez GitHuba, aby zobaczyć swoje konto i koszyk."),
  ).toBeVisible();
});

test("dodaje, zmienia ilość i usuwa pozycję koszyka", async ({ page }) => {
  const pool = new Pool({ connectionString });
  const userId = `playwright-cart-${randomUUID()}`;
  const sessionToken = randomUUID();

  try {
    await pool.query(
      `INSERT INTO "User"
        ("id", "name", "email", "emailVerified", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, FALSE, NOW(), NOW())`,
      [userId, "Playwright Test", `${userId}@example.test`],
    );
    await pool.query(
      `INSERT INTO "Session"
        ("id", "userId", "token", "expiresAt", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, NOW() + INTERVAL '1 hour', NOW(), NOW())`,
      [randomUUID(), userId, sessionToken],
    );

    await page.context().addCookies([
      {
        name: "better-auth.session_token",
        value: signedSessionCookie(sessionToken),
        domain: "127.0.0.1",
        path: "/",
        httpOnly: true,
        sameSite: "Lax",
      },
    ]);

    await page.goto("/product-list/1");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.getByRole("button", { name: "Dodaj do koszyka" }).click();
    const addStatus = page.locator('[role="status"]');
    await expect(addStatus).toBeVisible();
    await expect(addStatus).toContainText("Dodano do koszyka.");

    await page.goto("/basket");
    await expect(page.getByRole("region", { name: "Pozycje koszyka" })).toBeVisible();

    const quantity = page.getByLabel("Ilość");
    await quantity.fill("2");
    await quantity.press("Tab");
    await expect(page.getByText("Zapisywanie…")).toBeVisible();
    await expect(page.getByText("Razem:", { exact: false })).toBeVisible();

    await page.getByRole("button", { name: "Usuń" }).click();
    await expect(
      page.getByText("Koszyk jest pusty.", { exact: false }),
    ).toBeVisible();
  } finally {
    await pool.query(`DELETE FROM "User" WHERE "id" = $1`, [userId]);
    await pool.end();
  }
});
