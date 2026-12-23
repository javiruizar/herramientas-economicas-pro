import { round2, scaleBreakdown, truncate2, type ScaleBreakdown } from "@/lib/money";
import { hasLaPalmaDeduction, hasSixtyPercentDeduction } from "./ceuta-melilla";
import { netEarnedIncome, type NetEarnedIncome } from "./earned-income";
import type { FiscalYearParams } from "./params/types";
import {
  personalFamilyMinimum,
  qualifyingChildren,
  type PersonalFamilyMinimumBreakdown,
} from "./personal-family-minimum";
import type { NetSalaryInput } from "./types";

export interface WithholdingResult {
  readonly earned: NetEarnedIncome;
  /** Reductions specific to the withholding base (more than two descendants). */
  readonly otherReductions: number;
  /** Base para calcular el tipo de retención. */
  readonly base: number;
  readonly minimum: PersonalFamilyMinimumBreakdown;
  /** True when the income is below the art. 81 RIRPF limit and no withholding applies. */
  readonly exempt: boolean;
  /** Withholding scale applied to the base (cuota 1 in the AEAT algorithm). `null` if exempt. */
  readonly quotaOnBase: ScaleBreakdown | null;
  /** Withholding scale applied to the personal and family minimum (cuota 2). `null` if exempt. */
  readonly quotaOnMinimum: ScaleBreakdown | null;
  /** Quota before the art. 85.3 RIRPF limit; equals `quota` unless `limitApplied`. */
  readonly quotaBeforeLimit: number;
  /** True when the 43 % limit reduced the quota. */
  readonly limitApplied: boolean;
  /**
   * Ceuta, Melilla and La Palma: the quota is reduced by 60 % (art. 80.2 RIRPF and D.A. 57ª LIRPF).
   * 0 elsewhere.
   */
  readonly ceutaMelillaReduction: number;
  /**
   * La Palma: date (ISO) from which the reduced rate applies; earlier payments of the year kept the
   * ordinary rate (D.A. 57ª.2 LIRPF). `null` otherwise.
   */
  readonly reducedFrom: string | null;
  /** Quota used for the rate, after the limit and the Ceuta, Melilla or La Palma reduction. */
  readonly quota: number;
  /** Withholding rate as a fraction, truncated to two decimals of a percent (17,85 % -> 0.1785). */
  readonly rate: number;
  /** Annual amount withheld. */
  readonly amount: number;
}

function exemptionLimit(
  input: NetSalaryInput,
  numDescendants: number,
  p: FiscalYearParams["withholding"],
): number | null {
  const row = p.exemptionLimits[input.familySituation];
  return row[Math.min(numDescendants, 2)] ?? null;
}

/**
 * Withholding rate applied in the payroll (retención a cuenta del IRPF), following the AEAT
 * algorithm for the fiscal year without the regularisation branches.
 * It does not depend on the region (the withholding scale and minimums are the same in all of
 * territorio común), except for the 60 % reduction of residents working in Ceuta, Melilla or La
 * Palma. For La Palma the reduction only applies to payments made from `laPalmaFrom`; this returns
 * the reduced rate, which the payer applies from that date on.
 */
export function withholding(
  input: NetSalaryInput,
  contributions: number,
  p: FiscalYearParams,
): WithholdingResult {
  const gross = input.grossAnnual;
  const earned = netEarnedIncome(
    gross,
    contributions,
    input.disability,
    input.reducedMobility,
    p.stateIncomeTax,
  );
  const numDescendants = qualifyingChildren(input.children).length;

  const otherReductions = numDescendants > 2 ? p.withholding.moreThanTwoDescendantsReduction : 0;
  const base = Math.max(0, earned.reducedNetIncome - otherReductions);

  // The withholding uses the state minimums, never the regional ones.
  const minimum = personalFamilyMinimum(input, p.stateIncomeTax.minimums);

  const limit = exemptionLimit(input, numDescendants, p.withholding);
  const exempt = limit !== null && gross <= limit;

  if (exempt) {
    return {
      earned,
      otherReductions,
      base,
      minimum,
      exempt,
      quotaOnBase: null,
      quotaOnMinimum: null,
      quotaBeforeLimit: 0,
      limitApplied: false,
      ceutaMelillaReduction: 0,
      reducedFrom: null,
      quota: 0,
      rate: 0,
      amount: 0,
    };
  }

  const quotaOnBase = scaleBreakdown(base, p.withholding.scale);
  const quotaOnMinimum = scaleBreakdown(minimum.total, p.withholding.scale);
  const quotaBeforeLimit = Math.max(0, quotaOnBase.total - quotaOnMinimum.total);

  // Art. 85.3 RIRPF: cap at 43 % of the income above the exemption limit.
  let limitedQuota = quotaBeforeLimit;
  if (limit !== null && gross <= p.withholding.maxRateOverExemptionIncomeLimit) {
    limitedQuota = Math.min(
      limitedQuota,
      Math.max(0, (gross - limit) * p.withholding.maxRateOverExemption),
    );
  }
  const limitApplied = limitedQuota < quotaBeforeLimit;

  // Ceuta, Melilla and La Palma: DIFERENCIA POSITIVA = CUOTA × 0,40.
  const ceutaMelilla = hasSixtyPercentDeduction(input, p);
  const quota = ceutaMelilla ? limitedQuota * p.withholding.ceutaMelillaQuotaFactor : limitedQuota;

  let ratePct = truncate2((quota / gross) * 100);
  if (input.contractType === "shortTemporary") {
    const minRate = ceutaMelilla
      ? p.withholding.minRateShortContractCeutaMelilla
      : p.withholding.minRateShortContract;
    ratePct = Math.max(ratePct, minRate * 100);
  }

  const rate = ratePct / 100;
  return {
    earned,
    otherReductions,
    base,
    minimum,
    exempt,
    quotaOnBase,
    quotaOnMinimum,
    quotaBeforeLimit,
    limitApplied,
    ceutaMelillaReduction: limitedQuota - quota,
    reducedFrom: hasLaPalmaDeduction(input, p) ? p.withholding.laPalmaFrom : null,
    quota,
    rate,
    amount: round2((gross * ratePct) / 100),
  };
}
