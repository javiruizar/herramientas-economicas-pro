import { round2, scaleBreakdown, truncate2, type ScaleBreakdown } from "@/lib/money";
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
 * algorithm for the fiscal year without the regularisation and Ceuta/Melilla/La Palma branches.
 * It does not depend on the region: the withholding scale is the same in all of territorio común.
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
      quota: 0,
      rate: 0,
      amount: 0,
    };
  }

  const quotaOnBase = scaleBreakdown(base, p.withholding.scale);
  const quotaOnMinimum = scaleBreakdown(minimum.total, p.withholding.scale);
  const quotaBeforeLimit = Math.max(0, quotaOnBase.total - quotaOnMinimum.total);

  // Art. 85.3 RIRPF: cap at 43 % of the income above the exemption limit.
  let quota = quotaBeforeLimit;
  if (limit !== null && gross <= p.withholding.maxRateOverExemptionIncomeLimit) {
    quota = Math.min(quota, Math.max(0, (gross - limit) * p.withholding.maxRateOverExemption));
  }
  const limitApplied = quota < quotaBeforeLimit;

  let ratePct = truncate2((quota / gross) * 100);
  if (input.contractType === "shortTemporary") {
    ratePct = Math.max(ratePct, p.withholding.minRateShortContract * 100);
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
    quota,
    rate,
    amount: round2((gross * ratePct) / 100),
  };
}
