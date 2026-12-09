import { applyScale, round2, truncate2 } from "@/lib/money";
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
    return { earned, otherReductions, base, minimum, exempt, quota: 0, rate: 0, amount: 0 };
  }

  let quota = Math.max(
    0,
    applyScale(base, p.withholding.scale) - applyScale(minimum.total, p.withholding.scale),
  );

  // Art. 85.3 RIRPF: cap at 43 % of the income above the exemption limit.
  if (limit !== null && gross <= p.withholding.maxRateOverExemptionIncomeLimit) {
    quota = Math.min(quota, Math.max(0, (gross - limit) * p.withholding.maxRateOverExemption));
  }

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
    quota,
    rate,
    amount: round2((gross * ratePct) / 100),
  };
}
