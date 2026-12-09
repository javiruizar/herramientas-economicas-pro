import { z } from "zod";

/**
 * Parses numbers the way people type them in Spain: "2,75", "200.000", "200.000,50", "1500".
 * Returns NaN for empty or invalid input.
 */
export function parseLocaleNumber(raw: string): number {
  const text = raw.trim().replace(/\s|€|%/g, "");
  if (text === "") return Number.NaN;

  let normalized: string;
  if (text.includes(",")) {
    // Comma is the decimal separator; dots are thousands separators.
    normalized = text.replace(/\./g, "").replace(",", ".");
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(text)) {
    // "200.000" -> thousands separators only.
    normalized = text.replace(/\./g, "");
  } else {
    normalized = text;
  }

  if (!/^-?\d*\.?\d+$|^-?\d+\.?$/.test(normalized)) return Number.NaN;
  return Number(normalized);
}

/**
 * Zod number that accepts Spanish formatted strings (from inputs and URLs) as well as numbers.
 * Pass `refine` to add constraints: `zNumber((n) => n.min(0).max(10))`.
 */
export function zNumber<T extends z.ZodType<number> = z.ZodNumber>(refine?: (n: z.ZodNumber) => T) {
  const base = z.number({ error: "Introduce un número válido" });
  return z.preprocess(
    (value) => (typeof value === "string" ? parseLocaleNumber(value) : value),
    refine ? refine(base) : base,
  );
}

/** Formats a number for an input field: "2,75", "200000". */
export function toInputString(value: number): string {
  return String(value).replace(".", ",");
}
