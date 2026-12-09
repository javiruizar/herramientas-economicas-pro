import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { lowIncomeDeduction } from "./annual-tax";
import { earnedIncomeReduction } from "./earned-income";
import { calculateNetSalary, UnsupportedYearError } from "./net-salary";
import { STATE_INCOME_TAX_2026 } from "./params/2026/state-income-tax";
import { MADRID_2026 } from "./params/2026/regions/madrid";
import { listRegions } from "./params";
import { personalFamilyMinimum } from "./personal-family-minimum";
import type { NetSalaryInput } from "./types";

/**
 * Expected values are worked out by hand following the AEAT 2026 withholding algorithm and the
 * official scales; the derivation is written next to each case so it can be checked.
 */
const single30k: NetSalaryInput = {
  year: 2026,
  region: "madrid",
  grossAnnual: 30_000,
  payments: 14,
  age: 35,
  contractType: "indefinite",
  familySituation: 3,
  children: [],
  ascendants: [],
  disability: "none",
  reducedMobility: false,
};

describe("social security", () => {
  it("charges 6,50 % (4,70 + 1,55 + 0,10 + 0,15) on an indefinite contract", () => {
    const { socialSecurity } = calculateNetSalary(single30k);
    expect(socialSecurity.monthlyBase).toBeCloseTo(2_500, 8);
    expect(socialSecurity.total).toBeCloseTo(1_950, 8);
    expect(socialSecurity.solidarity).toBe(0);
  });

  it("charges 1,60 % unemployment on temporary contracts", () => {
    const { socialSecurity } = calculateNetSalary({ ...single30k, contractType: "temporary" });
    expect(socialSecurity.unemployment).toBeCloseTo(480, 8);
    expect(socialSecurity.total).toBeCloseTo(1_965, 8);
  });

  it("caps the base at 5.101,20 €/month and adds the solidarity contribution above it", () => {
    const { socialSecurity } = calculateNetSalary({ ...single30k, grossAnnual: 100_000 });
    expect(socialSecurity.monthlyBase).toBe(5_101.2);
    // 61.214,40 € × 6,50 % = 3.978,936 €
    // Solidarity per month: 510,12×0,19 % + 2.040,48×0,21 % + 681,5333×0,24 % = 6,889916 €
    expect(socialSecurity.solidarity).toBeCloseTo(6.889916 * 12, 3);
    expect(socialSecurity.total).toBeCloseTo(3_978.936 + 6.889916 * 12, 3);
  });
});

describe("withholding (AEAT 2026 algorithm)", () => {
  it("single, 30.000 €, no descendants -> 16,42 %", () => {
    // RNT = 30.000 - 1.950 = 28.050; red. art. 20 = 0; base = 28.050 - 2.000 = 26.050
    // cuota1 = 4.225,50 + 5.850 × 30 % = 5.980,50; cuota2 = 5.550 × 19 % = 1.054,50
    // cuota = 4.926 -> tipo = 16,42 %; importe = 4.926,00
    const { withholding } = calculateNetSalary(single30k);
    expect(withholding.base).toBeCloseTo(26_050, 8);
    expect(withholding.minimum.total).toBe(5_550);
    expect(withholding.quota).toBeCloseTo(4_926, 8);
    expect(withholding.rate).toBeCloseTo(0.1642, 10);
    expect(withholding.amount).toBe(4_926);
  });

  it("explains the quota bracket by bracket", () => {
    const { withholding } = calculateNetSalary(single30k);
    expect(withholding.quotaOnBase?.brackets.map((b) => [b.amount, b.rate, b.tax])).toEqual([
      [12_450, 0.19, 2_365.5],
      [7_750, 0.24, 1_860],
      [5_850, 0.3, 1_755],
    ]);
    expect(withholding.quotaOnBase?.total).toBeCloseTo(5_980.5, 8);
    expect(withholding.quotaOnMinimum?.brackets.map((b) => [b.amount, b.rate])).toEqual([
      [5_550, 0.19],
    ]);
    expect(withholding.quotaOnMinimum?.total).toBeCloseTo(1_054.5, 8);
    expect(withholding.limitApplied).toBe(false);
  });

  it("is exempt below the art. 81 RIRPF limit", () => {
    const { withholding } = calculateNetSalary({ ...single30k, grossAnnual: 15_000 });
    expect(withholding.exempt).toBe(true);
    expect(withholding.rate).toBe(0);
  });

  it("applies the 43 % limit just above the exemption threshold", () => {
    // 16.000 €: RNT = 14.960; red. = 7.302 - 1,75 × 108 = 7.113; base = 5.847
    // cuota = 1.110,93 - 1.054,50 = 56,43 > límite (16.000 - 15.876) × 43 % = 53,32
    // tipo = 53,32 / 16.000 = 0,33325 % -> 0,33 %
    const { withholding } = calculateNetSalary({ ...single30k, grossAnnual: 16_000 });
    expect(withholding.earned.reduction).toBe(7_113);
    expect(withholding.quotaBeforeLimit).toBeCloseTo(56.43, 8);
    expect(withholding.limitApplied).toBe(true);
    expect(withholding.quota).toBeCloseTo(53.32, 8);
    expect(withholding.rate).toBeCloseTo(0.0033, 10);
    expect(withholding.amount).toBe(52.8);
  });

  it("married (situation 2) with two children (5 and 1 years) earning 40.000 € -> 15,48 %", () => {
    // base = 40.000 - 2.600 - 2.000 = 35.400
    // mínimo = 5.550 + 2.400 + (2.700 + 2.800) = 13.450
    // cuota = (8.725,50 + 200 × 37 %) - (2.365,50 + 1.000 × 24 %) = 8.799,50 - 2.605,50 = 6.194
    const { withholding } = calculateNetSalary({
      ...single30k,
      grossAnnual: 40_000,
      familySituation: 2,
      children: [
        { age: 1, disability: "none", reducedMobility: false, shared: false },
        { age: 5, disability: "none", reducedMobility: false, shared: false },
      ],
    });
    expect(withholding.minimum.total).toBe(13_450);
    expect(withholding.quota).toBeCloseTo(6_194, 8);
    expect(withholding.rate).toBeCloseTo(0.1548, 10);
  });

  it("applies the 600 € reduction with more than two descendants", () => {
    const child = { age: 10, disability: "none" as const, reducedMobility: false, shared: false };
    const { withholding } = calculateNetSalary({ ...single30k, children: [child, child, child] });
    expect(withholding.otherReductions).toBe(600);
  });

  it("enforces a 2 % minimum on contracts shorter than a year", () => {
    const { withholding } = calculateNetSalary({
      ...single30k,
      grossAnnual: 16_000,
      contractType: "shortTemporary",
    });
    expect(withholding.rate).toBe(0.02);
  });

  it("does not depend on the region", () => {
    const madrid = calculateNetSalary(single30k);
    const other = calculateNetSalary({ ...single30k, region: "galicia" });
    expect(other.withholding).toEqual(madrid.withholding);
    expect(other.annualTax).toBeNull();
  });
});

describe("annual tax estimate (state + Comunidad de Madrid)", () => {
  it("single, 30.000 €", () => {
    // Base liquidable = 26.050
    // Estatal: 2.112,75 + 5.850 × 15 % = 2.990,25 - 5.550 × 9,5 % (527,25) = 2.463
    // Madrid: 1.739,53 + 7.045,37 × 12,8 % = 2.641,33736 - 5.956,65 × 8,5 % (506,31525) = 2.135,02211
    // (uses the cumulative quota published in the law's table, not the sum of brackets)
    const { annualTax, taxReturnBalance } = calculateNetSalary(single30k);
    expect(annualTax?.taxableBase).toBeCloseTo(26_050, 8);
    expect(annualTax?.stateQuota).toBeCloseTo(2_463, 6);
    expect(annualTax?.regionalQuota).toBeCloseTo(2_135.02211, 4);
    expect(annualTax?.lowIncomeDeduction).toBe(0);
    expect(taxReturnBalance).toBeCloseTo(2_463 + 2_135.02211 - 4_926, 4);
  });

  it("applies the D.A. 61ª deduction limited by the quota", () => {
    const { annualTax } = calculateNetSalary({ ...single30k, grossAnnual: 18_000 });
    const expected = 590.89 - 0.2 * (18_000 - 17_094);
    const quotas = (annualTax?.stateQuota ?? 0) + (annualTax?.regionalQuota ?? 0);
    expect(annualTax?.lowIncomeDeduction).toBeCloseTo(Math.min(expected, quotas), 8);
  });
});

describe("net payments", () => {
  it("splits the year in 14 payments with contribution-free extra payments", () => {
    const r = calculateNetSalary(single30k);
    const grossPayment = 30_000 / 14;
    expect(r.netOrdinaryPayment).toBeCloseTo(grossPayment - 1_950 / 12 - grossPayment * 0.1642, 8);
    expect(r.netExtraPayment).toBeCloseTo(grossPayment * (1 - 0.1642), 8);
    expect(r.netOrdinaryPayment * 12 + (r.netExtraPayment ?? 0) * 2).toBeCloseTo(r.netAnnual, 6);
  });

  it("has no extra payment with 12 payments", () => {
    const r = calculateNetSalary({ ...single30k, payments: 12 });
    expect(r.netExtraPayment).toBeNull();
    expect(r.netOrdinaryPayment * 12).toBeCloseTo(r.netAnnual, 6);
  });

  it("net is between 0 and gross and the rate within 0-47 % (property)", () => {
    fc.assert(
      fc.property(fc.double({ min: 1, max: 1e6, noNaN: true }), (grossAnnual) => {
        const r = calculateNetSalary({ ...single30k, grossAnnual });
        expect(r.withholding.rate).toBeGreaterThanOrEqual(0);
        expect(r.withholding.rate).toBeLessThanOrEqual(0.47);
        expect(r.netAnnual).toBeGreaterThan(0);
        expect(r.netAnnual).toBeLessThanOrEqual(grossAnnual);
      }),
    );
  });

  it("throws for years without data", () => {
    expect(() => calculateNetSalary({ ...single30k, year: 1999 })).toThrow(UnsupportedYearError);
  });
});

describe("building blocks", () => {
  it.each([
    [14_000, 7_302],
    [14_852, 7_302],
    [16_000, 7_302 - 1.75 * (16_000 - 14_852)],
    [18_000, 2_364.34 - 1.14 * (18_000 - 17_673.52)],
    [19_747.5, 0],
    [30_000, 0],
  ])("art. 20 reduction for %d € = %d €", (net, expected) => {
    expect(earnedIncomeReduction(net, STATE_INCOME_TAX_2026.earnedIncomeReduction)).toBeCloseTo(
      expected,
      2,
    );
  });

  it.each([
    [17_000, 590.89],
    [20_048.45, 0],
    [19_000, 590.89 - 0.2 * (19_000 - 17_094)],
  ])("D.A. 61ª deduction for %d € = %d €", (gross, expected) => {
    expect(lowIncomeDeduction(gross, STATE_INCOME_TAX_2026.lowIncomeDeduction)).toBeCloseTo(
      expected,
      8,
    );
  });

  it("computes minimums for shared children, ascendants and disability", () => {
    const m = personalFamilyMinimum(
      {
        age: 70,
        disability: "33to65",
        reducedMobility: true,
        children: [{ age: 2, disability: "none", reducedMobility: false, shared: true }],
        ascendants: [{ age: 80, disability: "65plus", reducedMobility: false, cohabitants: 2 }],
      },
      STATE_INCOME_TAX_2026.minimums,
    );
    expect(m.taxpayer).toBe(5_550 + 1_150);
    expect(m.descendants).toBe((2_400 + 2_800) / 2);
    expect(m.ascendants).toBe((1_150 + 1_400) / 2);
    // own 3.000 + 3.000 assistance; ascendant (9.000 + 3.000) / 2
    expect(m.disability).toBe(6_000 + 6_000);
  });

  it("ignores descendants of 25 or more without disability", () => {
    const m = personalFamilyMinimum(
      {
        age: 50,
        disability: "none",
        reducedMobility: false,
        children: [{ age: 26, disability: "none", reducedMobility: false, shared: false }],
        ascendants: [],
      },
      MADRID_2026.minimums,
    );
    expect(m.descendants).toBe(0);
  });

  it("marks País Vasco and Navarra as foral and Madrid as available", () => {
    const regions = listRegions(2026);
    expect(regions.find((r) => r.code === "pais-vasco")?.status).toBe("foral");
    expect(regions.find((r) => r.code === "navarra")?.status).toBe("foral");
    expect(regions.find((r) => r.code === "madrid")?.status).toBe("available");
    expect(regions.find((r) => r.code === "cataluna")?.status).toBe("pending");
  });
});
