import "server-only";

import { prisma } from "@/lib/db";
import {
  getProduct as queryProduct,
  getProducts as queryProducts,
} from "./product-queries";
import type {
  Product,
  ProductType,
  SortOrder,
  Availability,
} from "./products";

export async function getProducts(opts?: {
  sort?: SortOrder;
  availability?: Availability;
  type?: ProductType;
}): Promise<Product[]> {
  return queryProducts(prisma, opts);
}

export async function getProduct(id: number): Promise<Product | null> {
  return queryProduct(prisma, id);
}
