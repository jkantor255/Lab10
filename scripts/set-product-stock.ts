import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";

function parseInteger(value: string | undefined, label: string, max: number) {
  if (!value || !/^(0|[1-9]\d*)$/.test(value)) {
    throw new Error(`${label} must be a non-negative decimal integer.`);
  }

  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed > max) {
    throw new Error(`${label} must not exceed ${max}.`);
  }

  return parsed;
}

function getLocalShopUrl() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Set DATABASE_URL before updating product stock.");
  }

  const url = new URL(connectionString);
  const localHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);
  if (
    url.protocol !== "postgresql:" ||
    !localHosts.has(url.hostname.toLowerCase()) ||
    decodeURIComponent(url.pathname) !== "/shop"
  ) {
    throw new Error(
      "Safety check failed: stock updates are restricted to the local shop database.",
    );
  }

  return connectionString;
}

async function main() {
  const [rawId, rawAmount, ...extraArgs] = process.argv.slice(2);
  if (!rawId || !rawAmount || extraArgs.length > 0) {
    throw new Error(
      "Usage: npm run db:set-stock -- <product-id> <amount>",
    );
  }

  const id = parseInteger(rawId, "Product ID", 2147483647);
  const amount = parseInteger(rawAmount, "Amount", 2147483647);
  if (id === 0) throw new Error("Product ID must be greater than zero.");

  const connectionString = getLocalShopUrl();
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  try {
    const product = await prisma.product.update({
      where: { id },
      data: { amount },
      select: { id: true, name: true, amount: true },
    });

    console.log(
      `Updated product ${product.id} (${product.name}) stock to ${product.amount}.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
