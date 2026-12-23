import type { RegionalIncomeTaxParams, Source } from "../../types";
import { STATE_INCOME_TAX_2026 } from "../state-income-tax";
import { manual, unchangedIn2026 } from "./sources";

const TEXTO_REFUNDIDO_BALEARES = {
  title:
    "Decreto Legislativo 1/2014 de las Illes Balears, texto refundido en materia de tributos cedidos (BOE-A-2014-6925, consolidado a 13-06-2026)",
  url: "https://www.boe.es/buscar/act.php?id=BOE-A-2014-6925",
} as const;

const src = (reference: string): Source => ({ ...TEXTO_REFUNDIDO_BALEARES, reference });

const state = STATE_INCOME_TAX_2026.minimums;

/** Illes Balears, regional part of the IRPF for 2026. */
export const BALEARES_2026: RegionalIncomeTaxParams = {
  // Art. 1 (redacción de la Ley 12/2023, en vigor desde el 1-1-2024).
  scale: [
    { from: 0, quota: 0, rate: 0.09 },
    { from: 10_000, quota: 900, rate: 0.1125 },
    { from: 18_000, quota: 1_800, rate: 0.1425 },
    { from: 30_000, quota: 3_510, rate: 0.175 },
    { from: 48_000, quota: 6_660, rate: 0.19 },
    { from: 70_000, quota: 10_840, rate: 0.2175 },
    { from: 90_000, quota: 15_190, rate: 0.2275 },
    { from: 120_000, quota: 22_015, rate: 0.2375 },
    { from: 175_000, quota: 35_077.5, rate: 0.2475 },
  ],
  // Art. 2 raises by 10 % only the age increments of the taxpayer, the 2nd and following
  // descendants, the ascendants and the disability minimum. The general taxpayer minimum, the first
  // descendant and the under-3 increment keep the state amounts. (The AEAT manual also prints
  // 6.105 € as the general taxpayer minimum, but art. 2 does not raise it.)
  minimums: {
    taxpayer: state.taxpayer,
    taxpayerOver65: 1_265,
    taxpayerOver75: 1_540,
    descendants: [state.descendants[0], 2_970, 4_400, 4_950],
    descendantUnder3: state.descendantUnder3,
    ascendantOver65OrDisabled: 1_265,
    ascendantOver75: 1_540,
    disability33: 3_300,
    disability65: 9_900,
    disabilityAssistance: 3_300,
  },
  sources: [
    src("Art. 1 (escala autonómica)"),
    src("Art. 2 (incremento del 10 % de determinados mínimos)"),
    manual("Págs. 1086-1087: importes de los mínimos de las Illes Balears"),
    unchangedIn2026("Illes Balears"),
  ],
};
