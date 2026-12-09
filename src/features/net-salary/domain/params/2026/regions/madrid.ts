import type { RegionalIncomeTaxParams, Source } from "../../types";

const TEXTO_REFUNDIDO_MADRID = {
  title:
    "Decreto Legislativo 1/2010 de la Comunidad de Madrid, texto refundido en materia de tributos cedidos (BOCM-m-2010-90068, consolidado a 10-07-2026)",
  url: "https://www.boe.es/buscar/act.php?id=BOCM-m-2010-90068",
} as const;

const src = (reference: string): Source => ({ ...TEXTO_REFUNDIDO_MADRID, reference });

/** Comunidad de Madrid, regional part of the IRPF for 2026. */
export const MADRID_2026: RegionalIncomeTaxParams = {
  // Art. 1: escala autonómica.
  scale: [
    { from: 0, quota: 0, rate: 0.085 },
    { from: 13_362.22, quota: 1_135.79, rate: 0.107 },
    { from: 19_004.63, quota: 1_739.53, rate: 0.128 },
    { from: 35_425.68, quota: 3_841.42, rate: 0.174 },
    { from: 57_320.4, quota: 7_651.1, rate: 0.205 },
  ],
  minimums: {
    taxpayer: 5_956.65, // Art. 2.a)
    taxpayerOver65: 1_234.26, // Art. 2.b)
    taxpayerOver75: 1_502.58, // Art. 2.b)
    descendants: [2_575.85, 2_897.83, 4_400, 4_950], // Art. 2 bis
    descendantUnder3: 3_005.16, // Art. 2 bis, último párrafo
    ascendantOver65OrDisabled: 1_234.26, // Art. 2 ter.a)
    ascendantOver75: 1_502.58, // Art. 2 ter.b)
    disability33: 3_219.81, // Art. 2 quater.a) y c)
    disability65: 9_659.44, // Art. 2 quater.a) y c)
    disabilityAssistance: 3_219.81, // Art. 2 quater.b) y d)
  },
  sources: [
    src("Art. 1 (escala autonómica)"),
    src("Arts. 2, 2 bis, 2 ter y 2 quater (mínimos personales y familiares)"),
  ],
};
