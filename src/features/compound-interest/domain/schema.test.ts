import { describe, expect, it } from "vitest";
import { COMPOUND_INTEREST_DEFAULTS, compoundInterestFormSchema, toDomainInput } from "./schema";

const raw = (overrides: Record<string, string>) => ({
  ...Object.fromEntries(Object.entries(COMPOUND_INTEREST_DEFAULTS).map(([k, v]) => [k, String(v)])),
  ...overrides,
});

describe("compound interest term", () => {
  it.each([
    [{ term: "20", termUnit: "years" }, 240],
    [{ term: "18", termUnit: "months" }, 18],
  ])("passes %o to the domain as %i months", (overrides, months) => {
    const form = compoundInterestFormSchema.parse(raw(overrides));
    expect(toDomainInput(form).months).toBe(months);
  });

  it.each([
    [{ term: "101", termUnit: "years" }, "Máximo 100 años"],
    [{ term: "1201", termUnit: "months" }, "Máximo 1.200 meses (100 años)"],
    [{ term: "0", termUnit: "months" }, "Debe ser al menos 1"],
    [{ term: "1,5", termUnit: "years" }, "Debe ser un número entero"],
  ])("rejects %o", (overrides, message) => {
    const result = compoundInterestFormSchema.safeParse(raw(overrides));
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(message);
  });

  it("accepts the maximum in both units", () => {
    for (const overrides of [
      { term: "100", termUnit: "years" },
      { term: "1200", termUnit: "months" },
    ]) {
      expect(compoundInterestFormSchema.safeParse(raw(overrides)).success).toBe(true);
    }
  });
});
