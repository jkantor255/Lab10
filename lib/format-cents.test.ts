import { describe, expect, it } from "vitest";
import { formatCents } from "./format-cents";

describe("formatCents", () => {
  it("formats grosze as Polish currency without losing integer precision", () => {
    expect(formatCents(BigInt(123456))).toBe("1\u00a0234,56\u00a0zł");
    expect(formatCents(BigInt(5))).toBe("0,05\u00a0zł");
  });

  it("preserves the sign for negative values", () => {
    expect(formatCents(BigInt(-5))).toBe("-0,05\u00a0zł");
  });
});
