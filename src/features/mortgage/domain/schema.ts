import { z } from "zod";
import { zNumber } from "@/lib/number-input";
import { RATE_TYPES, type MortgageInput } from "./mortgage";

export const TERM_UNITS = ["years", "months"] as const;
export type TermUnit = (typeof TERM_UNITS)[number];

/** Longest term accepted: 40 years (480 monthly instalments). */
export const MAX_TERM_MONTHS = 480;

export const mortgageFormSchema = z
  .object({
    homePrice: zNumber((n) => n.min(0, "No puede ser negativo").max(1e9, "Importe demasiado alto")),
    loanAmount: zNumber((n) => n.min(1_000, "Mínimo 1.000 €").max(1e9, "Importe demasiado alto")),
    term: zNumber((n) => n.int("Debe ser un número entero").min(1, "Debe ser al menos 1")),
    termUnit: z.enum(TERM_UNITS),
    rateType: z.enum(RATE_TYPES),
    fixedRatePct: zNumber((n) => n.min(0, "No puede ser negativo").max(20, "Máximo 20 %")),
    fixedYears: zNumber((n) =>
      n.int("Debe ser un número entero").min(1, "Mínimo 1 año").max(39, "Máximo 39 años"),
    ),
    euriborPct: zNumber((n) => n.min(-1, "Mínimo -1 %").max(10, "Máximo 10 %")),
    spreadPct: zNumber((n) => n.min(0, "No puede ser negativo").max(10, "Máximo 10 %")),
    monthlyIncome: zNumber((n) =>
      n.min(0, "No puede ser negativo").max(1e7, "Importe demasiado alto"),
    ),
  })
  .superRefine((value, ctx) => {
    const months = termInMonths(value);
    if (months > MAX_TERM_MONTHS) {
      ctx.addIssue({
        code: "custom",
        path: ["term"],
        message: value.termUnit === "years" ? "Máximo 40 años" : "Máximo 480 meses (40 años)",
      });
    }
    if (value.rateType === "mixed" && value.fixedYears * 12 >= months) {
      ctx.addIssue({
        code: "custom",
        path: ["fixedYears"],
        message: "El tramo fijo debe ser más corto que el plazo total",
      });
    }
    if (value.homePrice > 0 && value.loanAmount > value.homePrice * 1.2) {
      ctx.addIssue({
        code: "custom",
        path: ["loanAmount"],
        message: "El préstamo supera con mucho el precio de la vivienda",
      });
    }
  });

export type MortgageForm = z.infer<typeof mortgageFormSchema>;

export const MORTGAGE_DEFAULTS: MortgageForm = {
  homePrice: 250_000,
  loanAmount: 200_000,
  term: 30,
  termUnit: "years",
  rateType: "fixed",
  fixedRatePct: 2.75,
  fixedYears: 10,
  euriborPct: 2.25,
  spreadPct: 0.75,
  monthlyIncome: 0,
};

export function termInMonths(form: { readonly term: number; readonly termUnit: TermUnit }): number {
  return form.termUnit === "years" ? form.term * 12 : form.term;
}

/** "30 años", "306 meses (25 años y 6 meses)". */
export function describeTerm(months: number): string {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const y = `${years} ${years === 1 ? "año" : "años"}`;
  const m = `${rest} ${rest === 1 ? "mes" : "meses"}`;
  if (rest === 0) return y;
  if (years === 0) return m;
  return `${y} y ${m}`;
}

export function toDomainInput(form: MortgageForm): MortgageInput {
  return {
    loanAmount: form.loanAmount,
    months: termInMonths(form),
    rateType: form.rateType,
    fixedRate: form.fixedRatePct / 100,
    fixedYears: form.fixedYears,
    euribor: form.euriborPct / 100,
    spread: form.spreadPct / 100,
  };
}
