import { z } from "zod";
import { zNumber } from "@/lib/number-input";
import { RATE_TYPES, type MortgageInput } from "./mortgage";

export const mortgageFormSchema = z
  .object({
    homePrice: zNumber((n) => n.min(0, "No puede ser negativo").max(1e9, "Importe demasiado alto")),
    loanAmount: zNumber((n) => n.min(1_000, "Mínimo 1.000 €").max(1e9, "Importe demasiado alto")),
    years: zNumber((n) =>
      n.int("Debe ser un número entero").min(1, "Mínimo 1 año").max(40, "Máximo 40 años"),
    ),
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
    if (value.rateType === "mixed" && value.fixedYears >= value.years) {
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
  years: 30,
  rateType: "fixed",
  fixedRatePct: 2.75,
  fixedYears: 10,
  euriborPct: 2.25,
  spreadPct: 0.75,
  monthlyIncome: 0,
};

export function toDomainInput(form: MortgageForm): MortgageInput {
  return {
    loanAmount: form.loanAmount,
    years: form.years,
    rateType: form.rateType,
    fixedRate: form.fixedRatePct / 100,
    fixedYears: form.fixedYears,
    euribor: form.euriborPct / 100,
    spread: form.spreadPct / 100,
  };
}
