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

const CONTRIBUTIONS_PER_YEAR: Record<ContributionFrequency, number> = {
  monthly: 12,
  annual: 1,
};

export interface CompoundInterestInput {
  readonly initialCapital: number;
  readonly contribution: number;
  readonly contributionFrequency: ContributionFrequency;
  readonly contributionTiming: ContributionTiming;
  /** Nominal annual rate as a fraction (0.07 = 7 %). */
  readonly annualRate: number;
  readonly compounding: CompoundingFrequency;
  readonly years: number;
  /** Expected annual inflation as a fraction, used to express results in today's euros. */
  readonly inflationRate: number;
  /** Annual fee over the balance as a fraction (e.g. TER of a fund). */
  readonly annualFee: number;
}

export interface YearRow {
  readonly year: number;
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

export function calculateCompoundInterest(input: CompoundInterestInput): CompoundInterestResult {
  const p = CONTRIBUTIONS_PER_YEAR[input.contributionFrequency];
  const rate = periodRate(input.annualRate, input.compounding, p);
  const feeFactor = (1 - input.annualFee) ** (1 / p);
  const years = Math.floor(input.years);

  let balance = input.initialCapital;
  let contributed = input.initialCapital;
  let interest = 0;
  let fees = 0;

  const rows: YearRow[] = [{ year: 0, contributed, interest, fees, balance, realBalance: balance }];

  for (let year = 1; year <= years; year++) {
    for (let period = 0; period < p; period++) {
      if (input.contributionTiming === "start") {
        balance += input.contribution;
        contributed += input.contribution;
      }

      const periodInterest = balance * rate;
      balance += periodInterest;
      interest += periodInterest;

      const periodFee = balance * (1 - feeFactor);
      balance -= periodFee;
      fees += periodFee;

      if (input.contributionTiming === "end") {
        balance += input.contribution;
        contributed += input.contribution;
      }
    }

    rows.push({
      year,
      contributed,
      interest,
      fees,
      balance,
      realBalance: balance / (1 + input.inflationRate) ** year,
    });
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
