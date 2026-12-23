import { applyScale } from "@/lib/money";
import { hasSixtyPercentDeduction } from "./ceuta-melilla";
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
  /**
   * Art. 68.4 LIRPF deduction for income obtained in Ceuta or Melilla, extended to La Palma by
   * D.A. 57ª LIRPF (0 elsewhere).
   */
  readonly ceutaMelillaDeduction: number;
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
 *
 * In Ceuta, Melilla and La Palma the salary earned there is the only income, so the 60 % of art.
 * 68.4 LIRPF
 * applies to the whole state + regional quota. The D.A. 61ª deduction is applied afterwards, on the
 * cuota líquida.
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

  const ceutaMelillaDeduction = hasSixtyPercentDeduction(input, p)
    ? (stateQuota + regionalQuota) * p.stateIncomeTax.ceutaMelillaDeduction
    : 0;
  const liquidQuota = stateQuota + regionalQuota - ceutaMelillaDeduction;

  // D.A. 61ª LIRPF: applied on the cuota líquida total, which it cannot exceed.
  const deduction = Math.min(
    lowIncomeDeduction(input.grossAnnual, p.stateIncomeTax.lowIncomeDeduction),
    liquidQuota,
  );

  return {
    earned,
    taxableBase,
    stateMinimum,
    regionalMinimum,
    stateQuota,
    regionalQuota,
    ceutaMelillaDeduction,
    lowIncomeDeduction: deduction,
    total: liquidQuota - deduction,
  };
}
