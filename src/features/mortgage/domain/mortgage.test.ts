import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { calculateMortgage, effortRatio, frenchPayment, type MortgageInput } from "./mortgage";

const fixed: MortgageInput = {
  loanAmount: 200_000,
  months: 360,
  rateType: "fixed",
  fixedRate: 0.03,
  fixedYears: 10,
  euribor: 0.025,
  spread: 0.01,
};

describe("frenchPayment", () => {
  it("matches the standard annuity formula (200.000 € at 3 % over 30 years)", () => {
    // Reference value: P·i/(1-(1+i)^-n) with i = 0.0025, n = 360 -> 843.21 €
    expect(frenchPayment(200_000, 0.03, 360)).toBeCloseTo(843.21, 2);
  });

  it("splits the principal evenly with a 0 % rate", () => {
    expect(frenchPayment(120_000, 0, 120)).toBe(1_000);
  });
});

describe("calculateMortgage", () => {
  it("fully repays a fixed-rate loan", () => {
    const result = calculateMortgage(fixed);
    expect(result.stages).toHaveLength(1);
    expect(result.rows).toHaveLength(30);
    expect(result.rows.at(-1)?.remaining).toBeCloseTo(0, 6);
    expect(result.totalPaid - result.totalInterest).toBeCloseTo(200_000, 6);
    expect(result.totalPaid).toBeCloseTo(frenchPayment(200_000, 0.03, 360) * 360, 6);
  });

  it("uses Euríbor + spread for variable loans", () => {
    const result = calculateMortgage({ ...fixed, rateType: "variable" });
    expect(result.stages[0]?.annualRate).toBeCloseTo(0.035, 12);
    expect(result.stages[0]?.monthlyPayment).toBeCloseTo(frenchPayment(200_000, 0.035, 360), 8);
  });

  it("recalculates the payment when a mixed loan moves to the variable stage", () => {
    const result = calculateMortgage({ ...fixed, rateType: "mixed" });
    expect(result.stages).toHaveLength(2);
    const [first, second] = result.stages;
    expect(first?.toMonth).toBe(120);
    expect(second?.fromMonth).toBe(121);
    expect(second?.annualRate).toBeCloseTo(0.035, 12);
    const remainingAfterFixed = result.rows[9]!.remaining;
    expect(second?.monthlyPayment).toBeCloseTo(frenchPayment(remainingAfterFixed, 0.035, 240), 6);
    expect(result.rows.at(-1)?.remaining).toBeCloseTo(0, 6);
  });

  it("always repays exactly the principal (property)", () => {
    fc.assert(
      fc.property(
        fc.double({ min: 1_000, max: 1e6, noNaN: true }),
        fc.integer({ min: 1, max: 480 }),
        fc.double({ min: 0, max: 0.15, noNaN: true }),
        (loanAmount, months, fixedRate) => {
          const r = calculateMortgage({ ...fixed, loanAmount, months, fixedRate });
          expect(Math.abs(r.totalPaid - r.totalInterest - loanAmount)).toBeLessThan(
            1e-6 * loanAmount,
          );
          expect(r.rows).toHaveLength(Math.ceil(months / 12));
        },
      ),
    );
  });
});

describe("terms that are not whole years", () => {
  it("handles a 25 years and 6 months term (306 instalments)", () => {
    const r = calculateMortgage({ ...fixed, months: 306 });
    expect(r.stages[0]?.monthlyPayment).toBeCloseTo(frenchPayment(200_000, 0.03, 306), 8);
    expect(r.rows).toHaveLength(26);
    // The last row only covers the remaining 6 months.
    expect(r.rows.at(-1)?.paid).toBeCloseTo(6 * frenchPayment(200_000, 0.03, 306), 6);
    expect(r.rows.at(-1)?.remaining).toBeCloseTo(0, 6);
  });

  it("handles terms shorter than a year", () => {
    const r = calculateMortgage({ ...fixed, loanAmount: 6_000, months: 6, fixedRate: 0 });
    expect(r.stages[0]?.monthlyPayment).toBe(1_000);
    expect(r.rows).toEqual([{ year: 1, paid: 6_000, interest: 0, principal: 6_000, remaining: 0 }]);
  });
});

describe("effortRatio", () => {
  it("returns null without income", () => {
    expect(effortRatio(800, 0)).toBeNull();
  });

  it("divides payment by income", () => {
    expect(effortRatio(800, 2_000)).toBe(0.4);
  });
});
