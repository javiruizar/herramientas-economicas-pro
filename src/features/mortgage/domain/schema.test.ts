import { describe, expect, it } from "vitest";
import { MORTGAGE_DEFAULTS, mortgageFormSchema, toDomainInput } from "./schema";

const raw = (overrides: Record<string, string>) => ({
  ...Object.fromEntries(Object.entries(MORTGAGE_DEFAULTS).map(([k, v]) => [k, String(v)])),
  ...overrides,
});

describe("mortgage term", () => {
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
});

describe("partial prepayments", () => {
  const prepayment = (month: string, amount: string) => ({ month, amount, mode: "reduceTerm" });

  it("passes them to the domain", () => {
    const form = mortgageFormSchema.parse({
      ...raw({}),
      prepayments: [{ month: "12", amount: "10.000", mode: "reducePayment" }],
    });
    expect(toDomainInput(form).prepayments).toEqual([
      { month: 12, amount: 10_000, mode: "reducePayment" },
    ]);
  });

  it("defaults to none", () => {
    expect(toDomainInput(mortgageFormSchema.parse(raw({}))).prepayments).toEqual([]);
  });

  it.each([
    [
      prepayment("360", "1000"),
      ["prepayments", 0, "month"],
      "Debe ser anterior a la última cuota (la 360)",
    ],
    [prepayment("0", "1000"), ["prepayments", 0, "month"], "Debe ser al menos 1"],
    [prepayment("12", "0"), ["prepayments", 0, "amount"], "Debe ser mayor que 0"],
    [
      prepayment("12", "300000"),
      ["prepayments", 0, "amount"],
      "No puede superar el importe del préstamo",
    ],
  ])("rejects %o", (p, path, message) => {
    const result = mortgageFormSchema.safeParse({ ...raw({}), prepayments: [p] });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(path);
    expect(result.error?.issues[0]?.message).toBe(message);
  });
});
