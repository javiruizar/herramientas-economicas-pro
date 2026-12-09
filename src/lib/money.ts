/**
 * Money helpers. Amounts are plain `number`s in euros (see docs/adr/0003-money-representation.md):
 * calculations keep full precision and rounding only happens where a rule requires it
 * (e.g. the AEAT algorithm's REDONDEAR / TRUNCAR) or when presenting values.
 */

// Small tolerance to absorb binary floating point noise (e.g. 1.005 * 100 = 100.49999...).
const EPSILON = 1e-9;

/** Rounds half away from zero to 2 decimals: 0.005 -> 0.01 (AEAT "REDONDEAR1"). */
export function round2(value: number): number {
  const sign = value < 0 ? -1 : 1;
  return (sign * Math.round(Math.abs(value) * 100 + EPSILON)) / 100;
}

/** Truncates to 2 decimals: 17.85964 -> 17.85 (AEAT "TRUNCAR"). */
export function truncate2(value: number): number {
  const sign = value < 0 ? -1 : 1;
  return (sign * Math.trunc(Math.abs(value) * 100 + EPSILON)) / 100;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * One row of a progressive tax scale, exactly as legal tables publish it:
 * "base liquidable hasta (from) | cuota íntegra (quota) | tipo aplicable (rate)".
 * Using the published cumulative quota (instead of adding brackets up) reproduces the law to the
 * cent, since those quotas are themselves rounded.
 */
export interface ScaleRow {
  readonly from: number;
  readonly quota: number;
  /** Rate as a fraction (0.19 = 19 %). */
  readonly rate: number;
}

function rowFor(base: number, scale: readonly ScaleRow[]): ScaleRow | undefined {
  let found: ScaleRow | undefined;
  for (const row of scale) {
    if (base >= row.from) found = row;
    else break;
  }
  return found;
}

/** Tax for `base`: quota of its row plus the rate applied to the rest of the base. */
export function applyScale(base: number, scale: readonly ScaleRow[]): number {
  if (base <= 0) return 0;
  const row = rowFor(base, scale);
  return row ? row.quota + (base - row.from) * row.rate : 0;
}

/** Marginal rate of the row the base falls into. */
export function marginalRate(base: number, scale: readonly ScaleRow[]): number {
  return rowFor(Math.max(base, 0), scale)?.rate ?? 0;
}
