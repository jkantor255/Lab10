import { Pool } from "pg";
import type { PoolClient } from "pg";
import { getLocalTestDatabaseUrl } from "./test-database-url";

const connectionString = getLocalTestDatabaseUrl();
const pool = new Pool({ connectionString, max: 1 });

async function explain(client: PoolClient) {
  const result = await client.query<{ "QUERY PLAN": string }>(`
    EXPLAIN (ANALYZE, BUFFERS)
    SELECT "id", "nameSortKey"
    FROM "ProductIndexFixture"
    WHERE "categoryId" = 3 AND "amount" > 0
    ORDER BY "nameSortKey" ASC, "id" ASC
  `);
  return result.rows.map((row) => row["QUERY PLAN"]).join("\n");
}

async function main() {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    await client.query(`
      CREATE TEMP TABLE "ProductIndexFixture" (
        "id" INTEGER PRIMARY KEY,
        "categoryId" INTEGER NOT NULL,
        "amount" INTEGER NOT NULL,
        "nameSortKey" TEXT COLLATE "C" NOT NULL
      ) ON COMMIT DROP
    `);
    await client.query(`
      INSERT INTO "ProductIndexFixture" ("id", "categoryId", "amount", "nameSortKey")
      SELECT
        n,
        (n % 4) + 1,
        CASE WHEN n % 7 = 0 THEN 0 ELSE (n % 40) + 1 END,
        'Product ' || lpad((100000 - n)::text, 6, '0')
      FROM generate_series(1, 100000) AS n
    `);
    await client.query('ANALYZE "ProductIndexFixture"');

    console.log("EXPLAIN before index (100,000 deterministic test rows):");
    console.log(await explain(client));

    await client.query(`
      CREATE INDEX "ProductIndexFixture_catalog_name_idx"
      ON "ProductIndexFixture" ("categoryId", "nameSortKey", "id")
    `);
    await client.query('ANALYZE "ProductIndexFixture"');

    console.log("\nEXPLAIN after category/name/id index:");
    console.log(await explain(client));
    console.log(
      "\nThe transaction is rolled back; the benchmark does not change persistent tables.",
    );
  } finally {
    await client.query("ROLLBACK");
    client.release();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
