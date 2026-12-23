import type { RegionalIncomeTaxParams } from "../../types";
import { STATE_INCOME_TAX_2026 } from "../state-income-tax";
import { manual, unchangedIn2026 } from "./sources";

/** La Rioja, regional part of the IRPF for 2026 (Ley 10/2017, de impuestos propios y tributos cedidos). */
export const LA_RIOJA_2026: RegionalIncomeTaxParams = {
  // Art. 31 Ley 10/2017, en la redacción de la Ley 13/2023.
  scale: [
    { from: 0, quota: 0, rate: 0.08 },
    { from: 12_450, quota: 996, rate: 0.106 },
    { from: 20_200, quota: 1_817.5, rate: 0.136 },
    { from: 35_200, quota: 3_857.5, rate: 0.178 },
    { from: 40_000, quota: 4_711.9, rate: 0.183 },
    { from: 50_000, quota: 6_541.9, rate: 0.19 },
    { from: 60_000, quota: 8_441.9, rate: 0.245 },
    { from: 120_000, quota: 23_141.9, rate: 0.27 },
  ],
  // Art. 31 bis only raises the disability minimum of descendants; the assistance expenses keep the
  // 3.000 € of art. 60.2 LIRPF.
  minimums: {
    ...STATE_INCOME_TAX_2026.minimums,
    descendantDisability: { disability33: 3_300, disability65: 9_900 },
  },
  sources: [
    manual("Pág. 1129: escala autonómica de La Rioja (art. 31 Ley 10/2017)"),
    manual("Págs. 1091-1092: mínimo por discapacidad de descendientes (art. 31 bis Ley 10/2017)"),
    unchangedIn2026("La Rioja"),
  ],
};
