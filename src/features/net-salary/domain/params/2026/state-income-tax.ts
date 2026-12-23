import type { StateIncomeTaxParams, Source } from "../types";

const LIRPF = {
  title: "Ley 35/2006, del IRPF, texto consolidado (BOE-A-2006-20764)",
  url: "https://www.boe.es/buscar/act.php?id=BOE-A-2006-20764",
} as const;

const src = (reference: string): Source => ({ ...LIRPF, reference });

/** State part of the IRPF for 2026 (territorio común). */
export const STATE_INCOME_TAX_2026: StateIncomeTaxParams = {
  // Art. 63.1.1º LIRPF: escala general estatal.
  scale: [
    { from: 0, quota: 0, rate: 0.095 },
    { from: 12_450, quota: 1_182.75, rate: 0.12 },
    { from: 20_200, quota: 2_112.75, rate: 0.15 },
    { from: 35_200, quota: 4_362.75, rate: 0.185 },
    { from: 60_000, quota: 8_950.75, rate: 0.225 },
    { from: 300_000, quota: 62_950.75, rate: 0.245 },
  ],
  minimums: {
    taxpayer: 5_550, // Art. 57.1
    taxpayerOver65: 1_150, // Art. 57.2
    taxpayerOver75: 1_400, // Art. 57.2
    descendants: [2_400, 2_700, 4_000, 4_500], // Art. 58.1
    descendantUnder3: 2_800, // Art. 58.2
    ascendantOver65OrDisabled: 1_150, // Art. 59.1
    ascendantOver75: 1_400, // Art. 59.2
    disability33: 3_000, // Art. 60.1 y 60.2
    disability65: 9_000, // Art. 60.1 y 60.2
    disabilityAssistance: 3_000, // Art. 60.1 y 60.2 (gastos de asistencia)
  },
  otherDeductibleExpenses: 2_000, // Art. 19.2.f)
  disabledWorkerExpenses33: 3_500, // Art. 19.2.f), 3er párrafo
  disabledWorkerExpenses65OrMobility: 7_750, // Art. 19.2.f), 3er párrafo
  // Art. 20 LIRPF (redacción del RDL 4/2024).
  earnedIncomeReduction: {
    lowerLimit: 14_852,
    maxReduction: 7_302,
    middleLimit: 17_673.52,
    firstSlope: 1.75,
    middleReduction: 2_364.34,
    upperLimit: 19_747.5,
    secondSlope: 1.14,
  },
  // D.A. 61ª LIRPF en su redacción aplicable a 2026 (la del RDL 38/2026 entra en vigor el 1-1-2027).
  lowIncomeDeduction: {
    fullUntil: 17_094,
    maxAmount: 590.89,
    slope: 0.2,
    limit: 20_048.45,
  },
  ceutaMelillaDeduction: 0.6, // Art. 68.4.1º
  // D.A. 57ª.1 (redacción del RDL 23/2026): también en 2026 para residentes en la isla de La Palma.
  laPalmaDeduction: true,
  sources: [
    src("Art. 19.2 (gastos deducibles)"),
    src("Art. 20 (reducción por obtención de rendimientos del trabajo)"),
    src("Arts. 57 a 60 (mínimo personal y familiar)"),
    src("Art. 63 (escala general estatal)"),
    src("Art. 68.4 (deducción por rentas obtenidas en Ceuta o Melilla)"),
    src("D.A. 57ª.1 (deducción por residencia en la isla de La Palma), redacción del RDL 23/2026"),
    src(
      "D.A. 61ª (deducción por obtención de rendimientos del trabajo), redacción vigente en 2026",
    ),
  ],
};
