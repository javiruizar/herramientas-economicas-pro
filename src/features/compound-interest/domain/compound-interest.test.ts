import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  calculateCompoundInterest,
  effectiveAnnualRate,
  type CompoundInterestInput,
} from "./compound-interest";

const base: CompoundInterestInput = {
  initialCapital: 0,
  contribution: 0,
  contributionFrequency: "annual",
  contributionTiming: "end",
  annualRate: 0.05,
  compounding: "annual",
  months: 120,
  inflationRate: 0,
  annualFee: 0,
};

describe("calculateCompoundInterest", () => {
  it("compounds an initial capital without contributions: C·(1+r)^n", () => {
    const result = calculateCompoundInterest({ ...base, initialCapital: 1_000 });
    expect(result.finalBalance).toBeCloseTo(1_000 * 1.05 ** 10, 8);
    expect(result.totalContributed).toBe(1_000);
    expect(result.netGain).toBeCloseTo(1_000 * 1.05 ** 10 - 1_000, 8);
  });

  it.each([
    ["semiannual", 2],
    ["quarterly", 4],
    ["monthly", 12],
    ["daily", 365],
  ] as const)("uses %s compounding: C·(1+r/m)^(m·n)", (compounding, m) => {
    const result = calculateCompoundInterest({ ...base, initialCapital: 1_000, compounding });
    expect(result.finalBalance).toBeCloseTo(1_000 * (1 + 0.05 / m) ** (m * 10), 6);
  });

  it("matches the future value of an ordinary annuity for end-of-period contributions", () => {
    const result = calculateCompoundInterest({ ...base, contribution: 100 });
    const expected = (100 * (1.05 ** 10 - 1)) / 0.05;
    expect(result.finalBalance).toBeCloseTo(expected, 8);
    expect(result.totalContributed).toBe(1_000);
  });

  it("matches the future value of an annuity due for start-of-period contributions", () => {
    const result = calculateCompoundInterest({
      ...base,
      contribution: 100,
      contributionTiming: "start",
    });
    const expected = ((100 * (1.05 ** 10 - 1)) / 0.05) * 1.05;
    expect(result.finalBalance).toBeCloseTo(expected, 8);
  });

  it("handles monthly contributions with monthly compounding", () => {
    const result = calculateCompoundInterest({
      ...base,
      contribution: 100,
      contributionFrequency: "monthly",
      compounding: "monthly",
    });
    const i = 0.05 / 12;
    expect(result.finalBalance).toBeCloseTo((100 * ((1 + i) ** 120 - 1)) / i, 6);
    expect(result.totalContributed).toBe(12_000);
  });

  it("with a 0 % rate the balance is just what was contributed", () => {
    const result = calculateCompoundInterest({
      ...base,
      annualRate: 0,
      initialCapital: 500,
      contribution: 50,
      contributionFrequency: "monthly",
    });
    expect(result.finalBalance).toBeCloseTo(500 + 50 * 120, 8);
    expect(result.grossInterest).toBeCloseTo(0, 8);
  });

  it("returns one row per year plus year 0", () => {
    const result = calculateCompoundInterest({ ...base, initialCapital: 100, months: 36 });
    expect(result.rows.map((r) => r.year)).toEqual([0, 1, 2, 3]);
    expect(result.rows.map((r) => r.months)).toEqual([0, 12, 24, 36]);
    expect(result.rows[0]?.balance).toBe(100);
  });

  it("supports terms that are not whole years, with a partial last row", () => {
    const result = calculateCompoundInterest({ ...base, initialCapital: 1_000, months: 18 });
    expect(result.rows.map((r) => [r.year, r.months])).toEqual([
      [0, 0],
      [1, 12],
      [2, 18],
    ]);
    expect(result.finalBalance).toBeCloseTo(1_000 * 1.05 ** 1.5, 8);
  });

  it("works with terms shorter than a year", () => {
    const result = calculateCompoundInterest({
      ...base,
      contribution: 100,
      contributionFrequency: "monthly",
      months: 5,
    });
    expect(result.totalContributed).toBe(500);
    expect(result.rows.map((r) => r.months)).toEqual([0, 5]);
  });

  it.each([
    ["start", 200],
    ["end", 100],
  ] as const)(
    "with annual contributions at the %s, a partial last year gets only the start one",
    (contributionTiming, contributed) => {
      const result = calculateCompoundInterest({
        ...base,
        contribution: 100,
        contributionTiming,
        months: 18,
      });
      expect(result.totalContributed).toBe(contributed);
    },
  );

  it("keeps the purchasing power when the return equals inflation (TAE = inflation)", () => {
    const result = calculateCompoundInterest({
      ...base,
      initialCapital: 10_000,
      annualRate: 0.01,
      inflationRate: 0.01,
      months: 240,
    });
    expect(result.realFinalBalance).toBeCloseTo(10_000, 8);
  });

  it("deflates each contribution from the month it is made when return equals inflation", () => {
    const result = calculateCompoundInterest({
      ...base,
      contribution: 100,
      contributionFrequency: "monthly",
      annualRate: 0.01,
      inflationRate: 0.01,
      months: 24,
    });
    // Each contribution keeps its value in euros of the month it was made: 100 / 1,01^(t/12).
    let expected = 0;
    for (let t = 1; t <= 24; t++) expected += 100 / 1.01 ** (t / 12);
    expect(result.realFinalBalance).toBeCloseTo(expected, 8);
    expect(result.realFinalBalance).toBeLessThan(result.totalContributed);
  });

  it("discounts inflation to express the real value", () => {
    const result = calculateCompoundInterest({
      ...base,
      initialCapital: 1_000,
      inflationRate: 0.02,
    });
    expect(result.realFinalBalance).toBeCloseTo(result.finalBalance / 1.02 ** 10, 8);
  });

  it("an annual fee equal to the return roughly cancels it", () => {
    const result = calculateCompoundInterest({ ...base, initialCapital: 1_000, annualFee: 0.01 });
    expect(result.finalBalance).toBeCloseTo(1_000 * (1.05 * 0.99) ** 10, 6);
    expect(result.totalFees).toBeGreaterThan(0);
  });

  it("balance = contributed + interest - fees (property)", () => {
    fc.assert(
      fc.property(
        fc.record({
          initialCapital: fc.double({ min: 0, max: 1e6, noNaN: true }),
          contribution: fc.double({ min: 0, max: 1e4, noNaN: true }),
          annualRate: fc.double({ min: -0.2, max: 0.3, noNaN: true }),
          annualFee: fc.double({ min: 0, max: 0.03, noNaN: true }),
          months: fc.integer({ min: 1, max: 600 }),
          contributionFrequency: fc.constantFrom("monthly", "annual") as fc.Arbitrary<
            "monthly" | "annual"
          >,
          contributionTiming: fc.constantFrom("start", "end") as fc.Arbitrary<"start" | "end">,
        }),
        (params) => {
          const r = calculateCompoundInterest({ ...base, ...params });
          const reconstructed = r.totalContributed + r.grossInterest - r.totalFees;
          expect(Math.abs(r.finalBalance - reconstructed)).toBeLessThan(
            1e-6 * Math.max(1, r.finalBalance),
          );
        },
      ),
    );
  });

  it("a higher rate never yields less money (property)", () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 0.2, noNaN: true }),
        fc.double({ min: 0, max: 0.1, noNaN: true }),
        (r, delta) => {
          const low = calculateCompoundInterest({
            ...base,
            initialCapital: 1_000,
            contribution: 100,
            annualRate: r,
          });
          const high = calculateCompoundInterest({
            ...base,
            initialCapital: 1_000,
            contribution: 100,
            annualRate: r + delta,
          });
          expect(high.finalBalance).toBeGreaterThanOrEqual(low.finalBalance - 1e-9);
        },
      ),
    );
  });
});

describe("effectiveAnnualRate", () => {
  it("equals the nominal rate with annual compounding", () => {
    expect(effectiveAnnualRate(0.05, "annual")).toBeCloseTo(0.05, 12);
  });

  it("is higher with monthly compounding", () => {
    expect(effectiveAnnualRate(0.05, "monthly")).toBeCloseTo(0.0511619, 6);
  });
});
