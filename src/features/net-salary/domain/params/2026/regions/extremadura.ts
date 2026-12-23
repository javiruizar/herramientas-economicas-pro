import type { RegionalIncomeTaxParams } from "../../types";
import { STATE_INCOME_TAX_2026 } from "../state-income-tax";
import { medidas2026 } from "./sources";

/** Extremadura, regional part of the IRPF for 2026 (texto refundido, Decreto Legislativo 1/2018). */
export const EXTREMADURA_2026: RegionalIncomeTaxParams = {
  // Art. 1 del texto refundido, en la redacción de la Ley 2/2026, de 3 de agosto, de Presupuestos
  // de Extremadura para 2026, con efectos desde el 1-1-2026 (los dos primeros tipos bajan del 8 % y
  // el 10 % al 7,75 % y el 9,75 %).
  scale: [
    { from: 0, quota: 0, rate: 0.0775 },
    { from: 12_450, quota: 964.88, rate: 0.0975 },
    { from: 20_200, quota: 1_720.5, rate: 0.16 },
    { from: 24_200, quota: 2_360.5, rate: 0.175 },
    { from: 35_200, quota: 4_285.5, rate: 0.21 },
    { from: 60_000, quota: 9_493.5, rate: 0.235 },
    { from: 80_200, quota: 14_240.5, rate: 0.24 },
    { from: 99_200, quota: 18_800.5, rate: 0.245 },
    { from: 120_200, quota: 23_945.5, rate: 0.25 },
  ],
  // Extremadura does not regulate the minimums: the state amounts apply.
  minimums: STATE_INCOME_TAX_2026.minimums,
  sources: [
    medidas2026(
      "Pág. 53, tabla 3: escala autonómica de Extremadura para 2026 (Ley 2/2026, de 3 de agosto)",
    ),
  ],
};
