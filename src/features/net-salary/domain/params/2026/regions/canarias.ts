import type { RegionalIncomeTaxParams } from "../../types";
import { manual, unchangedIn2026 } from "./sources";

/** Canarias, regional part of the IRPF for 2026 (texto refundido, Decreto Legislativo 1/2009). */
export const CANARIAS_2026: RegionalIncomeTaxParams = {
  // Art. 18 bis, en la redacción de la D.F. 11ª de la Ley 9/2025 de Presupuestos de Canarias.
  scale: [
    { from: 0, quota: 0, rate: 0.09 },
    { from: 13_748, quota: 1_237.32, rate: 0.115 },
    { from: 19_422, quota: 1_889.83, rate: 0.14 },
    { from: 35_924, quota: 4_200.11, rate: 0.185 },
    { from: 57_566, quota: 8_203.88, rate: 0.235 },
    { from: 93_268, quota: 16_593.85, rate: 0.25 },
    { from: 123_745, quota: 24_213.1, rate: 0.26 },
  ],
  // Art. 18 quater.
  minimums: {
    taxpayer: 5_606,
    taxpayerOver65: 1_162,
    taxpayerOver75: 1_414,
    descendants: [2_424, 2_727, 4_040, 4_545],
    descendantUnder3: 2_828,
    ascendantOver65OrDisabled: 1_162,
    ascendantOver75: 1_414,
    disability33: 3_030,
    disability65: 9_090,
    disabilityAssistance: 3_030,
  },
  sources: [
    manual("Pág. 1124: escala autonómica de Canarias (art. 18 bis Decreto Legislativo 1/2009)"),
    manual("Págs. 1087-1088: mínimos de Canarias (art. 18 quater Decreto Legislativo 1/2009)"),
    unchangedIn2026("Canarias"),
  ],
};
