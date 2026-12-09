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

/** `fraction` is 0.1234 for 12,34 %. */
export function formatPercent(fraction: number): string {
  return percentFormatter.format(fraction);
}
