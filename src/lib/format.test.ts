import { describe, expect, it } from "vitest";
import { formatEur, formatIsoDate, formatPercent, formatRate } from "./format";

describe("format", () => {
  it("always groups thousands so table columns stay consistent", () => {
    expect(formatEur(1628.89).replace(/\s/g, " ")).toBe("1.628,89 €");
    expect(formatEur(10685.69).replace(/\s/g, " ")).toBe("10.685,69 €");
  });

  it("formats tax rates without trailing zeros", () => {
    expect(formatRate(0.19).replace(/\s/g, " ")).toBe("19 %");
    expect(formatRate(0.185).replace(/\s/g, " ")).toBe("18,5 %");
  });

  it("formats percentages with two decimals", () => {
    expect(formatPercent(0.1642).replace(/\s/g, " ")).toBe("16,42 %");
  });
});

describe("formatIsoDate", () => {
  it("writes the date in Spanish words", () => {
    expect(formatIsoDate("2026-09-10")).toBe("10 de septiembre de 2026");
  });
});
