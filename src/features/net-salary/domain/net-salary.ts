import { annualTax, type AnnualTaxResult } from "./annual-tax";
import { getRegionalParams, getYearParams } from "./params";
import { regularization, type RegularizationResult } from "./regularization";
import { socialSecurity, type SocialSecurityBreakdown } from "./social-security";
import type { NetSalaryInput } from "./types";
import { withholding, type WithholdingResult } from "./withholding";

export interface NetSalaryResult {
  /**
   * Gross salary received this year. Equal to the annual gross unless the salary changed during
   * the year without arrears: then the months before the change count at the previous salary.
   */
  readonly grossYear: number;
  /** Contributions of the year (on `grossYear`). */
  readonly socialSecurity: SocialSecurityBreakdown;
  /**
   * Withholding computed on `grossYear`. With a salary change its quota is the new annual quota of
   * the regularisation (IMPORTEREG), but its rate is not the one applied: see `rate`.
   */
  readonly withholding: WithholdingResult;
  /** Withholding rate applied in the current payslips (the regularised one after a change). */
  readonly rate: number;
  /** Total withholding of the year. */
  readonly withheldYear: number;
  /** `null` when the region has no data yet (only the withholding is computed then). */
  readonly annualTax: AnnualTaxResult | null;
  /** Money received during the year: gross - contributions - withholding. */
  readonly netAnnual: number;
  /** Net amount of an ordinary monthly payment with the current salary and rate. */
  readonly netOrdinaryPayment: number;
  /** Net amount of each extra payment (only with 14 payments). */
  readonly netExtraPayment: number | null;
  /** Positive: to pay in the tax return. Negative: refund. `null` if the annual tax is unknown. */
  readonly taxReturnBalance: number | null;
  /** Total cost for the employer of a whole year with the current salary, excluding AT/EP. */
  readonly employerCost: number;
  /** Salary change during the year: how the rate was regularised. `null` without a change. */
  readonly regularization: RegularizationResult | null;
  /** Payslips before the salary change (previous salary and rate). `null` without a change. */
  readonly previousPayment: {
    readonly rate: number;
    readonly netOrdinaryPayment: number;
    readonly netExtraPayment: number | null;
  } | null;
}

export class UnsupportedYearError extends Error {
  constructor(year: number) {
    super(`No fiscal data for ${year}`);
    this.name = "UnsupportedYearError";
  }
}

export function calculateNetSalary(input: NetSalaryInput): NetSalaryResult {
  const params = getYearParams(input.year);
  if (!params) throw new UnsupportedYearError(input.year);

  // Payslips from now on: current salary, contributions every month on the prorated base, extra
  // payments without contributions.
  const current = socialSecurity(input.grossAnnual, input.contractType, params.socialSecurity);
  const reg = input.salaryChange ? regularization(input, input.salaryChange, params) : null;

  // The year as a whole: with a change, the gross actually received and its withholding.
  const grossYear = reg ? reg.yearGross : input.grossAnnual;
  const yearInput = { ...input, grossAnnual: grossYear };
  const ss = reg ? socialSecurity(grossYear, input.contractType, params.socialSecurity) : current;
  const wh = reg ? reg.year : withholding(input, ss.total, params);
  const rate = reg ? reg.rate : wh.rate;
  const withheldYear = reg ? reg.amount : wh.amount;
  const regional = getRegionalParams(input.year, input.region);
  const tax = regional ? annualTax(yearInput, ss.total, params, regional) : null;

  const grossPayment = input.grossAnnual / input.payments;
  const paymentWithholding = grossPayment * rate;
  const previousPayment = (() => {
    if (!reg) return null;
    const previousGross = reg.change.previousGrossAnnual;
    const ssBefore = socialSecurity(previousGross, input.contractType, params.socialSecurity);
    const payment = (previousGross / input.payments) * (1 - reg.previous.rate);
    return {
      rate: reg.previous.rate,
      netOrdinaryPayment: payment - ssBefore.total / 12,
      netExtraPayment: input.payments === 14 ? payment : null,
    };
  })();

  return {
    grossYear,
    socialSecurity: ss,
    withholding: wh,
    rate,
    withheldYear,
    annualTax: tax,
    netAnnual: grossYear - ss.total - withheldYear,
    netOrdinaryPayment: grossPayment - current.total / 12 - paymentWithholding,
    netExtraPayment: input.payments === 14 ? grossPayment - paymentWithholding : null,
    taxReturnBalance: tax ? tax.total - withheldYear : null,
    employerCost: input.grossAnnual + current.employerTotal,
    regularization: reg,
    previousPayment,
  };
}
