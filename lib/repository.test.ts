import { describe, expect, it, vi } from "vitest";
import { getProduct, getProducts } from "./product-queries";
import { prisma } from "@/lib/db";
import productsJson from "@/data/products.json";
import { validateProducts } from "./products";

vi.mock("@/lib/db", () => ({
  prisma: {
    product: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
  },
}));

const findMany = vi.mocked(prisma.product.findMany);
const findUnique = vi.mocked(prisma.product.findUnique);
const products = validateProducts(productsJson);

function rowFor(index: number) {
  const product = products[index];
  const categories = {
    cpu: { id: 1, code: "cpu", name: "Procesory" },
    gpu: { id: 2, code: "gpu", name: "Karty graficzne" },
    ram: { id: 3, code: "ram", name: "Pamięć RAM" },
    disk: { id: 4, code: "disk", name: "Dyski" },
  } as const;

  return {
    id: product.id,
    code: product.code,
    name: product.name,
    description: product.description,
    image: product.image,
    price: product.price,
    amount: product.amount,
    date: new Date(product.date),
    nameSortKey: product.name,
    categoryId: categories[product.type].id,
    archivedAt: null,
    category: categories[product.type],
  };
}

describe("repository", () => {
  it("queries the database using the selected filters and stable sort", async () => {
    const row = rowFor(0);
    findMany.mockResolvedValue([row]);

    await expect(
      getProducts(prisma, {
        sort: "date",
        availability: "available",
        type: "cpu",
      }),
    ).resolves.toEqual([
      {
        ...products[0],
        date: row.date.toISOString(),
      },
    ]);

    expect(findMany).toHaveBeenCalledWith({
      where: {
        archivedAt: null,
        category: { code: "cpu" },
        amount: { gt: 0 },
      },
      orderBy: [{ date: "desc" }, { id: "asc" }],
      include: { category: true },
    });
  });

  it("uses the database's stable name order by default", async () => {
    findMany.mockResolvedValue([]);

    await expect(getProducts(prisma)).resolves.toEqual([]);

    expect(findMany).toHaveBeenCalledWith({
      where: { archivedAt: null },
      orderBy: [{ nameSortKey: "asc" }, { id: "asc" }],
      include: { category: true },
    });
  });

  it("returns null for invalid IDs without querying the database", async () => {
    await expect(getProduct(prisma, 0)).resolves.toBeNull();
    await expect(getProduct(prisma, 1.5)).resolves.toBeNull();
    await expect(getProduct(prisma, 2147483648)).resolves.toBeNull();

    expect(findUnique).not.toHaveBeenCalled();
  });

  it("returns null for a valid ID that does not exist in the database", async () => {
    findUnique.mockResolvedValue(null);

    await expect(getProduct(prisma, 2147483647)).resolves.toBeNull();
    expect(findUnique).toHaveBeenCalledWith({
      where: { id: 2147483647, archivedAt: null },
      include: { category: true },
    });
  });

  it("maps product and category fields from the database", async () => {
    const row = rowFor(0);
    findUnique.mockResolvedValue(row);

    await expect(getProduct(prisma, row.id)).resolves.toEqual({
      ...products[0],
      date: row.date.toISOString(),
    });

    expect(findUnique).toHaveBeenCalledWith({
      where: { id: row.id, archivedAt: null },
      include: { category: true },
    });
  });
});
