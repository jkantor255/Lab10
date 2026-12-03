import "dotenv/config";
import { Pool } from "pg";
import { getLocalTestDatabaseUrl } from "./test-database-url";

const connectionString = getLocalTestDatabaseUrl();

const pool = new Pool({
  connectionString,
  max: 4,
});

async function main() {
  const client = await pool.connect();

  let productId: number | undefined;
  let categoryId: number | undefined;

  try {
    await client.query("BEGIN");

    const existing = await client.query(
      `SELECT 1
       FROM "Category" WHERE "id" = 999 OR "code" = 'lab08test'
       UNION ALL
       SELECT 1
       FROM "Product" WHERE "id" = 2147483000 OR "code" = 'LAB08T0001'
       LIMIT 1`,
    );
    if (existing.rowCount) {
      throw new Error(
        "Reservation test fixture already exists; inspect shop_test before cleanup.",
      );
    }

    const category = await client.query(
      `INSERT INTO "Category" ("id", "code", "name")
       VALUES (999, 'lab08test', 'Lab 08 test')
       RETURNING "id"`,
    );

    categoryId = category.rows[0].id;

    const product = await client.query(
      `INSERT INTO "Product"
         ("id", "code", "name", "description", "image", "price",
          "amount", "date", "nameSortKey", "categoryId")
       VALUES
         (2147483000, 'LAB08T0001', 'Reservation test',
          'Temporary concurrency test product', '/test.png', 100,
          1, NOW(), 'reservation-test', $1)
       RETURNING "id"`,
      [categoryId],
    );

    productId = product.rows[0].id;

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  if (productId === undefined) {
    throw new Error("Could not prepare the test product.");
  }

  try {
    const reserve = async () => {
      const result = await pool.query(
        `UPDATE "Product"
         SET "amount" = "amount" - 1
         WHERE "id" = $1 AND "amount" >= 1
         RETURNING "amount"`,
        [productId],
      );

      return result.rowCount === 1;
    };

    const results = await Promise.all([reserve(), reserve()]);
    const successes = results.filter(Boolean).length;

    const final = await pool.query(
      `SELECT "amount" FROM "Product" WHERE "id" = $1`,
      [productId],
    );

    console.log("Reservation results:", results);
    console.log("Successful reservations:", successes);
    console.log("Remaining amount:", final.rows[0].amount);

    if (successes !== 1 || final.rows[0].amount !== 0) {
      throw new Error("Concurrency test failed.");
    }

    console.log("PASS: exactly one reservation succeeded.");
  } finally {
    const cleanup = await pool.connect();

    try {
      await cleanup.query("BEGIN");
      await cleanup.query(`DELETE FROM "Product" WHERE "id" = $1`, [productId]);

      if (categoryId !== undefined) {
        await cleanup.query(`DELETE FROM "Category" WHERE "id" = $1`, [
          categoryId,
        ]);
      }

      await cleanup.query("COMMIT");
    } catch (error) {
      await cleanup.query("ROLLBACK");
      throw error;
    } finally {
      cleanup.release();
    }
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
