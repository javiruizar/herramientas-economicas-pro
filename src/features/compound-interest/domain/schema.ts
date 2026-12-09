import { z } from "zod";
import { zNumber } from "@/lib/number-input";
import {
  COMPOUNDING_FREQUENCIES,
  CONTRIBUTION_FREQUENCIES,
  CONTRIBUTION_TIMINGS,
  type CompoundInterestInput,
} from "./compound-interest";

/**
 * Form / URL values. Percentages are typed as the user sees them (7 = 7 %) and converted to
 * fractions in `toDomainInput`.
 */
export const compoundInterestFormSchema = z.object({
  initialCapital: zNumber((n) =>
    n.min(0, "No puede ser negativo").max(1e10, "Importe demasiado alto"),
  ),
  contribution: zNumber((n) =>
    n.min(0, "No puede ser negativa").max(1e9, "Importe demasiado alto"),
  ),
  contributionFrequency: z.enum(CONTRIBUTION_FREQUENCIES),
  contributionTiming: z.enum(CONTRIBUTION_TIMINGS),
  annualRatePct: zNumber((n) => n.min(-50, "Mínimo -50 %").max(100, "Máximo 100 %")),
  compounding: z.enum(COMPOUNDING_FREQUENCIES),
  years: zNumber((n) =>
    n.int("Debe ser un número entero de años").min(1, "Mínimo 1 año").max(100, "Máximo 100 años"),
  ),
  inflationPct: zNumber((n) => n.min(-10, "Mínimo -10 %").max(50, "Máximo 50 %")),
  annualFeePct: zNumber((n) => n.min(0, "No puede ser negativa").max(10, "Máximo 10 %")),
});

export type CompoundInterestForm = z.infer<typeof compoundInterestFormSchema>;

export const COMPOUND_INTEREST_DEFAULTS: CompoundInterestForm = {
  initialCapital: 10_000,
  contribution: 200,
  contributionFrequency: "monthly",
  contributionTiming: "end",
  annualRatePct: 7,
  compounding: "annual",
  years: 20,
  inflationPct: 2,
  annualFeePct: 0,
};

export function toDomainInput(form: CompoundInterestForm): CompoundInterestInput {
  return {
    initialCapital: form.initialCapital,
    contribution: form.contribution,
    contributionFrequency: form.contributionFrequency,
    contributionTiming: form.contributionTiming,
    annualRate: form.annualRatePct / 100,
    compounding: form.compounding,
    years: form.years,
    inflationRate: form.inflationPct / 100,
    annualFee: form.annualFeePct / 100,
  };
}
