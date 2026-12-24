import { z } from "zod";
import { zNumber } from "@/lib/number-input";
import { TERM_UNITS, termInMonths } from "@/lib/term";
import { EURIBOR_REVIEWS, PREPAYMENT_MODES, RATE_TYPES, type MortgageInput } from "./mortgage";

/** Longest term accepted: 40 years (480 monthly instalments). */
export const MAX_TERM_MONTHS = 480;
export const MAX_PREPAYMENTS = 30;

const prepaymentSchema = z.object({
  month: zNumber((n) => n.int("Debe ser un número entero").min(1, "Debe ser al menos 1")),
  amount: zNumber((n) => n.positive("Debe ser mayor que 0").max(1e9, "Importe demasiado alto")),
  mode: z.enum(PREPAYMENT_MODES),
});

const euriborSchema = zNumber((n) => n.min(-1, "Mínimo -1 %").max(10, "Máximo 10 %"));

const euriborEstimateSchema = z.object({
  month: z.number().int().min(1),
  euriborPct: euriborSchema,
});

export const mortgageFormSchema = z
  .object({
    loanAmount: zNumber((n) => n.min(1_000, "Mínimo 1.000 €").max(1e9, "Importe demasiado alto")),
    term: zNumber((n) => n.int("Debe ser un número entero").min(1, "Debe ser al menos 1")),
    termUnit: z.enum(TERM_UNITS),
    rateType: z.enum(RATE_TYPES),
    fixedRatePct: zNumber((n) => n.min(0, "No puede ser negativo").max(20, "Máximo 20 %")),
    fixedYears: zNumber((n) =>
      n.int("Debe ser un número entero").min(1, "Mínimo 1 año").max(39, "Máximo 39 años"),
    ),
    euriborPct: euriborSchema,
    euriborReview: z.enum(EURIBOR_REVIEWS).default("constant"),
    euriborEstimates: z.array(euriborEstimateSchema).max(MAX_TERM_MONTHS).default([]),
    spreadPct: zNumber((n) => n.min(0, "No puede ser negativo").max(10, "Máximo 10 %")),
    prepayments: z.array(prepaymentSchema).max(MAX_PREPAYMENTS).default([]),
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
    value.prepayments.forEach((p, index) => {
      if (p.month >= months) {
        ctx.addIssue({
          code: "custom",
          path: ["prepayments", index, "month"],
          message: `Debe ser anterior a la última cuota (la ${months})`,
        });
      }
      if (p.amount > value.loanAmount) {
        ctx.addIssue({
          code: "custom",
          path: ["prepayments", index, "amount"],
          message: "No puede superar el importe del préstamo",
        });
      }
    });
  });

export type MortgageForm = z.infer<typeof mortgageFormSchema>;

export const MORTGAGE_DEFAULTS: Omit<MortgageForm, "prepayments" | "euriborEstimates"> = {
  loanAmount: 200_000,
  term: 30,
  termUnit: "years",
  rateType: "fixed",
  fixedRatePct: 2.75,
  fixedYears: 10,
  euriborPct: 2.25,
  spreadPct: 0.75,
  euriborReview: "constant",
};

export function toDomainInput(form: MortgageForm): MortgageInput {
  return {
    loanAmount: form.loanAmount,
    months: termInMonths(form),
    rateType: form.rateType,
    fixedRate: form.fixedRatePct / 100,
    fixedYears: form.fixedYears,
    euribor: form.euriborPct / 100,
    spread: form.spreadPct / 100,
    euriborReview: form.euriborReview,
    euriborEstimates: form.euriborEstimates.map((e) => ({
      month: e.month,
      euribor: e.euriborPct / 100,
    })),
    prepayments: form.prepayments,
  };
}
