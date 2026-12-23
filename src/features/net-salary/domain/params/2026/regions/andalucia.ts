import type { RegionalIncomeTaxParams } from "../../types";
import { manual, unchangedIn2026 } from "./sources";

/** Andalucía, regional part of the IRPF for 2026 (Ley 5/2021, de Tributos Cedidos de Andalucía). */
export const ANDALUCIA_2026: RegionalIncomeTaxParams = {
  // Art. 23 Ley 5/2021.
  scale: [
    { from: 0, quota: 0, rate: 0.095 },
    { from: 13_000, quota: 1_235, rate: 0.12 },
    { from: 21_100, quota: 2_207, rate: 0.15 },
    { from: 35_200, quota: 4_322, rate: 0.185 },
    { from: 60_000, quota: 8_910, rate: 0.225 },
  ],
  // Art. 23 bis Ley 5/2021.
  minimums: {
    taxpayer: 5_790,
    taxpayerOver65: 1_200,
    taxpayerOver75: 1_460,
    descendants: [2_510, 2_820, 4_170, 4_700],
    descendantUnder3: 2_920,
    ascendantOver65OrDisabled: 1_200,
    ascendantOver75: 1_460,
    disability33: 3_130,
    disability65: 9_390,
    disabilityAssistance: 3_130,
  },
  sources: [
    manual("Pág. 1121: escala autonómica de Andalucía (art. 23 Ley 5/2021, de 20 de octubre)"),
    manual("Págs. 1084-1085: mínimos de Andalucía (art. 23 bis Ley 5/2021)"),
    unchangedIn2026("Andalucía"),
  ],
};
