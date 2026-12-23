import type { ScaleRow } from "@/lib/money";

/** Official source a parameter comes from. Every fiscal value must point to one. */
export interface Source {
  readonly title: string;
  /** Article / section within the source. */
  readonly reference: string;
  readonly url: string;
}

export interface SolidarityBracket {
  /** Monthly retribution above which this bracket starts. */
  readonly from: number;
  /** Upper limit of the bracket (monthly); `null` means "and above". */
  readonly upTo: number | null;
  readonly workerRate: number;
  readonly employerRate: number;
}

export interface SocialSecurityParams {
  readonly maxMonthlyBase: number;
  readonly worker: {
    readonly commonContingencies: number;
    readonly unemploymentIndefinite: number;
    readonly unemploymentTemporary: number;
    readonly vocationalTraining: number;
    readonly intergenerationalEquity: number;
  };
  readonly employer: {
    readonly commonContingencies: number;
    readonly unemploymentIndefinite: number;
    readonly unemploymentTemporary: number;
    readonly vocationalTraining: number;
    readonly wageGuaranteeFund: number;
    readonly intergenerationalEquity: number;
  };
  readonly solidarity: readonly SolidarityBracket[];
  readonly sources: readonly Source[];
}

/** Personal and family minimum amounts (state ones, or a region's replacement amounts). */
export interface PersonalFamilyMinimums {
  readonly taxpayer: number;
  readonly taxpayerOver65: number;
  readonly taxpayerOver75: number;
  /** 1st, 2nd, 3rd, 4th and following descendants. */
  readonly descendants: readonly [number, number, number, number];
  readonly descendantUnder3: number;
  readonly ascendantOver65OrDisabled: number;
  readonly ascendantOver75: number;
  readonly disability33: number;
  readonly disability65: number;
  readonly disabilityAssistance: number;
  /**
   * Disability minimum for descendants, when a region sets it apart from the taxpayer's and the
   * ascendants' (La Rioja). Assistance expenses keep `disabilityAssistance`.
   */
  readonly descendantDisability?: {
    readonly disability33: number;
    readonly disability65: number;
  };
}

/** Reduction for earned income (art. 20 LIRPF), shared by the annual tax and the withholding. */
export interface EarnedIncomeReduction {
  readonly lowerLimit: number;
  readonly maxReduction: number;
  readonly middleLimit: number;
  readonly firstSlope: number;
  readonly middleReduction: number;
  readonly upperLimit: number;
  readonly secondSlope: number;
}

export interface StateIncomeTaxParams {
  readonly scale: readonly ScaleRow[];
  readonly minimums: PersonalFamilyMinimums;
  readonly otherDeductibleExpenses: number;
  /** Extra "other expenses" for active workers with disability (art. 19.2.f LIRPF). */
  readonly disabledWorkerExpenses33: number;
  readonly disabledWorkerExpenses65OrMobility: number;
  readonly earnedIncomeReduction: EarnedIncomeReduction;
  /** Deduction for low earned income (D.A. 61ª LIRPF). */
  readonly lowIncomeDeduction: {
    readonly fullUntil: number;
    readonly maxAmount: number;
    readonly slope: number;
    readonly limit: number;
  };
  /**
   * Art. 68.4 LIRPF: share of the state + regional quotas deducted for income obtained in Ceuta or
   * Melilla by their residents.
   */
  readonly ceutaMelillaDeduction: number;
  /** D.A. 57ª LIRPF: the art. 68.4 deduction also applies to residents of La Palma this year. */
  readonly laPalmaDeduction: boolean;
  readonly sources: readonly Source[];
}

export type FamilySituation = 1 | 2 | 3;

export interface WithholdingParams {
  readonly scale: readonly ScaleRow[];
  /** Art. 81 RIRPF: income up to which no withholding applies, by family situation and number of descendants (0, 1, 2+). */
  readonly exemptionLimits: Record<FamilySituation, readonly [number | null, number, number]>;
  readonly moreThanTwoDescendantsReduction: number;
  /** Art. 85.3 RIRPF: withholding cannot exceed this share of income above the exemption limit. */
  readonly maxRateOverExemption: number;
  readonly maxRateOverExemptionIncomeLimit: number;
  readonly minRateShortContract: number;
  /** Ceuta and Melilla (art. 80.2 RIRPF): the withholding quota is multiplied by this factor. */
  readonly ceutaMelillaQuotaFactor: number;
  /** Art. 86.2 RIRPF: minimum rate for contracts shorter than a year in Ceuta and Melilla. */
  readonly minRateShortContractCeutaMelilla: number;
  /**
   * D.A. 57ª.2 LIRPF: date (ISO) from which payments to residents of La Palma get the Ceuta and
   * Melilla withholding; earlier payments of the year keep the ordinary rate. `null` if it does
   * not apply this year.
   */
  readonly laPalmaFrom: string | null;
  /** Caps of the regularised rate (TIPOREG): general and Ceuta, Melilla or La Palma. */
  readonly maxRegularizedRate: number;
  readonly maxRegularizedRateCeutaMelilla: number;
  readonly sources: readonly Source[];
}

export interface RegionalIncomeTaxParams {
  readonly scale: readonly ScaleRow[];
  readonly minimums: PersonalFamilyMinimums;
  readonly sources: readonly Source[];
}

export interface FiscalYearParams {
  readonly year: number;
  readonly socialSecurity: SocialSecurityParams;
  readonly stateIncomeTax: StateIncomeTaxParams;
  readonly withholding: WithholdingParams;
}
