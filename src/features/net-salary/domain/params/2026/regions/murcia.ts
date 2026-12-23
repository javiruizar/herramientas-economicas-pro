import type { RegionalIncomeTaxParams } from "../../types";
import { STATE_INCOME_TAX_2026 } from "../state-income-tax";
import { manual, unchangedIn2026 } from "./sources";

/** Región de Murcia, regional part of the IRPF for 2026 (texto refundido, Decreto Legislativo 1/2010). */
export const MURCIA_2026: RegionalIncomeTaxParams = {
  // Art. 2 del texto refundido.
  scale: [
    { from: 0, quota: 0, rate: 0.095 },
    { from: 12_450, quota: 1_182.75, rate: 0.112 },
    { from: 20_200, quota: 2_050.75, rate: 0.133 },
    { from: 34_000, quota: 3_886.15, rate: 0.179 },
    { from: 60_000, quota: 8_540.15, rate: 0.225 },
  ],
  // Murcia does not regulate the minimums: the state amounts apply.
  minimums: STATE_INCOME_TAX_2026.minimums,
  sources: [
    manual(
      "Pág. 1128: escala autonómica de la Región de Murcia (art. 2 Decreto Legislativo 1/2010, de 5 de noviembre)",
    ),
    unchangedIn2026("Región de Murcia"),
  ],
};
