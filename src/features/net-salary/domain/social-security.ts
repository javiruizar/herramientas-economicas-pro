import type { SocialSecurityParams } from "./params/types";
import type { ContractType } from "./types";

export interface SocialSecurityBreakdown {
  /** Monthly contribution base (salary prorated over 12 months, capped at the maximum base). */
  readonly monthlyBase: number;
  readonly commonContingencies: number;
  readonly unemployment: number;
  readonly vocationalTraining: number;
  readonly intergenerationalEquity: number;
  readonly solidarity: number;
  /** Annual total paid by the worker. */
  readonly total: number;
  /** Annual employer contributions, excluding work accident insurance (AT/EP), which depends on the activity. */
  readonly employerTotal: number;
}

function solidarityContribution(
  monthlyPay: number,
  brackets: SocialSecurityParams["solidarity"],
  pick: "workerRate" | "employerRate",
): number {
  let total = 0;
  for (const bracket of brackets) {
    if (monthlyPay <= bracket.from) break;
    const upper = bracket.upTo ?? Number.POSITIVE_INFINITY;
    total += (Math.min(monthlyPay, upper) - bracket.from) * bracket[pick];
  }
  return total;
}

/**
 * Worker contributions to the Régimen General. Simplifications (see docs/adr/0005-net-salary-scope.md):
 * the monthly base is gross/12 (extra payments prorated), the group minimum base is not applied
 * (it would only matter for part-time contracts) and work accident (AT/EP) rates, paid only by the
 * employer and dependent on the activity, are left out.
 */
export function socialSecurity(
  grossAnnual: number,
  contractType: ContractType,
  p: SocialSecurityParams,
): SocialSecurityBreakdown {
  const monthlyPay = grossAnnual / 12;
  const monthlyBase = Math.min(monthlyPay, p.maxMonthlyBase);
  const annualBase = monthlyBase * 12;
  const indefinite = contractType === "indefinite";

  const commonContingencies = annualBase * p.worker.commonContingencies;
  const unemployment =
    annualBase * (indefinite ? p.worker.unemploymentIndefinite : p.worker.unemploymentTemporary);
  const vocationalTraining = annualBase * p.worker.vocationalTraining;
  const intergenerationalEquity = annualBase * p.worker.intergenerationalEquity;
  const solidarity = solidarityContribution(monthlyPay, p.solidarity, "workerRate") * 12;

  const employerRate =
    p.employer.commonContingencies +
    (indefinite ? p.employer.unemploymentIndefinite : p.employer.unemploymentTemporary) +
    p.employer.vocationalTraining +
    p.employer.wageGuaranteeFund +
    p.employer.intergenerationalEquity;
  const employerTotal =
    annualBase * employerRate +
    solidarityContribution(monthlyPay, p.solidarity, "employerRate") * 12;

  return {
    monthlyBase,
    commonContingencies,
    unemployment,
    vocationalTraining,
    intergenerationalEquity,
    solidarity,
    total:
      commonContingencies +
      unemployment +
      vocationalTraining +
      intergenerationalEquity +
      solidarity,
    employerTotal,
  };
}
