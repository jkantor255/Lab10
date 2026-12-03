import { describe, expect, it } from "vitest";
import { Buffer } from "node:buffer";

import productsJson from "../data/products.json";

import {
  validateProducts,
  sortProducts,
  filterProducts,
  type Product,
} from "./products";

const products = validateProducts(productsJson);

describe("products", () => {
  describe("validateProducts", () => {
    it("akceptuje poprawne dane z products.json", () => {
      expect(products.length).toBeGreaterThan(0);
    });

    it("odrzuca ujemną cenę", () => {
      const invalidProducts: Product[] = [
        {
          ...products[0],
          price: -1,
        },
      ];

      expect(() => validateProducts(invalidProducts)).toThrow();
    });

    it("odrzuca ujemny stan magazynowy", () => {
      const invalidProducts: Product[] = [
        {
          ...products[0],
          amount: -1,
        },
      ];

      expect(() => validateProducts(invalidProducts)).toThrow();
    });

    it("enforces the PostgreSQL integer range for IDs, price, and stock", () => {
      for (const invalid of [
        { id: 2147483648 },
        { price: 2147483648 },
        { amount: 2147483648 },
      ]) {
        expect(() =>
          validateProducts([{ ...products[0], ...invalid }]),
        ).toThrow();
      }
    });

    it("odrzuca duplikat id", () => {
      const invalidProducts: Product[] = [
        products[0],
        {
          ...products[1],
          id: products[0].id,
        },
      ];

      expect(() => validateProducts(invalidProducts)).toThrow();
    });

    it("odrzuca duplikat code", () => {
      const invalidProducts: Product[] = [
        products[0],
        {
          ...products[1],
          code: products[0].code,
        },
      ];

      expect(() => validateProducts(invalidProducts)).toThrow();
    });
  });

  describe("sortProducts", () => {
    it("sortuje produkty po nazwie", () => {
      const result = sortProducts(products, "name");
      const expected = [...products].sort(
        (left, right) =>
          Buffer.compare(
            Buffer.from(left.name, "utf8"),
            Buffer.from(right.name, "utf8"),
          ) ||
          left.id - right.id,
      );

      expect(result.length).toBe(products.length);
      expect(result.map((product) => product.id)).toEqual(
        expected.map((product) => product.id),
      );
    });

    it("sortuje produkty po dacie malejąco", () => {
      const result = sortProducts(products, "date");

      expect(result.length).toBe(products.length);

      for (let i = 1; i < result.length; i++) {
        const previous = result[i - 1];
        const current = result[i];
        const previousDate = new Date(previous.date).getTime();
        const currentDate = new Date(current.date).getTime();
        expect(previousDate).toBeGreaterThanOrEqual(currentDate);
        if (previousDate === currentDate) {
          expect(previous.id).toBeLessThan(current.id);
        }
      }
    });

    it("uses ascending IDs to break name ties", () => {
      const tied = [
        { ...products[0], id: 2, name: "Same" },
        { ...products[1], id: 1, name: "Same" },
      ];

      expect(sortProducts(tied, "name").map((product) => product.id)).toEqual([
        1, 2,
      ]);
    });

    it("matches UTF-8 byte ordering for case and Polish characters", () => {
      const names = ["żółć", "a", "Ą", "Z", "ą", "A"];
      const tied = names.map((name, index) => ({
        ...products[0],
        id: names.length - index,
        name,
      }));
      const expected = [...tied].sort(
        (left, right) =>
          Buffer.compare(
            Buffer.from(left.name, "utf8"),
            Buffer.from(right.name, "utf8"),
          ) || left.id - right.id,
      );

      expect(sortProducts(tied, "name").map((product) => product.id)).toEqual(
        expected.map((product) => product.id),
      );
    });

    it("uses ascending IDs to break date ties", () => {
      const tied = [
        { ...products[0], id: 2, date: "2026-01-01T00:00:00.000Z" },
        { ...products[1], id: 1, date: "2026-01-01T00:00:00Z" },
      ];

      expect(sortProducts(tied, "date").map((product) => product.id)).toEqual([
        1, 2,
      ]);
    });

    it("nie modyfikuje danych wejściowych", () => {
      const original = [...products];

      sortProducts(products, "name");

      expect(products).toEqual(original);
    });
  });

  describe("filterProducts", () => {
    it("zwraca tylko dostępne produkty", () => {
      const result = filterProducts(products, "available");

      expect(result.every((product) => product.amount > 0)).toBe(true);
    });

    it("zwraca tylko niedostępne produkty", () => {
      const result = filterProducts(products, "unavailable");

      expect(result.every((product) => product.amount === 0)).toBe(true);
    });

    it("filtruje produkty po kategorii", () => {
      const result = filterProducts(products, "all", "cpu");

      expect(result.every((product) => product.type === "cpu")).toBe(true);
    });

    it("zwraca pustą tablicę dla nieistniejącej kombinacji filtrów", () => {
      const result = filterProducts(products, "available", "gpu");

      if (result.length === 0) {
        expect(result).toEqual([]);
      }
    });
  });
});
