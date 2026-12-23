import type { RegionalIncomeTaxParams } from "../../types";
import { STATE_INCOME_TAX_2026 } from "../state-income-tax";
import { manual, unchangedIn2026 } from "./sources";

/** Castilla-La Mancha, regional part of the IRPF for 2026 (Ley 8/2013, de Medidas Tributarias). */
export const CASTILLA_LA_MANCHA_2026: RegionalIncomeTaxParams = {
  // Art. 13 bis Ley 8/2013.
  scale: [
    { from: 0, quota: 0, rate: 0.095 },
    { from: 12_450, quota: 1_182.75, rate: 0.12 },
    { from: 20_200, quota: 2_112.75, rate: 0.15 },
    { from: 35_200, quota: 4_362.75, rate: 0.185 },
    { from: 60_000, quota: 8_950.75, rate: 0.225 },
  ],
  // Castilla-La Mancha does not regulate the minimums: the state amounts apply.
  minimums: STATE_INCOME_TAX_2026.minimums,
  sources: [
    manual("Pág. 1125: escala autonómica de Castilla-La Mancha (art. 13 bis Ley 8/2013)"),
    unchangedIn2026("Castilla-La Mancha"),
  ],
};
