export const RATE_TYPES = ["fixed", "variable", "mixed"] as const;
export type RateType = (typeof RATE_TYPES)[number];

/**
 * After a partial prepayment the bank either keeps the instalment and shortens the term
 * (`reduceTerm`) or keeps the term and lowers the instalment (`reducePayment`).
 */
export const PREPAYMENT_MODES = ["reduceTerm", "reducePayment"] as const;
export type PrepaymentMode = (typeof PREPAYMENT_MODES)[number];

export interface Prepayment {
  /** Loan month (1 = first instalment) after whose instalment the prepayment is made. */
  readonly month: number;
  readonly amount: number;
  readonly mode: PrepaymentMode;
}

/** How often the variable rate is revised: never (constant Euríbor), every 6 or every 12 months. */
export const EURIBOR_REVIEWS = ["constant", "6", "12"] as const;
export type EuriborReview = (typeof EURIBOR_REVIEWS)[number];

export interface EuriborEstimate {
  /** First instalment (loan month) the revised rate applies to. */
  readonly month: number;
  /** Estimated Euríbor for that revision, as a fraction. */
  readonly euribor: number;
}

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
  /** Revision period of the variable rate. Defaults to a constant Euríbor. */
  readonly euriborReview?: EuriborReview;
  /**
   * Estimated Euríbor at the revisions. A revision without an estimate keeps the previous
   * value; before the first estimate, `euribor` applies.
   */
  readonly euriborEstimates?: readonly EuriborEstimate[];
  /** Partial prepayments (amortizaciones anticipadas parciales). */
  readonly prepayments?: readonly Prepayment[];
}

export interface MortgageStage {
  readonly fromMonth: number;
  readonly toMonth: number;
  readonly annualRate: number;
  readonly monthlyPayment: number;
}

export interface MortgageMonthRow {
  readonly month: number;
  /** Instalment paid this month (interest + principal). */
  readonly payment: number;
  readonly interest: number;
  /** Principal repaid by the instalment. */
  readonly principal: number;
  /** Partial prepayments made this month. */
  readonly prepaid: number;
  readonly remaining: number;
}

export interface MortgageYearRow {
  readonly year: number;
  /** Instalments paid in the year (without prepayments). */
  readonly paid: number;
  readonly interest: number;
  /** Principal repaid in the year: by the instalments and by the prepayments. */
  readonly principal: number;
  readonly prepaid: number;
  readonly remaining: number;
  readonly months: readonly MortgageMonthRow[];
}

export interface MortgageResult {
  /** Rate stages, with the instalment at the start of each one. */
  readonly stages: readonly MortgageStage[];
  /** Instalments plus prepayments. */
  readonly totalPaid: number;
  readonly totalInterest: number;
  readonly totalPrepaid: number;
  /** Number of instalments actually paid (fewer than the term when prepayments shorten it). */
  readonly monthsPaid: number;
  /** Instalment in force at the end, after the last prepayment. */
  readonly finalPayment: number;
  readonly rows: readonly MortgageYearRow[];
  /** The same loan without prepayments, to show the saving. `null` without prepayments. */
  readonly withoutPrepayments: {
    readonly totalInterest: number;
    readonly monthsPaid: number;
  } | null;
}

/** French amortization payment: P·i / (1 - (1+i)^-n). With a 0 % rate it is P/n. */
export function frenchPayment(principal: number, annualRate: number, months: number): number {
  if (months <= 0) return 0;
  const i = annualRate / 12;
  if (Math.abs(i) < 1e-12) return principal / months;
  return (principal * i) / (1 - (1 + i) ** -months);
}

/** First month of the variable stage, or `null` for fixed loans and mixed ones without it. */
function variableStart(input: MortgageInput): number | null {
  const totalMonths = Math.round(input.months);
  switch (input.rateType) {
    case "fixed":
      return null;
    case "variable":
      return 1;
    case "mixed": {
      const fixedMonths = Math.min(Math.round(input.fixedYears * 12), totalMonths);
      return fixedMonths < totalMonths ? fixedMonths + 1 : null;
    }
  }
}

/**
 * Months (first instalment of each new period) at which the variable rate is revised, after the
 * start of the variable stage.
 */
export function revisionMonths(input: MortgageInput): number[] {
  const start = variableStart(input);
  const review = input.euriborReview ?? "constant";
  if (start === null || review === "constant") return [];
  const period = Number(review);
  const months: number[] = [];
  for (let m = start + period; m <= Math.round(input.months); m += period) months.push(m);
  return months;
}

function rateSchedule(input: MortgageInput): { untilMonth: number; annualRate: number }[] {
  const totalMonths = Math.round(input.months);
  const start = variableStart(input);
  const stages: { untilMonth: number; annualRate: number }[] = [];
  if (start === null) return [{ untilMonth: totalMonths, annualRate: input.fixedRate }];
  if (start > 1) stages.push({ untilMonth: start - 1, annualRate: input.fixedRate });

  const estimates = new Map((input.euriborEstimates ?? []).map((e) => [e.month, e.euribor]));
  const revisions = revisionMonths(input);
  let euribor = input.euribor;
  const starts = [start, ...revisions];
  starts.forEach((from, index) => {
    euribor = estimates.get(from) ?? euribor;
    const until = (starts[index + 1] ?? totalMonths + 1) - 1;
    stages.push({ untilMonth: until, annualRate: euribor + input.spread });
  });
  return stages;
}

/**
 * Instalments needed to repay `principal` with a fixed `payment` at monthly rate `i` (the last one
 * may be smaller). `null` when the payment does not cover the interest.
 */
function instalmentsFor(principal: number, i: number, payment: number): number | null {
  if (Math.abs(i) < 1e-12) return Math.max(1, Math.ceil(principal / payment - 1e-9));
  const x = 1 - (principal * i) / payment;
  if (x <= 0) return null;
  return Math.max(1, Math.ceil(-Math.log(x) / Math.log(1 + i) - 1e-9));
}

/**
 * French amortization with rate stages and partial prepayments. A prepayment is made after the
 * instalment of its month; then the instalment is recomputed for the remaining term
 * (`reducePayment`) or kept with a shorter term (`reduceTerm`). When a mixed loan moves to its
 * variable stage, the instalment is recomputed for the term left at that point.
 *
 * Rows are grouped by loan year (months 1-12, 13-24...). When the loan ends before a whole number
 * of years, the last row covers only the remaining months.
 */
export function calculateMortgage(input: MortgageInput): MortgageResult {
  const totalMonths = Math.round(input.months);
  const schedule = rateSchedule(input);
  const prepayments = input.prepayments ?? [];
  const byMonth = new Map<number, Prepayment[]>();
  for (const p of prepayments) byMonth.set(p.month, [...(byMonth.get(p.month) ?? []), p]);
  const epsilon = 1e-6;

  let balance = input.loanAmount;
  let month = 0;
  let endMonth = totalMonths;
  let payment = 0;
  let totalPaid = 0;
  let totalInterest = 0;
  let totalPrepaid = 0;
  const stages: MortgageStage[] = [];
  const rows: MortgageYearRow[] = [];
  let yearMonths: MortgageMonthRow[] = [];

  for (const { untilMonth, annualRate } of schedule) {
    if (month >= endMonth) break;
    payment = frenchPayment(balance, annualRate, endMonth - month);
    stages.push({
      fromMonth: month + 1,
      toMonth: Math.min(untilMonth, endMonth),
      annualRate,
      monthlyPayment: payment,
    });
    const i = annualRate / 12;

    while (month < Math.min(untilMonth, endMonth)) {
      month++;
      const interest = balance * i;
      const principal = month === endMonth ? balance : Math.min(payment - interest, balance);
      balance -= principal;

      let prepaid = 0;
      for (const p of byMonth.get(month) ?? []) {
        if (balance <= epsilon) break;
        const amount = Math.min(p.amount, balance);
        balance -= amount;
        prepaid += amount;
        if (balance <= epsilon) break;
        if (p.mode === "reducePayment") {
          payment = frenchPayment(balance, annualRate, endMonth - month);
        } else {
          const left = instalmentsFor(balance, i, payment);
          if (left !== null) endMonth = Math.min(endMonth, month + left);
        }
      }
      if (balance <= epsilon) {
        balance = 0;
        endMonth = month;
      }

      totalPaid += principal + interest + prepaid;
      totalInterest += interest;
      totalPrepaid += prepaid;
      yearMonths.push({
        month,
        payment: principal + interest,
        interest,
        principal,
        prepaid,
        remaining: balance,
      });

      if (month % 12 === 0 || month === endMonth) {
        const sum = (f: (m: MortgageMonthRow) => number) =>
          yearMonths.reduce((acc, m) => acc + f(m), 0);
        rows.push({
          year: Math.ceil(month / 12),
          paid: sum((m) => m.payment),
          interest: sum((m) => m.interest),
          principal: sum((m) => m.principal + m.prepaid),
          prepaid: sum((m) => m.prepaid),
          remaining: balance,
          months: yearMonths,
        });
        yearMonths = [];
      }
    }
  }

  const withoutPrepayments =
    prepayments.length > 0 ? calculateMortgage({ ...input, prepayments: [] }) : null;

  return {
    stages,
    totalPaid,
    totalInterest,
    totalPrepaid,
    monthsPaid: month,
    finalPayment: payment,
    rows,
    withoutPrepayments: withoutPrepayments && {
      totalInterest: withoutPrepayments.totalInterest,
      monthsPaid: withoutPrepayments.monthsPaid,
    },
  };
}
