import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { lowIncomeDeduction } from "./annual-tax";
import { earnedIncomeReduction } from "./earned-income";
import { calculateNetSalary, UnsupportedYearError } from "./net-salary";
import { STATE_INCOME_TAX_2026 } from "./params/2026/state-income-tax";
import { MADRID_2026 } from "./params/2026/regions/madrid";
import { listRegions } from "./params";
import { personalFamilyMinimum } from "./personal-family-minimum";
import { paymentsBefore } from "./regularization";
import { round2 } from "@/lib/money";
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
  worksInCeutaMelilla: true,
  worksInLaPalma: false,
  salaryChange: null,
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
    expect(other.annualTax?.regionalQuota).not.toBeCloseTo(madrid.annualTax?.regionalQuota ?? 0);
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

  it("marks País Vasco and Navarra as foral and every other region as available", () => {
    const regions = listRegions(2026);
    expect(regions.find((r) => r.code === "pais-vasco")?.status).toBe("foral");
    expect(regions.find((r) => r.code === "navarra")?.status).toBe("foral");
    const common = regions.filter((r) => r.code !== "pais-vasco" && r.code !== "navarra");
    expect(common).toHaveLength(17);
    for (const r of common) expect(r.status, r.code).toBe("available");
  });
});

describe("annual tax estimate in other regions (single, 30.000 €, base liquidable 26.050)", () => {
  // State quota is always 2.463 (see the Madrid case). Regional quota = scale(26.050) - scale(minimum).
  it.each([
    // Andalucía: 2.207 + 4.950 × 15 % = 2.949,5; minimum 5.790 × 9,5 % = 550,05
    ["andalucia", 2_949.5 - 550.05],
    // Cataluña: 2.375 + 4.050 × 16 % = 3.023; minimum (state) 5.550 × 9,5 % = 527,25
    ["cataluna", 3_023 - 527.25],
    // Comunitat Valenciana 2026: 2.226 + 4.050 × 14,6 % = 2.817,3; minimum 6.105 × 8,8 % = 537,24
    ["comunidad-valenciana", 2_817.3 - 537.24],
    // Extremadura 2026: 2.360,5 + 1.850 × 17,5 % = 2.684,25; minimum 5.550 × 7,75 % = 430,125
    ["extremadura", 2_684.25 - 430.125],
    // Illes Balears: 1.800 + 8.050 × 14,25 % = 2.947,125; general minimum not raised: 5.550 × 9 %
    ["baleares", 2_947.125 - 499.5],
    // Asturias: 1.751,36 + 8.342,8 × 14 % = 2.919,352; minimum 6.105 × 9 % = 549,45
    ["asturias", 2_919.352 - 549.45],
    // Ceuta (art. 65 LIRPF scale, state minimum): same as the state quota
    ["ceuta", 2_463],
  ] as const)("%s", (region, regionalQuota) => {
    const { annualTax } = calculateNetSalary({
      ...single30k,
      region,
      worksInCeutaMelilla: false,
    });
    expect(annualTax?.stateQuota).toBeCloseTo(2_463, 6);
    expect(annualTax?.regionalQuota).toBeCloseTo(regionalQuota, 6);
    expect(annualTax?.ceutaMelillaDeduction).toBe(0);
  });

  it("Illes Balears raises the second descendant's minimum but not the first one's", () => {
    const child = (age: number) => ({
      age,
      disability: "none" as const,
      reducedMobility: false,
      shared: false,
    });
    const { annualTax } = calculateNetSalary({
      ...single30k,
      region: "baleares",
      children: [child(10), child(8)],
    });
    // 2.400 (1st, state) + 2.970 (2nd, +10 %)
    expect(annualTax?.regionalMinimum.descendants).toBe(5_370);
    expect(annualTax?.stateMinimum.descendants).toBe(5_100);
  });

  it("La Rioja raises only the disability minimum of descendants", () => {
    const child = { age: 10, disability: "33to65" as const, reducedMobility: false, shared: false };
    const { annualTax } = calculateNetSalary({
      ...single30k,
      region: "la-rioja",
      disability: "33to65",
      children: [child],
    });
    // Taxpayer disability keeps 3.000; the child's goes from 3.000 to 3.300.
    expect(annualTax?.regionalMinimum.disability).toBe(6_300);
    expect(annualTax?.stateMinimum.disability).toBe(6_000);
  });
});

describe("Ceuta and Melilla", () => {
  const ceuta: NetSalaryInput = { ...single30k, region: "ceuta" };

  it("reduces the withholding quota by 60 % for residents working there", () => {
    const common = calculateNetSalary(single30k).withholding;
    const { withholding } = calculateNetSalary(ceuta);
    expect(withholding.quota).toBeCloseTo(common.quota * 0.4, 8);
    expect(withholding.ceutaMelillaReduction).toBeCloseTo(common.quota * 0.6, 8);
    // cuota = 4.926 × 0,40 = 1.970,40 -> 1.970,40 / 30.000 = 6,568 % -> truncado 6,56 %
    expect(withholding.quota).toBeCloseTo(1_970.4, 8);
    expect(withholding.rate).toBeCloseTo(0.0656, 10);
    expect(withholding.amount).toBe(1_968);
  });

  it("deducts 60 % of the state and regional quotas in the annual tax", () => {
    const { annualTax } = calculateNetSalary({ ...ceuta, region: "melilla" });
    // (2.463 + 2.463) × 60 % = 2.955,6
    expect(annualTax?.ceutaMelillaDeduction).toBeCloseTo(2_955.6, 6);
    expect(annualTax?.total).toBeCloseTo(4_926 - 2_955.6, 6);
  });

  it("uses a 0,80 % minimum rate on short contracts", () => {
    const { withholding } = calculateNetSalary({
      ...ceuta,
      grossAnnual: 16_500,
      contractType: "shortTemporary",
    });
    expect(withholding.rate).toBe(0.008);
  });

  it("does not apply the reductions when the work is done elsewhere", () => {
    const common = calculateNetSalary(single30k).withholding;
    const result = calculateNetSalary({ ...ceuta, worksInCeutaMelilla: false });
    expect(result.withholding.rate).toBe(common.rate);
    expect(result.annualTax?.ceutaMelillaDeduction).toBe(0);
  });

  it("ignores the flag outside Ceuta and Melilla", () => {
    const madrid = calculateNetSalary(single30k);
    expect(madrid.withholding.ceutaMelillaReduction).toBe(0);
    expect(madrid.annualTax?.ceutaMelillaDeduction).toBe(0);
  });
});

describe("La Palma (D.A. 57ª LIRPF)", () => {
  const laPalma: NetSalaryInput = { ...single30k, region: "canarias", worksInLaPalma: true };

  it("applies the Ceuta and Melilla withholding reduction from 10 September 2026", () => {
    const { withholding } = calculateNetSalary(laPalma);
    expect(withholding.quota).toBeCloseTo(1_970.4, 8);
    expect(withholding.rate).toBeCloseTo(0.0656, 10);
    expect(withholding.reducedFrom).toBe("2026-09-10");
  });

  it("deducts 60 % of the state and Canarias quotas", () => {
    const { annualTax } = calculateNetSalary(laPalma);
    // Canarias: 1.889,83 + 14 % × (26.050 − 19.422) − 5.606 × 9 % = 2.313,21
    expect(annualTax?.regionalQuota).toBeCloseTo(2_313.21, 6);
    // (2.463 + 2.313,21) × 60 % = 2.865,726
    expect(annualTax?.ceutaMelillaDeduction).toBeCloseTo(2_865.726, 6);
    expect(annualTax?.total).toBeCloseTo(4_776.21 - 2_865.726, 6);
  });

  it("does nothing for other residents of Canarias", () => {
    const common = calculateNetSalary(single30k).withholding;
    const result = calculateNetSalary({ ...laPalma, worksInLaPalma: false });
    expect(result.withholding.rate).toBe(common.rate);
    expect(result.withholding.reducedFrom).toBeNull();
    expect(result.annualTax?.ceutaMelillaDeduction).toBe(0);
  });

  it("ignores the flag outside Canarias", () => {
    const result = calculateNetSalary({ ...single30k, worksInLaPalma: true });
    expect(result.withholding.ceutaMelillaReduction).toBe(0);
    expect(result.annualTax?.ceutaMelillaDeduction).toBe(0);
  });
});

describe("regularisation after a salary change (art. 87 RIRPF)", () => {
  // 58.000 -> 59.500 € from March, 12 payments, one child under 3 shared with the other parent.
  const raise: NetSalaryInput = {
    ...single30k,
    grossAnnual: 59_500,
    payments: 12,
    children: [{ age: 2, disability: "none", reducedMobility: false, shared: true }],
    salaryChange: { previousGrossAnnual: 58_000, fromMonth: 3, backdated: true },
  };

  it("spreads the difference over the rest of the year", () => {
    const { withholding, regularization: reg } = calculateNetSalary(raise);
    expect(withholding.rate).toBeCloseTo(0.2352, 10);
    expect(reg?.previous.rate).toBeCloseTo(0.2323, 10);
    expect(reg?.paymentsBefore).toBe(2);
    // PERCIBIDO = 2 × 58.000 / 12; RETENIDO = 9.666,67 × 23,23 % = 2.245,57
    expect(reg?.paid).toBeCloseTo(9_666.666_667, 5);
    expect(reg?.withheld).toBe(2_245.57);
    expect(reg?.yearGross).toBe(59_500);
    // (13.997,02 − 2.245,57) / 49.833,33 = 23,5815 % -> 23,58 %
    expect(reg?.year.quota).toBeCloseTo(13_997.02, 1);
    expect(reg?.rate).toBeCloseTo(0.2358, 10);
    expect(reg?.limited).toBe(false);
    expect(reg?.amount).toBeCloseTo(round2(49_833.333_333 * 0.2358 + 2_245.57), 6);
  });

  it("uses only the new salary from the change when there are no arrears", () => {
    const { regularization: reg } = calculateNetSalary({
      ...raise,
      salaryChange: { previousGrossAnnual: 58_000, fromMonth: 3, backdated: false },
    });
    // 2 × 58.000 / 12 + 10 × 59.500 / 12 = 59.250
    expect(reg?.yearGross).toBeCloseTo(59_250, 6);
    expect(reg?.remaining).toBeCloseTo(49_583.333_333, 5);
    expect(reg?.rate).toBeCloseTo(0.2352, 10);
  });

  it("counts the June extra payment as already paid after June with 14 payments", () => {
    expect(paymentsBefore(3, 14)).toBe(2);
    expect(paymentsBefore(6, 14)).toBe(5);
    expect(paymentsBefore(7, 14)).toBe(7);
    expect(paymentsBefore(12, 12)).toBe(11);
  });

  it("does not raise the rate when the base minus the minimum does not grow (art. 87.5)", () => {
    // Same salary: nothing to regularise, the rate stays.
    const { regularization: reg } = calculateNetSalary({
      ...raise,
      grossAnnual: 58_000,
    });
    expect(reg?.rate).toBeCloseTo(reg?.previous.rate ?? 0, 10);
  });

  it("lowers the rate after a pay cut, never below 0", () => {
    const { regularization: reg } = calculateNetSalary({
      ...single30k,
      grossAnnual: 15_000,
      salaryChange: { previousGrossAnnual: 60_000, fromMonth: 11, backdated: false },
    });
    expect(reg?.rate).toBe(0);
    expect(reg?.amount).toBe(reg?.withheld);
  });

  it("gives the net payslip with the regularised rate", () => {
    const r = calculateNetSalary(raise);
    expect(r.rate).toBeCloseTo(0.2358, 10);
    expect(r.netOrdinaryPayment).toBeCloseTo(
      (59_500 / 12) * (1 - 0.2358) - r.socialSecurity.total / 12,
      6,
    );
    expect(r.netExtraPayment).toBeNull();
  });

  it("describes the real year: gross received, its contributions and the regularised withholding", () => {
    const r = calculateNetSalary({
      ...raise,
      salaryChange: { previousGrossAnnual: 58_000, fromMonth: 3, backdated: false },
    });
    const reg = r.regularization;
    expect(r.grossYear).toBeCloseTo(59_250, 6);
    expect(r.socialSecurity.total).toBeCloseTo(59_250 * 0.065, 6);
    expect(r.withholding.quota).toBeCloseTo(13_910.54, 1);
    expect(r.rate).toBe(reg?.rate);
    expect(r.withheldYear).toBe(reg?.amount);
    expect(r.withheldYear).toBeCloseTo(13_907.57, 2);
    expect(r.netAnnual).toBeCloseTo(59_250 - 59_250 * 0.065 - 13_907.57, 6);
    expect(r.taxReturnBalance).toBeCloseTo((r.annualTax?.total ?? 0) - 13_907.57, 6);
    // The payslip from the change uses the new salary and its contributions.
    expect(r.netOrdinaryPayment).toBeCloseTo(
      (59_500 / 12) * (1 - (reg?.rate ?? 0)) - (59_500 * 0.065) / 12,
      6,
    );
  });

  it("is null without a salary change", () => {
    expect(calculateNetSalary(single30k).regularization).toBeNull();
  });
});
