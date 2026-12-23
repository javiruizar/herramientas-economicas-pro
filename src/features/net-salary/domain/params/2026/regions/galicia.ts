import type { RegionalIncomeTaxParams } from "../../types";
import { manual, unchangedIn2026 } from "./sources";

/** Galicia, regional part of the IRPF for 2026 (texto refundido, Decreto Legislativo 1/2011). */
export const GALICIA_2026: RegionalIncomeTaxParams = {
  // Art. 4 del texto refundido.
  scale: [
    { from: 0, quota: 0, rate: 0.09 },
    { from: 12_985.35, quota: 1_168.68, rate: 0.1165 },
    { from: 21_068.6, quota: 2_110.38, rate: 0.149 },
    { from: 35_200, quota: 4_215.96, rate: 0.184 },
    { from: 60_000, quota: 8_779.16, rate: 0.225 },
  ],
  // Art. 4 bis del texto refundido.
  minimums: {
    taxpayer: 5_789,
    taxpayerOver65: 1_199,
    taxpayerOver75: 1_460,
    descendants: [2_503, 2_816, 4_172, 4_694],
    descendantUnder3: 2_920,
    ascendantOver65OrDisabled: 1_199,
    ascendantOver75: 1_460,
    disability33: 3_129,
    disability65: 9_387,
    disabilityAssistance: 3_129,
  },
  sources: [
    manual("Pág. 1127: escala autonómica de Galicia (art. 4 Decreto Legislativo 1/2011)"),
    manual("Págs. 1089-1090: mínimos de Galicia (art. 4 bis Decreto Legislativo 1/2011)"),
    unchangedIn2026("Galicia"),
  ],
};
