import { annualTax, type AnnualTaxResult } from "./annual-tax";
import { getRegionalParams, getYearParams } from "./params";
import { regularization, type RegularizationResult } from "./regularization";
import { socialSecurity, type SocialSecurityBreakdown } from "./social-security";
import type { NetSalaryInput } from "./types";
import { withholding, type WithholdingResult } from "./withholding";

export interface NetSalaryResult {
  readonly socialSecurity: SocialSecurityBreakdown;
  readonly withholding: WithholdingResult;
  /** `null` when the region has no data yet (only the withholding is computed then). */
  readonly annualTax: AnnualTaxResult | null;
  /** Money received during the year: gross - contributions - withholding. */
  readonly netAnnual: number;
  /** Net amount of an ordinary monthly payment. */
  readonly netOrdinaryPayment: number;
  /** Net amount of each extra payment (only with 14 payments). */
  readonly netExtraPayment: number | null;
  /** Positive: to pay in the tax return. Negative: refund. `null` if the annual tax is unknown. */
  readonly taxReturnBalance: number | null;
  /** Total cost for the employer, excluding work accident insurance (AT/EP). */
  readonly employerCost: number;
  /**
   * Salary change during the year: the regularised rate and the payslips with it. The other fields
   * describe a whole year with the current salary. `null` without a change.
   */
  readonly regularization:
    | (RegularizationResult & {
        readonly netOrdinaryPayment: number;
        readonly netExtraPayment: number | null;
      })
    | null;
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

  const ss = socialSecurity(input.grossAnnual, input.contractType, params.socialSecurity);
  const wh = withholding(input, ss.total, params);
  const regional = getRegionalParams(input.year, input.region);
  const tax = regional ? annualTax(input, ss.total, params, regional) : null;

  // Contributions are paid every month on the prorated base; extra payments carry no contributions.
  const grossPayment = input.grossAnnual / input.payments;
  const monthlyContributions = ss.total / 12;
  const paymentWithholding = grossPayment * wh.rate;

  const reg = input.salaryChange ? regularization(input, input.salaryChange, params) : null;

  return {
    socialSecurity: ss,
    withholding: wh,
    annualTax: tax,
    netAnnual: input.grossAnnual - ss.total - wh.amount,
    netOrdinaryPayment: grossPayment - monthlyContributions - paymentWithholding,
    netExtraPayment: input.payments === 14 ? grossPayment - paymentWithholding : null,
    taxReturnBalance: tax ? tax.total - wh.amount : null,
    employerCost: input.grossAnnual + ss.employerTotal,
    regularization: reg && {
      ...reg,
      netOrdinaryPayment: grossPayment * (1 - reg.rate) - monthlyContributions,
      netExtraPayment: input.payments === 14 ? grossPayment * (1 - reg.rate) : null,
    },
  };
}
