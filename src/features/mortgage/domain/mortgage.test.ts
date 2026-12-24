import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { calculateMortgage, frenchPayment, revisionMonths, type MortgageInput } from "./mortgage";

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
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0]).toMatchObject({
      year: 1,
      paid: 6_000,
      interest: 0,
      principal: 6_000,
      prepaid: 0,
      remaining: 0,
    });
    expect(r.rows[0]?.months).toHaveLength(6);
  });
});

describe("monthly rows", () => {
  it("add up to the yearly row", () => {
    const r = calculateMortgage(fixed);
    const year = r.rows[0]!;
    expect(year.months.map((m) => m.month)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    const payment = frenchPayment(200_000, 0.03, 360);
    for (const m of year.months) expect(m.payment).toBeCloseTo(payment, 8);
    expect(year.months.reduce((a, m) => a + m.interest, 0)).toBeCloseTo(year.interest, 8);
    expect(year.months.at(-1)?.remaining).toBe(year.remaining);
    // First month: interest 200.000 × 0,25 % = 500 €.
    expect(year.months[0]?.interest).toBeCloseTo(500, 8);
  });
});

describe("partial prepayments", () => {
  const balanceAfter12 = calculateMortgage(fixed).rows[0]!.remaining;

  it("lowers the instalment and keeps the term when reducing the payment", () => {
    const r = calculateMortgage({
      ...fixed,
      prepayments: [{ month: 12, amount: 20_000, mode: "reducePayment" }],
    });
    expect(r.rows[0]?.prepaid).toBe(20_000);
    expect(r.rows[0]?.remaining).toBeCloseTo(balanceAfter12 - 20_000, 6);
    expect(r.monthsPaid).toBe(360);
    expect(r.finalPayment).toBeCloseTo(frenchPayment(balanceAfter12 - 20_000, 0.03, 348), 8);
    expect(r.rows[1]?.months[0]?.payment).toBeCloseTo(r.finalPayment, 8);
    expect(r.rows.at(-1)?.remaining).toBe(0);
    expect(r.totalPaid - r.totalInterest).toBeCloseTo(200_000, 6);
    expect(r.totalPrepaid).toBe(20_000);
    expect(r.totalInterest).toBeLessThan(r.withoutPrepayments!.totalInterest);
  });

  it("keeps the instalment and shortens the term when reducing the term", () => {
    const r = calculateMortgage({
      ...fixed,
      prepayments: [{ month: 12, amount: 20_000, mode: "reduceTerm" }],
    });
    const payment = frenchPayment(200_000, 0.03, 360);
    expect(r.finalPayment).toBeCloseTo(payment, 8);
    // n = -ln(1 - B·i / P) / ln(1 + i), rounded up.
    const i = 0.03 / 12;
    const left = Math.ceil(
      -Math.log(1 - ((balanceAfter12 - 20_000) * i) / payment) / Math.log(1 + i),
    );
    expect(r.monthsPaid).toBe(12 + left);
    expect(r.monthsPaid).toBeLessThan(360);
    const last = r.rows.at(-1)!.months.at(-1)!;
    expect(last.month).toBe(r.monthsPaid);
    expect(last.payment).toBeLessThanOrEqual(payment + 1e-9);
    expect(last.remaining).toBe(0);
    expect(r.totalPaid - r.totalInterest).toBeCloseTo(200_000, 6);
    expect(r.withoutPrepayments?.monthsPaid).toBe(360);
  });

  it("saves more interest reducing the term than reducing the payment", () => {
    const term = calculateMortgage({
      ...fixed,
      prepayments: [{ month: 12, amount: 20_000, mode: "reduceTerm" }],
    });
    const payment = calculateMortgage({
      ...fixed,
      prepayments: [{ month: 12, amount: 20_000, mode: "reducePayment" }],
    });
    expect(term.totalInterest).toBeLessThan(payment.totalInterest);
  });

  it("ends the loan when the prepayment covers the whole balance", () => {
    const r = calculateMortgage({
      ...fixed,
      prepayments: [{ month: 24, amount: 1e9, mode: "reduceTerm" }],
    });
    expect(r.monthsPaid).toBe(24);
    expect(r.rows).toHaveLength(2);
    expect(r.rows[1]?.remaining).toBe(0);
    expect(r.totalPaid - r.totalInterest).toBeCloseTo(200_000, 6);
  });

  it("recomputes the variable instalment of a mixed loan over the shortened term", () => {
    const r = calculateMortgage({
      ...fixed,
      rateType: "mixed",
      prepayments: [{ month: 60, amount: 30_000, mode: "reduceTerm" }],
    });
    const [first, second] = r.stages;
    expect(first?.toMonth).toBe(120);
    const balance = r.rows[9]!.remaining;
    const left = r.monthsPaid - 120;
    expect(left).toBeLessThan(240);
    expect(second?.monthlyPayment).toBeCloseTo(frenchPayment(balance, 0.035, left), 6);
    expect(r.rows.at(-1)?.remaining).toBe(0);
  });

  it("always repays exactly the principal (property)", () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 2, max: 480 }),
        fc.double({ min: 0, max: 0.15, noNaN: true }),
        fc.array(
          fc.record({
            month: fc.integer({ min: 1, max: 479 }),
            amount: fc.double({ min: 1, max: 300_000, noNaN: true }),
            mode: fc.constantFrom("reduceTerm" as const, "reducePayment" as const),
          }),
          { maxLength: 5 },
        ),
        (months, fixedRate, prepayments) => {
          const r = calculateMortgage({ ...fixed, months, fixedRate, prepayments });
          expect(Math.abs(r.totalPaid - r.totalInterest - 200_000)).toBeLessThan(1e-4);
          expect(r.rows.at(-1)?.remaining).toBe(0);
          expect(r.monthsPaid).toBeLessThanOrEqual(months);
          expect(r.totalInterest).toBeLessThanOrEqual(
            r.withoutPrepayments?.totalInterest ?? Infinity,
          );
        },
      ),
    );
  });
});

describe("Euríbor revisions", () => {
  const variable: MortgageInput = { ...fixed, rateType: "variable" };

  it("revises every 6 or 12 months from the start of the variable stage", () => {
    expect(revisionMonths({ ...variable, euriborReview: "constant" })).toEqual([]);
    const six = revisionMonths({ ...variable, euriborReview: "6" });
    expect(six[0]).toBe(7);
    expect(six.at(-1)).toBe(355);
    expect(six).toHaveLength(59);
    const mixed = revisionMonths({ ...fixed, rateType: "mixed", euriborReview: "12" });
    expect(mixed[0]).toBe(133);
    expect(mixed).toHaveLength(19);
    expect(revisionMonths({ ...fixed, euriborReview: "12" })).toEqual([]);
  });

  it("keeps the payment when the estimated Euríbor does not change", () => {
    const constant = calculateMortgage(variable);
    const revised = calculateMortgage({ ...variable, euriborReview: "12" });
    expect(revised.stages).toHaveLength(30);
    for (const stage of revised.stages)
      expect(stage.monthlyPayment).toBeCloseTo(constant.stages[0]!.monthlyPayment, 6);
    expect(revised.totalInterest).toBeCloseTo(constant.totalInterest, 4);
  });

  it("recomputes the payment with each estimate, which lasts until the next one", () => {
    const r = calculateMortgage({
      ...variable,
      euriborReview: "12",
      euriborEstimates: [
        { month: 13, euribor: 0.04 },
        { month: 61, euribor: 0.02 },
      ],
    });
    const [first, second, third] = r.stages;
    expect(first).toMatchObject({ fromMonth: 1, toMonth: 12 });
    expect(first?.annualRate).toBeCloseTo(0.035, 12);
    expect(second?.fromMonth).toBe(13);
    expect(second?.annualRate).toBeCloseTo(0.05, 12);
    expect(second?.monthlyPayment).toBeCloseTo(frenchPayment(r.rows[0]!.remaining, 0.05, 348), 6);
    // Month 25 has no estimate: the 4 % Euríbor goes on.
    expect(third?.annualRate).toBeCloseTo(0.05, 12);
    expect(r.stages.find((s) => s.fromMonth === 61)?.annualRate).toBeCloseTo(0.03, 12);
    expect(r.stages.find((s) => s.fromMonth === 73)?.annualRate).toBeCloseTo(0.03, 12);
    expect(r.rows.at(-1)?.remaining).toBe(0);
    expect(r.totalPaid - r.totalInterest).toBeCloseTo(200_000, 6);
  });

  it("only revises the variable stage of a mixed loan", () => {
    const r = calculateMortgage({
      ...fixed,
      rateType: "mixed",
      euriborReview: "6",
      euriborEstimates: [{ month: 127, euribor: 0.03 }],
    });
    expect(r.stages[0]).toMatchObject({ fromMonth: 1, toMonth: 120, annualRate: 0.03 });
    expect(r.stages[1]).toMatchObject({ fromMonth: 121, toMonth: 126 });
    expect(r.stages[1]?.annualRate).toBeCloseTo(0.035, 12);
    expect(r.stages[2]?.annualRate).toBeCloseTo(0.04, 12);
  });
});
