import { MADRID_2026 } from "./2026/regions/madrid";
import { SOCIAL_SECURITY_2026 } from "./2026/social-security";
import { STATE_INCOME_TAX_2026 } from "./2026/state-income-tax";
import { WITHHOLDING_2026 } from "./2026/withholding";
import type { FiscalYearParams, RegionalIncomeTaxParams } from "./types";

export type { FiscalYearParams, RegionalIncomeTaxParams } from "./types";

export const REGION_CODES = [
  "andalucia",
  "aragon",
  "asturias",
  "baleares",
  "canarias",
  "cantabria",
  "castilla-la-mancha",
  "castilla-y-leon",
  "cataluna",
  "ceuta",
  "comunidad-valenciana",
  "extremadura",
  "galicia",
  "madrid",
  "melilla",
  "murcia",
  "la-rioja",
  "navarra",
  "pais-vasco",
] as const;

export type RegionCode = (typeof REGION_CODES)[number];

export type RegionStatus = "available" | "pending" | "foral";

export interface Region {
  readonly code: RegionCode;
  readonly name: string;
  readonly status: RegionStatus;
}

const FORAL: ReadonlySet<RegionCode> = new Set(["navarra", "pais-vasco"]);

const REGION_NAMES: Record<RegionCode, string> = {
  andalucia: "Andalucía",
  aragon: "Aragón",
  asturias: "Principado de Asturias",
  baleares: "Illes Balears",
  canarias: "Canarias",
  cantabria: "Cantabria",
  "castilla-la-mancha": "Castilla-La Mancha",
  "castilla-y-leon": "Castilla y León",
  cataluna: "Cataluña",
  ceuta: "Ceuta",
  "comunidad-valenciana": "Comunitat Valenciana",
  extremadura: "Extremadura",
  galicia: "Galicia",
  madrid: "Comunidad de Madrid",
  melilla: "Melilla",
  murcia: "Región de Murcia",
  "la-rioja": "La Rioja",
  navarra: "Navarra (régimen foral)",
  "pais-vasco": "País Vasco (régimen foral)",
};

const YEARS: Record<number, FiscalYearParams> = {
  2026: {
    year: 2026,
    socialSecurity: SOCIAL_SECURITY_2026,
    stateIncomeTax: STATE_INCOME_TAX_2026,
    withholding: WITHHOLDING_2026,
  },
};

/** Regional parameters by year. Adding a region = adding its data file and an entry here. */
const REGIONAL: Record<number, Partial<Record<RegionCode, RegionalIncomeTaxParams>>> = {
  2026: { madrid: MADRID_2026 },
};

export const AVAILABLE_YEARS: readonly number[] = Object.keys(YEARS)
  .map(Number)
  .sort((a, b) => b - a);

export function getYearParams(year: number): FiscalYearParams | undefined {
  return YEARS[year];
}

export function getRegionalParams(
  year: number,
  region: RegionCode,
): RegionalIncomeTaxParams | undefined {
  return REGIONAL[year]?.[region];
}

export function listRegions(year: number): Region[] {
  return REGION_CODES.map((code) => ({
    code,
    name: REGION_NAMES[code],
    status: FORAL.has(code) ? "foral" : getRegionalParams(year, code) ? "available" : "pending",
  }));
}
