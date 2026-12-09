import { describe, expect, it } from "vitest";
import {
  describeTerm,
  MORTGAGE_DEFAULTS,
  mortgageFormSchema,
  termInMonths,
  toDomainInput,
} from "./schema";

const raw = (overrides: Record<string, string>) => ({
  ...Object.fromEntries(Object.entries(MORTGAGE_DEFAULTS).map(([k, v]) => [k, String(v)])),
  ...overrides,
});

describe("mortgage term", () => {
  it.each([
    [{ term: 30, termUnit: "years" as const }, 360],
    [{ term: 306, termUnit: "months" as const }, 306],
  ])("converts %o to %i months", (term, months) => {
    expect(termInMonths(term)).toBe(months);
  });

  it("passes the term in months to the domain", () => {
    const form = mortgageFormSchema.parse(raw({ term: "306", termUnit: "months" }));
    expect(toDomainInput(form).months).toBe(306);
  });

  it.each([
    [{ term: "41", termUnit: "years" }, "Máximo 40 años"],
    [{ term: "481", termUnit: "months" }, "Máximo 480 meses (40 años)"],
    [{ term: "0", termUnit: "months" }, "Debe ser al menos 1"],
    [{ term: "12,5", termUnit: "months" }, "Debe ser un número entero"],
  ])("rejects %o", (overrides, message) => {
    const result = mortgageFormSchema.safeParse(raw(overrides));
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(message);
  });

  it("accepts the maximum in both units", () => {
    expect(mortgageFormSchema.safeParse(raw({ term: "40", termUnit: "years" })).success).toBe(true);
    expect(mortgageFormSchema.safeParse(raw({ term: "480", termUnit: "months" })).success).toBe(
      true,
    );
  });

  it("requires the fixed stage of a mixed loan to be shorter than the term", () => {
    const result = mortgageFormSchema.safeParse(
      raw({ rateType: "mixed", fixedYears: "10", term: "120", termUnit: "months" }),
    );
    expect(result.error?.issues[0]?.path).toEqual(["fixedYears"]);
  });

  it.each([
    [360, "30 años"],
    [12, "1 año"],
    [306, "25 años y 6 meses"],
    [13, "1 año y 1 mes"],
    [7, "7 meses"],
  ])("describes %i months as %s", (months, text) => {
    expect(describeTerm(months)).toBe(text);
  });
});
