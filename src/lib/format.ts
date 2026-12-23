// es-ES omits the thousands separator in 4-digit numbers ("1628,89 €"); in tables that mixes
// "1628,89" with "10.685,69", so grouping is forced for consistent columns.
const ALWAYS = { useGrouping: "always" } as unknown as Intl.NumberFormatOptions;

const eurFormatter = new Intl.NumberFormat("es-ES", {
  ...ALWAYS,
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const eurNoDecimals = new Intl.NumberFormat("es-ES", {
  ...ALWAYS,
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

const percentFormatter = new Intl.NumberFormat("es-ES", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactEur = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  notation: "compact",
  maximumFractionDigits: 1,
});

export function formatEur(value: number): string {
  return eurFormatter.format(value);
}

export function formatEurRounded(value: number): string {
  return eurNoDecimals.format(value);
}

export function formatEurCompact(value: number): string {
  return compactEur.format(value);
}

const rateFormatter = new Intl.NumberFormat("es-ES", {
  style: "percent",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Tax rates as the law writes them: 0.19 -> "19 %", 0.185 -> "18,5 %". */
export function formatRate(fraction: number): string {
  return rateFormatter.format(fraction);
}

/** `fraction` is 0.1234 for 12,34 %. */
export function formatPercent(fraction: number): string {
  return percentFormatter.format(fraction);
}

const dateFormatter = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** "2026-09-10" -> "10 de septiembre de 2026". */
export function formatIsoDate(iso: string): string {
  return dateFormatter.format(new Date(`${iso}T00:00:00Z`));
}

/** Spanish month names, January first. */
export const MONTH_NAMES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const;
