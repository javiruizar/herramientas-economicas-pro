import type { RegionalIncomeTaxParams, Source } from "../../types";
import { STATE_INCOME_TAX_2026 } from "../state-income-tax";
import { manual } from "./sources";

const LIRPF = {
  title: "Ley 35/2006, del IRPF, texto consolidado (BOE-A-2006-20764)",
  url: "https://www.boe.es/buscar/act.php?id=BOE-A-2006-20764",
} as const;

const src = (reference: string): Source => ({ ...LIRPF, reference });

/**
 * Ceuta and Melilla have no regional IRPF powers: their residents apply, as the regional part, the
 * scale of art. 65 LIRPF (D.A. 32ª LIRPF) with the state minimums. They also have the 60 %
 * deduction for income obtained there (art. 68.4 LIRPF), handled in the annual tax and the
 * withholding.
 */
export const CEUTA_MELILLA_2026: RegionalIncomeTaxParams = {
  scale: [
    { from: 0, quota: 0, rate: 0.095 },
    { from: 12_450, quota: 1_182.75, rate: 0.12 },
    { from: 20_200, quota: 2_112.75, rate: 0.15 },
    { from: 35_200, quota: 4_362.75, rate: 0.185 },
    { from: 60_000, quota: 8_950.75, rate: 0.225 },
  ],
  minimums: STATE_INCOME_TAX_2026.minimums,
  sources: [
    src(
      "Art. 65 (escala) y D.A. 32ª (escala autonómica aplicable a los residentes en Ceuta y Melilla)",
    ),
    src("Art. 68.4 (deducción del 60 % por rentas obtenidas en Ceuta o Melilla)"),
    manual("Págs. 1130-1131: escala para contribuyentes residentes en Ceuta o Melilla"),
  ],
};
