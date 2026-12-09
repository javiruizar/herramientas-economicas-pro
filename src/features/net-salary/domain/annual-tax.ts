import { applyScale } from "@/lib/money";
import { netEarnedIncome, type NetEarnedIncome } from "./earned-income";
import type { FiscalYearParams, RegionalIncomeTaxParams } from "./params/types";
import {
  personalFamilyMinimum,
  type PersonalFamilyMinimumBreakdown,
} from "./personal-family-minimum";
import type { NetSalaryInput } from "./types";

export interface AnnualTaxResult {
  readonly earned: NetEarnedIncome;
  /** Base liquidable general (only earned income is considered). */
  readonly taxableBase: number;
  readonly stateMinimum: PersonalFamilyMinimumBreakdown;
  readonly regionalMinimum: PersonalFamilyMinimumBreakdown;
  readonly stateQuota: number;
  readonly regionalQuota: number;
  /** D.A. 61ª LIRPF deduction for low earned income. */
  readonly lowIncomeDeduction: number;
  /** Cuota líquida total estimate. */
  readonly total: number;
}

function quotaAfterMinimum(
  base: number,
  minimum: number,
  scale: Parameters<typeof applyScale>[1],
): number {
  // Art. 63 LIRPF: the scale is applied to the base and, separately, to the part of the base that
  // corresponds to the minimum; the difference is the quota.
  return Math.max(0, applyScale(base, scale) - applyScale(Math.min(minimum, base), scale));
}

export function lowIncomeDeduction(
  gross: number,
  p: FiscalYearParams["stateIncomeTax"]["lowIncomeDeduction"],
): number {
  if (gross >= p.limit) return 0;
  if (gross <= p.fullUntil) return p.maxAmount;
  return Math.max(0, p.maxAmount - p.slope * (gross - p.fullUntil));
}

/**
 * Estimate of the annual income tax due (cuota líquida) for an individual return whose only
 * income is this salary. Regional deductions and other personal circumstances are not included.
 */
export function annualTax(
  input: NetSalaryInput,
  contributions: number,
  p: FiscalYearParams,
  regional: RegionalIncomeTaxParams,
): AnnualTaxResult {
  const earned = netEarnedIncome(
    input.grossAnnual,
    contributions,
    input.disability,
    input.reducedMobility,
    p.stateIncomeTax,
  );
  const taxableBase = earned.reducedNetIncome;

  const stateMinimum = personalFamilyMinimum(input, p.stateIncomeTax.minimums);
  const regionalMinimum = personalFamilyMinimum(input, regional.minimums);

  const stateQuota = quotaAfterMinimum(taxableBase, stateMinimum.total, p.stateIncomeTax.scale);
  const regionalQuota = quotaAfterMinimum(taxableBase, regionalMinimum.total, regional.scale);

  // The deduction cannot exceed the sum of the state and regional quotas (D.A. 61ª.1 LIRPF).
  const deduction = Math.min(
    lowIncomeDeduction(input.grossAnnual, p.stateIncomeTax.lowIncomeDeduction),
    stateQuota + regionalQuota,
  );

  return {
    earned,
    taxableBase,
    stateMinimum,
    regionalMinimum,
    stateQuota,
    regionalQuota,
    lowIncomeDeduction: deduction,
    total: stateQuota + regionalQuota - deduction,
  };
}
