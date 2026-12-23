import type { Source } from "../../types";

/**
 * Official documents shared by the regional files.
 *
 * Every region except Extremadura and the Comunitat Valenciana keeps for 2026 the scale and
 * minimums it applied in 2025: the Ministry of Finance's yearly report on regional taxation lists
 * the 2026 changes and only those two regions modified their scale; no region changed its
 * minimums. The 2025 amounts are taken from the AEAT's Renta 2025 manual, which transcribes the
 * regional laws, and each file names the article of the regional law they come from.
 */
const MANUAL_RENTA_2025 = {
  title: "AEAT, Manual práctico de Renta 2025, parte 1 (edición de 20-05-2026)",
  url: "https://sede.agenciatributaria.gob.es/static_files/Sede/Biblioteca/Manual/Practicos/IRPF/IRPF-2025/ManualRenta2025Parte1_es_es.pdf",
} as const;

const MEDIDAS_2026_CAP_I = {
  title:
    "Ministerio de Hacienda, Tributación autonómica. Medidas 2026, capítulo I (resumen de la regulación de las CC.AA.)",
  url: "https://www.hacienda.gob.es/sgfal/financiacionterritorial/autonomica/capitulo-i-tributacion-autonomica-2026.pdf",
} as const;

const MEDIDAS_2026_CAP_II = {
  title:
    "Ministerio de Hacienda, Tributación autonómica. Medidas 2026, capítulo II (novedades de 2026 por comunidad)",
  url: "https://www.hacienda.gob.es/sgfal/financiacionterritorial/autonomica/capitulo-ii-tributacion-autonomica-2026.pdf",
} as const;

export const manual = (reference: string): Source => ({ ...MANUAL_RENTA_2025, reference });
export const medidas2026 = (reference: string): Source => ({ ...MEDIDAS_2026_CAP_II, reference });

/** Source stating that the 2025 scale and minimums still apply in 2026. */
export const unchangedIn2026 = (region: string): Source => ({
  ...MEDIDAS_2026_CAP_I,
  reference: `Apartados 1.1 y 1.2 y anexo I (${region}: sin cambios en la escala ni en los mínimos para 2026)`,
});
