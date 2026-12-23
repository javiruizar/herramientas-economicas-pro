import type { RegionalIncomeTaxParams } from "../../types";
import { STATE_INCOME_TAX_2026 } from "../state-income-tax";
import { manual, unchangedIn2026 } from "./sources";

/** Cantabria, regional part of the IRPF for 2026 (texto refundido, Decreto Legislativo 62/2008). */
export const CANTABRIA_2026: RegionalIncomeTaxParams = {
  // Art. 1 del texto refundido.
  scale: [
    { from: 0, quota: 0, rate: 0.085 },
    { from: 13_000, quota: 1_105, rate: 0.11 },
    { from: 21_000, quota: 1_985, rate: 0.145 },
    { from: 35_200, quota: 4_044, rate: 0.18 },
    { from: 60_000, quota: 8_508, rate: 0.225 },
    { from: 90_000, quota: 15_258, rate: 0.245 },
  ],
  // Cantabria does not regulate the minimums: the state amounts apply (arts. 57-61 LIRPF).
  minimums: STATE_INCOME_TAX_2026.minimums,
  sources: [
    manual("Págs. 1124-1125: escala autonómica de Cantabria (art. 1 Decreto Legislativo 62/2008)"),
    unchangedIn2026("Cantabria"),
  ],
};
