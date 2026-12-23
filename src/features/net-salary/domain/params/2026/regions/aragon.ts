import type { RegionalIncomeTaxParams } from "../../types";
import { STATE_INCOME_TAX_2026 } from "../state-income-tax";
import { manual, unchangedIn2026 } from "./sources";

/** Aragón, regional part of the IRPF for 2026 (texto refundido, Decreto Legislativo 1/2005). */
export const ARAGON_2026: RegionalIncomeTaxParams = {
  // Art. 110-1 del texto refundido.
  scale: [
    { from: 0, quota: 0, rate: 0.095 },
    { from: 13_072.5, quota: 1_241.89, rate: 0.12 },
    { from: 21_210, quota: 2_218.39, rate: 0.15 },
    { from: 36_960, quota: 4_580.89, rate: 0.185 },
    { from: 52_500, quota: 7_455.79, rate: 0.205 },
    { from: 60_000, quota: 8_993.29, rate: 0.23 },
    { from: 80_000, quota: 13_593.29, rate: 0.24 },
    { from: 90_000, quota: 15_993.29, rate: 0.25 },
    { from: 130_000, quota: 25_993.29, rate: 0.255 },
  ],
  // Aragón does not regulate the minimums: the state amounts apply (arts. 57-61 LIRPF).
  minimums: STATE_INCOME_TAX_2026.minimums,
  sources: [
    manual("Págs. 1121-1122: escala autonómica de Aragón (art. 110-1 Decreto Legislativo 1/2005)"),
    unchangedIn2026("Aragón"),
  ],
};
