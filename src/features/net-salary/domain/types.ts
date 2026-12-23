import type { RegionCode } from "./params";
import type { FamilySituation } from "./params/types";

export type { FamilySituation } from "./params/types";

export const DISABILITY_DEGREES = ["none", "33to65", "65plus"] as const;
export type DisabilityDegree = (typeof DISABILITY_DEGREES)[number];

/**
 * - indefinite: contrato indefinido.
 * - temporary: contrato de duración determinada de un año o más.
 * - shortTemporary: contrato de duración inferior al año (retención mínima del 2 %).
 */
export const CONTRACT_TYPES = ["indefinite", "temporary", "shortTemporary"] as const;
export type ContractType = (typeof CONTRACT_TYPES)[number];

export const PAYMENT_COUNTS = [12, 14] as const;
export type PaymentCount = (typeof PAYMENT_COUNTS)[number];

export interface Child {
  /** Age at 31 December of the fiscal year. */
  readonly age: number;
  readonly disability: DisabilityDegree;
  readonly reducedMobility: boolean;
  /** True when the minimum is shared with the other parent (computed by half). */
  readonly shared: boolean;
}

export interface Ascendant {
  /** Age at 31 December of the fiscal year. */
  readonly age: number;
  readonly disability: DisabilityDegree;
  readonly reducedMobility: boolean;
  /** Number of descendants the ascendant lives with (the minimum is split between them). */
  readonly cohabitants: number;
}

/** A salary change during the year, which makes the payer regularise the rate (art. 87 RIRPF). */
export interface SalaryChange {
  /** Annual gross salary before the change. */
  readonly previousGrossAnnual: number;
  /** Month (2 = February … 12 = December) of the first payslip with the new salary. */
  readonly fromMonth: number;
  /**
   * True when the new salary counts from 1 January and the difference for the earlier months is
   * paid as arrears; false when it only applies from `fromMonth`.
   */
  readonly backdated: boolean;
}

export interface NetSalaryInput {
  readonly year: number;
  readonly region: RegionCode;
  readonly grossAnnual: number;
  readonly payments: PaymentCount;
  /** Age at 31 December of the fiscal year. */
  readonly age: number;
  readonly contractType: ContractType;
  /**
   * Situación familiar of form 145:
   * 1. Single, widowed, divorced or separated with children under 18 (or disabled) living only with the taxpayer.
   * 2. Married, not separated, with a spouse whose income does not exceed 1.500 €/year.
   * 3. Any other situation.
   */
  readonly familySituation: FamilySituation;
  readonly children: readonly Child[];
  readonly ascendants: readonly Ascendant[];
  readonly disability: DisabilityDegree;
  readonly reducedMobility: boolean;
  /**
   * Only for residents of Ceuta or Melilla: the work is done there, so the salary is income
   * obtained in Ceuta or Melilla (art. 68.4.3º.a LIRPF) and gets the 60 % deduction.
   */
  readonly worksInCeutaMelilla: boolean;
  /**
   * Only for residents of Canarias: lives and works on the island of La Palma, which gets the same
   * 60 % deduction in the years set by D.A. 57ª LIRPF.
   */
  readonly worksInLaPalma: boolean;
  /** `null` when the salary did not change during the year. */
  readonly salaryChange: SalaryChange | null;
}
