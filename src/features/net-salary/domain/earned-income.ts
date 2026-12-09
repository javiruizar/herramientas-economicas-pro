import { round2 } from "@/lib/money";
import type { DisabilityDegree } from "./types";
import type { EarnedIncomeReduction, StateIncomeTaxParams } from "./params/types";

/** Reduction for earned income (art. 20 LIRPF) given the net earned income (gross - contributions). */
export function earnedIncomeReduction(netIncome: number, r: EarnedIncomeReduction): number {
  let reduction: number;
  if (netIncome <= r.lowerLimit) reduction = r.maxReduction;
  else if (netIncome <= r.middleLimit)
    reduction = r.maxReduction - r.firstSlope * (netIncome - r.lowerLimit);
  else if (netIncome < r.upperLimit)
    reduction = r.middleReduction - r.secondSlope * (netIncome - r.middleLimit);
  else reduction = 0;
  return round2(Math.max(0, reduction));
}

/** "Other deductible expenses" of art. 19.2.f) LIRPF, including the increase for active workers with disability. */
export function otherDeductibleExpenses(
  disability: DisabilityDegree,
  reducedMobility: boolean,
  p: StateIncomeTaxParams,
): number {
  const disabledIncrease =
    disability === "65plus" || (disability === "33to65" && reducedMobility)
      ? p.disabledWorkerExpenses65OrMobility
      : disability === "33to65"
        ? p.disabledWorkerExpenses33
        : 0;
  return p.otherDeductibleExpenses + disabledIncrease;
}

export interface NetEarnedIncome {
  /** Gross - contributions (base of the art. 20 reduction). */
  readonly netIncome: number;
  readonly otherExpenses: number;
  readonly reduction: number;
  /** Net earned income after expenses and the art. 20 reduction (never negative). */
  readonly reducedNetIncome: number;
}

export function netEarnedIncome(
  gross: number,
  contributions: number,
  disability: DisabilityDegree,
  reducedMobility: boolean,
  p: StateIncomeTaxParams,
): NetEarnedIncome {
  const netIncome = Math.max(0, gross - contributions);
  const otherExpenses = Math.min(
    otherDeductibleExpenses(disability, reducedMobility, p),
    netIncome,
  );
  const reduction = earnedIncomeReduction(netIncome, p.earnedIncomeReduction);
  return {
    netIncome,
    otherExpenses,
    reduction,
    reducedNetIncome: Math.max(0, netIncome - otherExpenses - reduction),
  };
}
