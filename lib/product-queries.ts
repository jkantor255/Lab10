import type { PrismaClient } from "./generated/prisma/client";
import {
  ProductSchema,
  type Product,
  type ProductType,
  type SortOrder,
  type Availability,
} from "./products";

type ProductReader = Pick<PrismaClient, "product">;

export async function getProducts(
  client: ProductReader,
  opts?: {
    sort?: SortOrder;
    availability?: Availability;
    type?: ProductType;
  },
): Promise<Product[]> {
  const availability = opts?.availability ?? "all";
  const where = {
    archivedAt: null,
    ...(opts?.type ? { category: { code: opts.type } } : {}),
    ...(availability === "available" ? { amount: { gt: 0 } } : {}),
    ...(availability === "unavailable" ? { amount: 0 } : {}),
  };
  const orderBy =
    opts?.sort === "date"
      ? [{ date: "desc" as const }, { id: "asc" as const }]
      : [{ nameSortKey: "asc" as const }, { id: "asc" as const }];

  const rows = await client.product.findMany({
    where,
    orderBy,
    include: { category: true },
  });

  return rows.map((product) =>
    ProductSchema.parse({
      id: product.id,
      code: product.code,
      name: product.name,
      type: product.category.code,
      price: product.price,
      amount: product.amount,
      description: product.description,
      date: product.date.toISOString(),
      image: product.image,
    }),
  );
}

export async function getProduct(
  client: ProductReader,
  id: number,
): Promise<Product | null> {
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) return null;

  const product = await client.product.findUnique({
    where: { id, archivedAt: null },
    include: { category: true },
  });

  if (product === null) return null;

  return ProductSchema.parse({
    id: product.id,
    code: product.code,
    name: product.name,
    type: product.category.code,
    price: product.price,
    amount: product.amount,
    description: product.description,
    date: product.date.toISOString(),
    image: product.image,
  });
}
