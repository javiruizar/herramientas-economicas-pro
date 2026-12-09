import type { SocialSecurityParams, Source } from "../types";

const ORDEN_COTIZACION_2026 = {
  title: "Orden PJC/297/2026, de 30 de marzo, normas de cotización para 2026 (BOE-A-2026-7296)",
  url: "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-7296",
} as const;

const src = (reference: string): Source => ({ ...ORDEN_COTIZACION_2026, reference });

/**
 * Régimen General de la Seguridad Social, 2026. All values from Orden PJC/297/2026.
 */
export const SOCIAL_SECURITY_2026: SocialSecurityParams = {
  // Art. 2.1: tope máximo de la base de cotización, 5.101,20 €/mes.
  maxMonthlyBase: 5_101.2,
  worker: {
    // Art. 4.a): contingencias comunes 28,30 % (23,60 % empresa, 4,70 % trabajador).
    commonContingencies: 0.047,
    // Art. 33.2.a).1º: desempleo, contratación indefinida 7,05 % (5,50 % / 1,55 %).
    unemploymentIndefinite: 0.0155,
    // Art. 33.2.a).2º: desempleo, duración determinada 8,30 % (6,70 % / 1,60 %).
    unemploymentTemporary: 0.016,
    // Art. 33.2.c): formación profesional 0,70 % (0,60 % / 0,10 %).
    vocationalTraining: 0.001,
    // Art. 16: mecanismo de equidad intergeneracional 0,90 % (0,75 % / 0,15 %).
    intergenerationalEquity: 0.0015,
  },
  employer: {
    commonContingencies: 0.236, // Art. 4.a)
    unemploymentIndefinite: 0.055, // Art. 33.2.a).1º
    unemploymentTemporary: 0.067, // Art. 33.2.a).2º
    vocationalTraining: 0.006, // Art. 33.2.c)
    wageGuaranteeFund: 0.002, // Art. 33.2.b): FOGASA 0,20 % a cargo de la empresa
    intergenerationalEquity: 0.0075, // Art. 16
  },
  // Art. 17.1: cotización adicional de solidaridad sobre la retribución que excede la base máxima.
  solidarity: [
    { from: 5_101.2, upTo: 5_611.32, workerRate: 0.0019, employerRate: 0.0096 },
    { from: 5_611.32, upTo: 7_651.8, workerRate: 0.0021, employerRate: 0.0104 },
    { from: 7_651.8, upTo: null, workerRate: 0.0024, employerRate: 0.0122 },
  ],
  sources: [
    src("Art. 2.1 (tope máximo de cotización)"),
    src("Art. 4 (tipos de contingencias comunes)"),
    src("Art. 16 (mecanismo de equidad intergeneracional)"),
    src("Art. 17 (cotización adicional de solidaridad)"),
    src("Art. 33 (desempleo, FOGASA y formación profesional)"),
  ],
};
