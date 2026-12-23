import type { RegionalIncomeTaxParams } from "../../types";
import { STATE_INCOME_TAX_2026 } from "../state-income-tax";
import { manual, unchangedIn2026 } from "./sources";

/** Cataluña, regional part of the IRPF for 2026 (libro sexto del código tributario, DL 1/2024). */
export const CATALUNA_2026: RegionalIncomeTaxParams = {
  // Art. 611-1 Decreto Legislativo 1/2024.
  scale: [
    { from: 0, quota: 0, rate: 0.095 },
    { from: 12_500, quota: 1_187.5, rate: 0.125 },
    { from: 22_000, quota: 2_375, rate: 0.16 },
    { from: 33_000, quota: 4_135, rate: 0.19 },
    { from: 53_000, quota: 7_935, rate: 0.215 },
    { from: 90_000, quota: 15_890, rate: 0.235 },
    { from: 120_000, quota: 22_940, rate: 0.245 },
    { from: 175_000, quota: 36_415, rate: 0.255 },
  ],
  // Art. 611-2 sets the same general taxpayer minimum as art. 57 LIRPF; the rest are not regulated.
  minimums: STATE_INCOME_TAX_2026.minimums,
  sources: [
    manual("Pág. 1126: escala autonómica de Cataluña (art. 611-1 Decreto Legislativo 1/2024)"),
    manual("Pág. 1089: mínimo del contribuyente de Cataluña, igual al estatal (art. 611-2)"),
    unchangedIn2026("Cataluña"),
  ],
};
