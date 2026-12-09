export const RATE_TYPES = ["fixed", "variable", "mixed"] as const;
export type RateType = (typeof RATE_TYPES)[number];

export interface MortgageInput {
  readonly loanAmount: number;
  /** Term in months (number of monthly instalments). */
  readonly months: number;
  readonly rateType: RateType;
  /** Annual nominal rate (TIN) as a fraction, used by fixed loans and the fixed stage of mixed ones. */
  readonly fixedRate: number;
  /** Years at the fixed rate for mixed loans. */
  readonly fixedYears: number;
  /** Reference index (Euríbor) assumed constant for the variable stage, as a fraction. */
  readonly euribor: number;
  /** Spread (diferencial) added to the index, as a fraction. */
  readonly spread: number;
}

export interface MortgageStage {
  readonly fromMonth: number;
  readonly toMonth: number;
  readonly annualRate: number;
  readonly monthlyPayment: number;
}

export interface MortgageYearRow {
  readonly year: number;
  readonly paid: number;
  readonly interest: number;
  readonly principal: number;
  readonly remaining: number;
}

export interface MortgageResult {
  readonly stages: readonly MortgageStage[];
  readonly totalPaid: number;
  readonly totalInterest: number;
  readonly rows: readonly MortgageYearRow[];
}

/** French amortization payment: P·i / (1 - (1+i)^-n). With a 0 % rate it is P/n. */
export function frenchPayment(principal: number, annualRate: number, months: number): number {
  if (months <= 0) return 0;
  const i = annualRate / 12;
  if (Math.abs(i) < 1e-12) return principal / months;
  return (principal * i) / (1 - (1 + i) ** -months);
}

function rateSchedule(input: MortgageInput): { untilMonth: number; annualRate: number }[] {
  const totalMonths = Math.round(input.months);
  const variableRate = input.euribor + input.spread;
  switch (input.rateType) {
    case "fixed":
      return [{ untilMonth: totalMonths, annualRate: input.fixedRate }];
    case "variable":
      return [{ untilMonth: totalMonths, annualRate: variableRate }];
    case "mixed": {
      const fixedMonths = Math.min(Math.round(input.fixedYears * 12), totalMonths);
      const stages = [{ untilMonth: fixedMonths, annualRate: input.fixedRate }];
      if (fixedMonths < totalMonths)
        stages.push({ untilMonth: totalMonths, annualRate: variableRate });
      return stages.filter((s) => s.untilMonth > 0);
    }
  }
}

/**
 * Rows are grouped by loan year (months 1-12, 13-24...). When the term is not a whole number of
 * years, the last row covers only the remaining months.
 */
export function calculateMortgage(input: MortgageInput): MortgageResult {
  const totalMonths = Math.round(input.months);
  const schedule = rateSchedule(input);

  let balance = input.loanAmount;
  let month = 0;
  let totalPaid = 0;
  let totalInterest = 0;
  const stages: MortgageStage[] = [];
  const rows: MortgageYearRow[] = [];
  let yearPaid = 0;
  let yearInterest = 0;
  let yearPrincipal = 0;

  for (const { untilMonth, annualRate } of schedule) {
    // At every rate change the payment is recalculated over the remaining term.
    const payment = frenchPayment(balance, annualRate, totalMonths - month);
    stages.push({ fromMonth: month + 1, toMonth: untilMonth, annualRate, monthlyPayment: payment });
    const i = annualRate / 12;

    while (month < untilMonth) {
      month++;
      const interest = balance * i;
      // Last instalment settles any floating point remainder.
      const principal = month === totalMonths ? balance : payment - interest;
      const paid = principal + interest;
      balance -= principal;

      totalPaid += paid;
      totalInterest += interest;
      yearPaid += paid;
      yearInterest += interest;
      yearPrincipal += principal;

      if (month % 12 === 0 || month === totalMonths) {
        rows.push({
          year: Math.ceil(month / 12),
          paid: yearPaid,
          interest: yearInterest,
          principal: yearPrincipal,
          remaining: Math.max(balance, 0),
        });
        yearPaid = 0;
        yearInterest = 0;
        yearPrincipal = 0;
      }
    }
  }

  return { stages, totalPaid, totalInterest, rows };
}

/** Share of the monthly net income taken by the mortgage payment. */
export function effortRatio(monthlyPayment: number, monthlyNetIncome: number): number | null {
  if (monthlyNetIncome <= 0) return null;
  return monthlyPayment / monthlyNetIncome;
}
