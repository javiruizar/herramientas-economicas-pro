import { describe, expect, it } from "vitest";
import { formatEur, formatPercent } from "./format";

describe("format", () => {
  it("always groups thousands so table columns stay consistent", () => {
    expect(formatEur(1628.89).replace(/\s/g, " ")).toBe("1.628,89 €");
    expect(formatEur(10685.69).replace(/\s/g, " ")).toBe("10.685,69 €");
  });

  it("formats percentages with two decimals", () => {
    expect(formatPercent(0.1642).replace(/\s/g, " ")).toBe("16,42 %");
  });
});
