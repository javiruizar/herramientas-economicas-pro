export const CONTRIBUTION_FREQUENCIES = ["monthly", "annual"] as const;
export type ContributionFrequency = (typeof CONTRIBUTION_FREQUENCIES)[number];

export const CONTRIBUTION_TIMINGS = ["start", "end"] as const;
export type ContributionTiming = (typeof CONTRIBUTION_TIMINGS)[number];

export const COMPOUNDING_FREQUENCIES = [
  "annual",
  "semiannual",
  "quarterly",
  "monthly",
  "daily",
] as const;
export type CompoundingFrequency = (typeof COMPOUNDING_FREQUENCIES)[number];

const COMPOUNDINGS_PER_YEAR: Record<CompoundingFrequency, number> = {
  annual: 1,
  semiannual: 2,
  quarterly: 4,
  monthly: 12,
  daily: 365,
};

export interface CompoundInterestInput {
  readonly initialCapital: number;
  readonly contribution: number;
  readonly contributionFrequency: ContributionFrequency;
  readonly contributionTiming: ContributionTiming;
  /** Nominal annual rate as a fraction (0.07 = 7 %). */
  readonly annualRate: number;
  readonly compounding: CompoundingFrequency;
  /** Term in months. */
  readonly months: number;
  /** Expected annual inflation as a fraction, used to express results in today's euros. */
  readonly inflationRate: number;
  /** Annual fee over the balance as a fraction (e.g. TER of a fund). */
  readonly annualFee: number;
}

export interface YearRow {
  /** Year of the investment (1 = months 1-12). The last row may cover only part of a year. */
  readonly year: number;
  /** Months elapsed since the start: 12 × year, except in a partial last year. */
  readonly months: number;
  /** Money put in so far (initial capital + contributions). */
  readonly contributed: number;
  /** Gross interest earned so far. */
  readonly interest: number;
  /** Fees paid so far. */
  readonly fees: number;
  readonly balance: number;
  /** Balance expressed in euros of year 0 (purchasing power). */
  readonly realBalance: number;
}

export interface CompoundInterestResult {
  readonly finalBalance: number;
  readonly realFinalBalance: number;
  readonly totalContributed: number;
  readonly grossInterest: number;
  readonly totalFees: number;
  /** finalBalance - totalContributed: what the money actually earned after fees. */
  readonly netGain: number;
  /** Effective annual rate (TAE) implied by the nominal rate and the compounding frequency. */
  readonly effectiveAnnualRate: number;
  readonly rows: readonly YearRow[];
}

/** TAE: (1 + r/m)^m - 1 */
export function effectiveAnnualRate(annualRate: number, compounding: CompoundingFrequency): number {
  const m = COMPOUNDINGS_PER_YEAR[compounding];
  return (1 + annualRate / m) ** m - 1;
}

/**
 * Rate for one contribution period, equivalent to the nominal rate compounded `compounding`
 * times per year: (1 + r/m)^(m/p) - 1.
 *
 * When contributions happen more often than compounding (e.g. monthly contributions with annual
 * compounding) this uses the equivalent rate instead of simple interest inside the compounding
 * period: the usual simplification in financial simulators (see docs/adr/0004-compound-interest-model.md).
 */
export function periodRate(
  annualRate: number,
  compounding: CompoundingFrequency,
  periodsPerYear: number,
): number {
  const m = COMPOUNDINGS_PER_YEAR[compounding];
  return (1 + annualRate / m) ** (m / periodsPerYear) - 1;
}

/**
 * Simulates month by month with the equivalent monthly rate, so the term can be any number of
 * months. Annual contributions happen in the first month of each investment year ("start") or in
 * its last month ("end"): in a partial last year only the "start" contribution happens.
 */
export function calculateCompoundInterest(input: CompoundInterestInput): CompoundInterestResult {
  const rate = periodRate(input.annualRate, input.compounding, 12);
  const feeFactor = (1 - input.annualFee) ** (1 / 12);
  const totalMonths = Math.floor(input.months);
  const contributesIn = (month: number): boolean =>
    input.contributionFrequency === "monthly" ||
    (input.contributionTiming === "start" ? month % 12 === 0 : month % 12 === 11);

  let balance = input.initialCapital;
  let contributed = input.initialCapital;
  let interest = 0;
  let fees = 0;

  const row = (months: number): YearRow => ({
    year: Math.ceil(months / 12),
    months,
    contributed,
    interest,
    fees,
    balance,
    realBalance: balance / (1 + input.inflationRate) ** (months / 12),
  });

  const rows: YearRow[] = [row(0)];

  for (let month = 0; month < totalMonths; month++) {
    const contributes = contributesIn(month);
    if (contributes && input.contributionTiming === "start") {
      balance += input.contribution;
      contributed += input.contribution;
    }

    const monthInterest = balance * rate;
    balance += monthInterest;
    interest += monthInterest;

    const monthFee = balance * (1 - feeFactor);
    balance -= monthFee;
    fees += monthFee;

    if (contributes && input.contributionTiming === "end") {
      balance += input.contribution;
      contributed += input.contribution;
    }

    const elapsed = month + 1;
    if (elapsed % 12 === 0 || elapsed === totalMonths) rows.push(row(elapsed));
  }

  const last = rows.at(-1)!;
  return {
    finalBalance: last.balance,
    realFinalBalance: last.realBalance,
    totalContributed: last.contributed,
    grossInterest: last.interest,
    totalFees: last.fees,
    netGain: last.balance - last.contributed,
    effectiveAnnualRate: effectiveAnnualRate(input.annualRate, input.compounding),
    rows,
  };
}
