import { afterEach, describe, expect, it, vi } from "vitest";
import { getProduct } from "@/lib/repository";
import ProductSlot, { generateMetadata } from "./page";

vi.mock("@/lib/repository", () => ({
  getProduct: vi.fn(),
}));
vi.mock("@/app/components/add-to-cart", () => ({
  AddToCartButton: () => null,
}));
vi.mock("next/server", () => ({
  connection: vi.fn(),
}));

const mockGetProduct = vi.mocked(getProduct);

afterEach(() => {
  vi.resetAllMocks();
});

describe("product detail route", () => {
  it("propagates repository failures while rendering details", async () => {
    const failure = new Error("repository unavailable");
    mockGetProduct.mockRejectedValue(failure);

    await expect(
      ProductSlot({ params: Promise.resolve({ id: "1" }) }),
    ).rejects.toBe(failure);
  });

  it("propagates repository failures while generating metadata", async () => {
    const failure = new Error("repository unavailable");
    mockGetProduct.mockRejectedValue(failure);

    await expect(
      generateMetadata({ params: Promise.resolve({ id: "1" }) }),
    ).rejects.toBe(failure);
  });

  it("uses notFound for invalid IDs and missing products", async () => {
    await expect(
      ProductSlot({ params: Promise.resolve({ id: "12abc" }) }),
    ).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
    expect(mockGetProduct).not.toHaveBeenCalled();

    mockGetProduct.mockResolvedValue(null);
    await expect(
      ProductSlot({ params: Promise.resolve({ id: "2147483647" }) }),
    ).rejects.toThrow("NEXT_HTTP_ERROR_FALLBACK;404");
  });
});
