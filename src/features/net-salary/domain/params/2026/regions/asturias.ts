import type { RegionalIncomeTaxParams } from "../../types";
import { manual, unchangedIn2026 } from "./sources";

/** Principado de Asturias, regional part of the IRPF for 2026 (Decreto Legislativo 2/2014). */
export const ASTURIAS_2026: RegionalIncomeTaxParams = {
  // Art. 2 del texto refundido, en la redacción de la Ley del Principado de Asturias 3/2025.
  scale: [
    { from: 0, quota: 0, rate: 0.09 },
    { from: 12_450, quota: 1_120.5, rate: 0.12 },
    { from: 17_707.2, quota: 1_751.36, rate: 0.14 },
    { from: 33_007.2, quota: 3_893.36, rate: 0.192 },
    { from: 53_407.2, quota: 7_810.16, rate: 0.215 },
    { from: 70_000, quota: 11_377.62, rate: 0.225 },
    { from: 90_000, quota: 15_877.62, rate: 0.25 },
    { from: 175_000, quota: 37_127.62, rate: 0.26 },
  ],
  // Arts. 2 bis, 2 ter, 2 quater y 2 quinquies: the state amounts raised by the maximum 10 %.
  minimums: {
    taxpayer: 6_105,
    taxpayerOver65: 1_265,
    taxpayerOver75: 1_540,
    descendants: [2_640, 2_970, 4_400, 4_950],
    descendantUnder3: 3_080,
    ascendantOver65OrDisabled: 1_265,
    ascendantOver75: 1_540,
    disability33: 3_300,
    disability65: 9_900,
    disabilityAssistance: 3_300,
  },
  sources: [
    manual("Págs. 1122-1123: escala autonómica de Asturias (art. 2 Decreto Legislativo 2/2014)"),
    manual(
      "Págs. 1085-1086: mínimos de Asturias (arts. 2 bis a 2 quinquies Decreto Legislativo 2/2014)",
    ),
    unchangedIn2026("Principado de Asturias"),
  ],
};
