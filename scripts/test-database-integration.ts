import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../lib/generated/prisma/client";
import {
  getProductNameSortKey,
  sortProducts,
  type Product,
} from "../lib/products";
import { getProduct, getProducts } from "../lib/product-queries";
import { getLocalTestDatabaseUrl } from "./test-database-url";

const connectionString = getLocalTestDatabaseUrl();
process.env.DATABASE_URL = connectionString;

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});
const pool = new Pool({ connectionString, max: 2 });
const firstId = 2147483001;
const fixtureProducts: Product[] = [
  {
    id: firstId,
    code: "LAB08T0001",
    name: "Alpha",
    type: "cpu",
    price: 2500,
    amount: 5,
    description: "Integration fixture",
    date: "2026-01-02T03:04:05.123Z",
    image: "/images/products/cpu.webp",
  },
  {
    id: firstId + 1,
    code: "LAB08T0002",
    name: "alpha",
    type: "cpu",
    price: 2600,
    amount: 0,
    description: "Integration fixture",
    date: "2026-01-02T03:04:05.123Z",
    image: "/images/products/cpu.webp",
  },
  {
    id: firstId + 2,
    code: "LAB08T0003",
    name: "Ąlfa",
    type: "cpu",
    price: 2700,
    amount: 2,
    description: "Integration fixture",
    date: "2026-01-02T03:04:05.123Z",
    image: "/images/products/cpu.webp",
  },
  {
    id: firstId + 3,
    code: "LAB08T0004",
    name: "Żółć",
    type: "cpu",
    price: 2800,
    amount: 4,
    description: "Integration fixture",
    date: "2026-01-03T03:04:05.987Z",
    image: "/images/products/cpu.webp",
  },
  {
    id: firstId + 4,
    code: "LAB08T0005",
    name: "Tie",
    type: "cpu",
    price: 2900,
    amount: 1,
    description: "Integration fixture",
    date: "2026-01-04T03:04:05.000Z",
    image: "/images/products/cpu.webp",
  },
  {
    id: firstId + 5,
    code: "LAB08T0006",
    name: "Tie",
    type: "cpu",
    price: 3000,
    amount: 3,
    description: "Integration fixture",
    date: "2026-01-04T03:04:05.000Z",
    image: "/images/products/cpu.webp",
  },
];
const reservedIds = [
  ...fixtureProducts.map((product) => product.id),
  2147483010,
  2147483011,
  2147483012,
  2147483013,
  2147483014,
];
const testUserId = "lab08-integration-test-user";
const testOrderNumber = "LAB08-INTEGRATION-TEST";

function assertEqual<T>(actual: T, expected: T, label: string) {
  if (Array.isArray(actual) && Array.isArray(expected)) {
    if (
      actual.length !== expected.length ||
      actual.some((value, index) => !Object.is(value, expected[index]))
    ) {
      throw new Error(`${label} mismatch: ${actual.join(", ")}`);
    }
    return;
  }

  if (!Object.is(actual, expected)) {
    throw new Error(`${label} mismatch.`);
  }
}

function hasPostgresCode(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code
  );
}

async function expectConstraint(
  label: string,
  sql: string,
  values: (string | number | Date)[],
  expectedCode: string,
) {
  try {
    await pool.query(sql, values);
  } catch (error) {
    if (hasPostgresCode(error, expectedCode)) return;
    throw new Error(`${label} failed with an unexpected database error.`);
  }

  throw new Error(`${label} was not rejected by the database.`);
}

const insertProductSql = `
  INSERT INTO "Product"
    ("id", "code", "name", "description", "image", "price",
     "amount", "date", "nameSortKey", "categoryId")
  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
`;

function productInsertValues(
  id: number,
  code: string,
  price: number,
  amount: number,
  categoryId: number,
) {
  return [
    id,
    code,
    "Database constraint fixture",
    "Integration test",
    "/images/products/cpu.webp",
    price,
    amount,
    new Date("2026-01-01T00:00:00.123Z"),
    "Database constraint fixture",
    categoryId,
  ];
}

async function main() {
  let userCreated = false;
  let orderCreated = false;
  let productsCreated = false;

  try {
    const category = await prisma.category.findUnique({
      where: { code: "cpu" },
    });
    if (!category) throw new Error("Run the seed before database integration tests.");

    const existingProducts = await prisma.product.count({
      where: { id: { in: reservedIds } },
    });
    const existingUser = await prisma.user.findUnique({
      where: { id: testUserId },
    });
    const existingOrder = await prisma.order.findUnique({
      where: { orderNumber: testOrderNumber },
    });
    if (existingProducts || existingUser || existingOrder) {
      throw new Error(
        "Reserved integration-test data already exists; inspect shop_test before cleanup.",
      );
    }

    await prisma.product.createMany({
      data: fixtureProducts.map((product) => ({
        id: product.id,
        code: product.code,
        name: product.name,
        description: product.description,
        image: product.image,
        price: product.price,
        amount: product.amount,
        date: new Date(product.date),
        nameSortKey: getProductNameSortKey(product.name),
        categoryId: category.id,
      })),
    });
    productsCreated = true;

    const fixtureIds = new Set(fixtureProducts.map((product) => product.id));
    for (const sort of ["name", "date"] as const) {
      const actual = (await getProducts(prisma, {
        type: "cpu",
        availability: "available",
        sort,
      })).filter((product) => fixtureIds.has(product.id));
      const expected = sortProducts(
        fixtureProducts.filter((product) => product.amount > 0),
        sort,
      );
      assertEqual(
        actual.map((product) => product.id),
        expected.map((product) => product.id),
        `${sort} order with category and availability`,
      );
    }

    const unavailable = (await getProducts(prisma, {
      type: "cpu",
      availability: "unavailable",
    })).filter((product) => fixtureIds.has(product.id));
    assertEqual(unavailable.map((product) => product.id), [firstId + 1], "zero stock filter");

    const detail = await getProduct(prisma, firstId);
    assertEqual(detail?.date, fixtureProducts[0].date, "timestamp milliseconds");
    if (await getProduct(prisma, 2147483647)) {
      throw new Error("An unknown product ID should return null.");
    }

    await expectConstraint(
      "positive product ID CHECK",
      insertProductSql,
      productInsertValues(0, "LAB08T0000", 1, 1, category.id),
      "23514",
    );
    await expectConstraint(
      "nonnegative price CHECK",
      insertProductSql,
      productInsertValues(2147483010, "LAB08T0010", -1, 1, category.id),
      "23514",
    );
    await expectConstraint(
      "nonnegative amount CHECK",
      insertProductSql,
      productInsertValues(2147483011, "LAB08T0011", 1, -1, category.id),
      "23514",
    );
    await expectConstraint(
      "unique product code",
      insertProductSql,
      productInsertValues(
        2147483012,
        fixtureProducts[0].code,
        1,
        1,
        category.id,
      ),
      "23505",
    );
    await expectConstraint(
      "product category foreign key",
      insertProductSql,
      productInsertValues(2147483013, "LAB08T0013", 1, 1, 2147483000),
      "23503",
    );
    await expectConstraint(
      "ten-character ASCII product code CHECK",
      insertProductSql,
      productInsertValues(2147483014, "bad-code", 1, 1, category.id),
      "23514",
    );

    await prisma.user.create({
      data: {
        id: testUserId,
        name: "Integration test",
        email: "lab08-integration@example.test",
        emailVerified: false,
      },
    });
    userCreated = true;
    const cart = await prisma.cart.create({
      data: {
        userId: testUserId,
        items: {
          create: {
            productId: firstId,
            quantity: 1,
          },
        },
      },
      include: { items: true },
    });

    await expectConstraint(
      "CartItem quantity CHECK",
      `INSERT INTO "CartItem" ("id", "cartId", "productId", "quantity", "createdAt", "updatedAt")
       VALUES ('lab08-invalid-quantity', $1, $2, 100, NOW(), NOW())`,
      [cart.id, firstId + 2],
      "23514",
    );
    await expectConstraint(
      "CartItem cart/product uniqueness",
      `INSERT INTO "CartItem" ("id", "cartId", "productId", "quantity", "createdAt", "updatedAt")
       VALUES ('lab08-duplicate-cart-item', $1, $2, 1, NOW(), NOW())`,
      [cart.id, firstId],
      "23505",
    );

    const order = await prisma.order.create({
      data: {
        orderNumber: testOrderNumber,
        userId: testUserId,
        totalAmount: BigInt(2500),
        items: {
          create: {
            productId: firstId,
            productName: fixtureProducts[0].name,
            productCode: fixtureProducts[0].code,
            quantity: 1,
            unitPrice: BigInt(2500),
            lineTotal: BigInt(2500),
          },
        },
      },
    });
    orderCreated = true;

    const insertOrderItemSql = `
      INSERT INTO "OrderItem"
        ("id", "orderId", "productId", "productName", "productCode",
         "quantity", "unitPrice", "lineTotal")
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `;
    await expectConstraint(
      "positive order-item quantity CHECK",
      insertOrderItemSql,
      [
        "lab08-invalid-order-quantity",
        order.id,
        firstId,
        "Invalid quantity",
        fixtureProducts[0].code,
        0,
        100,
        0,
      ],
      "23514",
    );
    await expectConstraint(
      "nonnegative order-item unit-price CHECK",
      insertOrderItemSql,
      [
        "lab08-invalid-order-price",
        order.id,
        firstId,
        "Invalid price",
        fixtureProducts[0].code,
        1,
        -1,
        -1,
      ],
      "23514",
    );

    const savedSnapshot = await prisma.orderItem.findFirstOrThrow({
      where: { orderId: order.id },
    });
    await prisma.product.update({
      where: { id: firstId },
      data: { price: 9999 },
    });
    const unchangedSnapshot = await prisma.orderItem.findUniqueOrThrow({
      where: { id: savedSnapshot.id },
    });
    assertEqual(
      unchangedSnapshot.unitPrice,
      BigInt(2500),
      "order price snapshot",
    );
    assertEqual(unchangedSnapshot.productName, "Alpha", "order name snapshot");
    assertEqual(unchangedSnapshot.productCode, "LAB08T0001", "order code snapshot");

    console.log("PASS: filtered repository queries match UTF-8 byte sorting.");
    console.log("PASS: date precision, zero stock, and missing IDs are preserved.");
    console.log("PASS: PostgreSQL CHECK, UNIQUE, and foreign-key constraints reject invalid writes.");
    console.log("PASS: cart limits/uniqueness and order-item snapshots are enforced.");
  } finally {
    try {
      if (orderCreated) {
        await prisma.order.deleteMany({
          where: { orderNumber: testOrderNumber },
        });
      }
      if (userCreated) {
        await prisma.user.deleteMany({ where: { id: testUserId } });
      }
      if (productsCreated) {
        await prisma.product.deleteMany({
          where: { id: { in: reservedIds } },
        });
      }
    } finally {
      await Promise.all([pool.end(), prisma.$disconnect()]);
    }
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
