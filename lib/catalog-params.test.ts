import { describe, expect, it } from "vitest";
import { parseCatalogParams, parseProductId } from "./catalog-params";

describe("parseCatalogParams", () => {
  it("parses combined filters", () => {
    expect(
      parseCatalogParams({
        type: "gpu",
        stock: "available",
        sort: "newest",
      }),
    ).toEqual({
      type: "gpu",
      stock: "available",
      sort: "date",
      skipped: [],
    });
  });

  it("uses defaults for invalid and repeated values while retaining valid filters", () => {
    const criteria = parseCatalogParams({
      type: ["gpu", "cpu"],
      stock: "available",
      sort: "unknown",
    });

    expect(criteria).toEqual({
      type: "all",
      stock: "available",
      sort: "name",
      skipped: ["type", "sort"],
    });
  });

  it("ignores unknown parameter names", () => {
    expect(parseCatalogParams({ unknown: "value" }).skipped).toEqual([]);
  });

  it("uses defaults when values are absent", () => {
    expect(parseCatalogParams({})).toEqual({
      type: "all",
      stock: "all",
      sort: "name",
      skipped: [],
    });
  });

  it("replaces empty values with defaults and reports them", () => {
    expect(
      parseCatalogParams({ type: "", stock: "", sort: "" }),
    ).toEqual({
      type: "all",
      stock: "all",
      sort: "name",
      skipped: ["type", "stock", "sort"],
    });
  });
});

describe("parseProductId", () => {
  it.each([
    "abc",
    "12abc",
    "0",
    "-1",
    "01",
    "2147483648",
    "9007199254740992",
    "1.5",
    "",
  ])(
    "rejects %s",
    (raw) => {
      expect(parseProductId(raw)).toBeNull();
    },
  );

  it("accepts IDs in the supported range", () => {
    expect(parseProductId("1")).toBe(1);
    expect(parseProductId("2147483647")).toBe(2147483647);
  });
});
