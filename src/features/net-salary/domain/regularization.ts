import { round2, truncate2 } from "@/lib/money";
import { hasSixtyPercentDeduction } from "./ceuta-melilla";
import type { FiscalYearParams } from "./params/types";
import { socialSecurity } from "./social-security";
import type { NetSalaryInput, SalaryChange } from "./types";
import { withholding, type WithholdingResult } from "./withholding";

export interface RegularizationResult {
  readonly change: SalaryChange;
  /** Withholding computed with the previous salary (TIPOA, IMPORTEA). */
  readonly previous: WithholdingResult;
  /** Payments made before the change (ordinary ones plus the June extra, if already paid). */
  readonly paymentsBefore: number;
  /** PERCIBIDO: gross paid before the change. */
  readonly paid: number;
  /** RETENIDO: withholding already made. */
  readonly withheld: number;
  /** RETRIB: gross salary of the whole year after the change. */
  readonly yearGross: number;
  /** Withholding recomputed for `yearGross`; its quota is the new annual quota (IMPORTEREG). */
  readonly year: WithholdingResult;
  /** RETRIB − PERCIBIDO: gross still to be paid this year. */
  readonly remaining: number;
  /** Rate before the 47 % / 19 % caps and the art. 87.5 limits (truncated). */
  readonly rawRate: number;
  /** TIPOREG: rate applied from the change. */
  readonly rate: number;
  /** True when a cap, a minimum or an art. 87.5 RIRPF limit changed `rawRate`. */
  readonly limited: boolean;
  /** Total withholding of the year: withheld + remaining × rate. */
  readonly amount: number;
}

/** Payments of the year made before the payslip of `fromMonth` (extras: June and December). */
export function paymentsBefore(fromMonth: number, payments: 12 | 14): number {
  return fromMonth - 1 + (payments === 14 && fromMonth > 6 ? 1 : 0);
}

/**
 * Regularisation of the withholding rate after a salary change during the year (art. 87 RIRPF),
 * following the "Regularización" section of the AEAT algorithm, cause 1 (CAUSA1: variaciones en la
 * base). The new rate spreads over the rest of the year the difference between the new annual
 * quota and what was already withheld:
 *
 *   TIPOREG = (IMPORTEREG − RETENIDO) / (RETRIB − PERCIBIDO) × 100
 *
 * The personal and family data are assumed unchanged, and the payments before the change are
 * assumed to have been withheld at the rate of the previous salary.
 */
export function regularization(
  input: NetSalaryInput,
  change: SalaryChange,
  p: FiscalYearParams,
): RegularizationResult {
  const ss = (gross: number) => socialSecurity(gross, input.contractType, p.socialSecurity).total;

  const previousGross = change.previousGrossAnnual;
  const previous = withholding({ ...input, grossAnnual: previousGross }, ss(previousGross), p);

  const before = paymentsBefore(change.fromMonth, input.payments);
  const paid = (previousGross / input.payments) * before;
  const withheld = round2(paid * previous.rate);

  const yearGross = change.backdated
    ? input.grossAnnual
    : paid + (input.grossAnnual / input.payments) * (input.payments - before);
  const year = withholding({ ...input, grossAnnual: yearGross }, ss(yearGross), p);
  const remaining = yearGross - paid;

  // The algorithm works in percentage points with TRUNCAR to two decimals.
  const pct = (amount: number) => truncate2(Math.max(0, ((amount - withheld) / remaining) * 100));
  const rawRate = pct(year.quota);
  let rate = rawRate;

  const sixtyPercent = hasSixtyPercentDeduction(input, p);
  const w = p.withholding;
  const minRate =
    input.contractType === "shortTemporary"
      ? (sixtyPercent ? w.minRateShortContractCeutaMelilla : w.minRateShortContract) * 100
      : 0;
  const maxRate = (sixtyPercent ? w.maxRegularizedRateCeutaMelilla : w.maxRegularizedRate) * 100;
  rate = Math.min(rate, maxRate);
  rate = Math.max(rate, minRate);

  // Art. 87.5 RIRPF limits.
  const previousRate = previous.rate * 100;
  const previousDifference = Math.max(0, previous.base - previous.minimum.total);
  const newDifference = year.base - year.minimum.total;
  const amountAt = (r: number) => round2((remaining * r) / 100 + withheld);
  let revise = false;
  if (previousDifference >= newDifference && rate > previousRate) {
    // 1st paragraph: if the base minus the minimum does not grow, the rate cannot grow.
    rate = previousRate;
    revise = true;
  } else if (previousDifference < newDifference && previous.amount < amountAt(rate)) {
    // 2nd paragraph: the annual withholding cannot grow more than the base minus the minimum.
    const increaseBase = newDifference - previousDifference;
    if (amountAt(rate) - previous.amount > increaseBase) {
      revise = true;
      rate = pct(previous.amount + increaseBase);
    }
  }
  if (revise) rate = Math.max(rate, minRate);

  return {
    change,
    previous,
    paymentsBefore: before,
    paid,
    withheld,
    yearGross,
    year,
    remaining,
    rawRate: rawRate / 100,
    rate: rate / 100,
    limited: rate !== rawRate,
    amount: amountAt(rate),
  };
}
