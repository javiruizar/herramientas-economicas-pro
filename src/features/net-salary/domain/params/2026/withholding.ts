import type { Source, WithholdingParams } from "../types";

const ALGORITMO = {
  title:
    "AEAT, Algoritmo de cálculo del tipo de retención del IRPF para rendimientos del trabajo, ejercicio 2026 (a partir del 10 de septiembre)",
  url: "https://sede.agenciatributaria.gob.es/static_files/Sede/Programas_ayuda/Retenciones/2026/Algoritmo%20Retenciones-2026_10sept.pdf",
} as const;

const src = (reference: string): Source => ({ ...ALGORITMO, reference });

/** Withholding (retención en nómina) parameters for 2026, as published in the AEAT algorithm. */
export const WITHHOLDING_2026: WithholdingParams = {
  // Tabla 2 – Escala de retención (art. 101.1 LIRPF).
  scale: [
    { from: 0, quota: 0, rate: 0.19 },
    { from: 12_450, quota: 2_365.5, rate: 0.24 },
    { from: 20_200, quota: 4_225.5, rate: 0.3 },
    { from: 35_200, quota: 8_725.5, rate: 0.37 },
    { from: 60_000, quota: 17_901.5, rate: 0.45 },
    { from: 300_000, quota: 125_901.5, rate: 0.47 },
  ],
  // Tabla 1 – Límites excluyentes de retención (art. 81 RIRPF, RD 142/2024).
  // Situation 1 requires descendants, so the "0 descendants" cell does not exist.
  exemptionLimits: {
    1: [null, 17_644, 18_694],
    2: [17_197, 18_130, 19_262],
    3: [15_876, 16_342, 16_867],
  },
  // Reducción por más de dos descendientes (art. 83.3 RIRPF).
  moreThanTwoDescendantsReduction: 600,
  // Límite del 43 % (art. 85.3 RIRPF), aplicable si las retribuciones no superan 35.200 €.
  maxRateOverExemption: 0.43,
  maxRateOverExemptionIncomeLimit: 35_200,
  // Tipo mínimo del 2 % para contratos de duración inferior al año (art. 86.2 RIRPF).
  minRateShortContract: 0.02,
  // Ceuta y Melilla (art. 80.2 y 86.2 RIRPF): DIFERENCIA POSITIVA = CUOTA × 0,40 y tipo mínimo del
  // 0,80 % en contratos de menos de un año.
  ceutaMelillaQuotaFactor: 0.4,
  minRateShortContractCeutaMelilla: 0.008,
  // La Palma (D.A. 57ª.2 LIRPF, redacción del RDL 23/2026): las especialidades de Ceuta y Melilla
  // se aplican a los rendimientos satisfechos desde la entrada en vigor del RDL 23/2026, el
  // 10-9-2026 (algoritmo AEAT, pág. 4), regularizando el tipo en los primeros pagos desde entonces.
  laPalmaFrom: "2026-09-10",
  // Regularización (art. 87 RIRPF): el tipo regularizado no puede pasar del 47 % (19 % en Ceuta,
  // Melilla y La Palma).
  maxRegularizedRate: 0.47,
  maxRegularizedRateCeutaMelilla: 0.19,
  sources: [
    src("Tabla 1: límites excluyentes de retención"),
    src("Tabla 2: escala de retención"),
    src("Cálculo de la base, cuota, límite del 43 % y tipo de retención"),
    src("Tratamiento de Ceuta y Melilla (CEUMELI) y límites mínimos del tipo"),
    src("Regularización: tipo regularizado (TIPOREG), límites generales y del art. 87.5 RIRPF"),
    src("Normativa, pág. 4: RDL 23/2026 (La Palma, desde el 10 de septiembre de 2026)"),
    {
      title: "Ley 35/2006, del IRPF, texto consolidado (BOE-A-2006-20764)",
      reference: "D.A. 57ª.2 (retenciones en la isla de La Palma), redacción del RDL 23/2026",
      url: "https://www.boe.es/buscar/act.php?id=BOE-A-2006-20764",
    },
  ],
};
