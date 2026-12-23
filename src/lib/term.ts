import { parseLocaleNumber } from "./number-input";
import type { RawValues } from "./url-state";

/** Unit in which the user types a term (mortgage, savings plan...). */
export const TERM_UNITS = ["years", "months"] as const;
export type TermUnit = (typeof TERM_UNITS)[number];

export function termInMonths(form: { readonly term: number; readonly termUnit: TermUnit }): number {
  return form.termUnit === "years" ? form.term * 12 : form.term;
}

/** "30 años", "25 años y 6 meses", "7 meses". */
export function describeTerm(months: number): string {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const y = `${years} ${years === 1 ? "año" : "años"}`;
  const m = `${rest} ${rest === 1 ? "mes" : "meses"}`;
  if (rest === 0) return y;
  if (years === 0) return m;
  return `${y} y ${m}`;
}

/**
 * Converts the typed `term` when its unit changes so the term stays the same: 30 años -> 360 meses.
 * From months to years it rounds to whole years (306 meses -> 26 años).
 */
export function convertTerm(raw: RawValues, unit: TermUnit): RawValues {
  if (raw.termUnit === unit) return raw;
  const value = parseLocaleNumber(raw.term ?? "");
  if (!Number.isInteger(value) || value <= 0) return { ...raw, termUnit: unit };
  const converted = unit === "months" ? value * 12 : Math.max(1, Math.round(value / 12));
  return { ...raw, termUnit: unit, term: String(converted) };
}
