import type { RegionalIncomeTaxParams } from "../../types";
import { STATE_INCOME_TAX_2026 } from "../state-income-tax";
import { manual, unchangedIn2026 } from "./sources";

/** Castilla y León, regional part of the IRPF for 2026 (texto refundido, Decreto Legislativo 1/2013). */
export const CASTILLA_Y_LEON_2026: RegionalIncomeTaxParams = {
  // Art. 1 del texto refundido.
  scale: [
    { from: 0, quota: 0, rate: 0.09 },
    { from: 12_450, quota: 1_120.5, rate: 0.12 },
    { from: 20_200, quota: 2_050.5, rate: 0.14 },
    { from: 35_200, quota: 4_150.5, rate: 0.185 },
    { from: 53_407.2, quota: 7_518.83, rate: 0.215 },
  ],
  // Art. 1 bis sets the same amounts as arts. 57-60 LIRPF.
  minimums: STATE_INCOME_TAX_2026.minimums,
  sources: [
    manual(
      "Págs. 1125-1126: escala autonómica de Castilla y León (art. 1 Decreto Legislativo 1/2013)",
    ),
    manual("Págs. 1088-1089: mínimos de Castilla y León, iguales a los estatales (art. 1 bis)"),
    unchangedIn2026("Castilla y León"),
  ],
};
