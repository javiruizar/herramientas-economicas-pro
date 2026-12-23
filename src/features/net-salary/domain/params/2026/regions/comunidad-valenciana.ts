import type { RegionalIncomeTaxParams } from "../../types";
import { manual, medidas2026, unchangedIn2026 } from "./sources";

/** Comunitat Valenciana, regional part of the IRPF for 2026 (Ley 13/1997, tramo autonómico). */
export const COMUNIDAD_VALENCIANA_2026: RegionalIncomeTaxParams = {
  // Art. 2 Ley 13/1997, en la redacción de la Ley 5/2026, de 31 de julio, con efectos desde el
  // 1-1-2026 (mismos tramos, tipos más bajos). Para 2027 ya hay aprobada otra escala.
  scale: [
    { from: 0, quota: 0, rate: 0.088 },
    { from: 12_000, quota: 1_056, rate: 0.117 },
    { from: 22_000, quota: 2_226, rate: 0.146 },
    { from: 32_000, quota: 3_686, rate: 0.17 },
    { from: 42_000, quota: 5_386, rate: 0.194 },
    { from: 52_000, quota: 7_326, rate: 0.219 },
    { from: 62_000, quota: 9_516, rate: 0.244 },
    { from: 72_000, quota: 11_956, rate: 0.261 },
    { from: 100_000, quota: 19_264, rate: 0.2735 },
    { from: 150_000, quota: 32_939, rate: 0.2835 },
    { from: 200_000, quota: 47_114, rate: 0.2935 },
  ],
  // Art. 2 bis Ley 13/1997: the state amounts raised by the maximum 10 %.
  minimums: {
    taxpayer: 6_105,
    taxpayerOver65: 1_265,
    taxpayerOver75: 1_540,
    descendants: [2_640, 2_970, 4_400, 4_950],
    descendantUnder3: 3_080,
    ascendantOver65OrDisabled: 1_265,
    ascendantOver75: 1_540,
    disability33: 3_300,
    disability65: 9_900,
    disabilityAssistance: 3_300,
  },
  sources: [
    medidas2026(
      "Pág. 38, tabla 1: escala autonómica de la Comunitat Valenciana para 2026 (Ley 5/2026, de 31 de julio)",
    ),
    manual("Págs. 1092-1093: mínimos de la Comunitat Valenciana (art. 2 bis Ley 13/1997)"),
    unchangedIn2026("Comunitat Valenciana (mínimos)"),
  ],
};
