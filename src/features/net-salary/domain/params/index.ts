import { ANDALUCIA_2026 } from "./2026/regions/andalucia";
import { ARAGON_2026 } from "./2026/regions/aragon";
import { ASTURIAS_2026 } from "./2026/regions/asturias";
import { BALEARES_2026 } from "./2026/regions/baleares";
import { CANARIAS_2026 } from "./2026/regions/canarias";
import { CANTABRIA_2026 } from "./2026/regions/cantabria";
import { CASTILLA_LA_MANCHA_2026 } from "./2026/regions/castilla-la-mancha";
import { CASTILLA_Y_LEON_2026 } from "./2026/regions/castilla-y-leon";
import { CATALUNA_2026 } from "./2026/regions/cataluna";
import { CEUTA_MELILLA_2026 } from "./2026/regions/ceuta-melilla";
import { COMUNIDAD_VALENCIANA_2026 } from "./2026/regions/comunidad-valenciana";
import { EXTREMADURA_2026 } from "./2026/regions/extremadura";
import { GALICIA_2026 } from "./2026/regions/galicia";
import { LA_RIOJA_2026 } from "./2026/regions/la-rioja";
import { MADRID_2026 } from "./2026/regions/madrid";
import { MURCIA_2026 } from "./2026/regions/murcia";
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

/** Autonomous cities whose residents get the 60 % deduction of art. 68.4 LIRPF. */
export const CEUTA_MELILLA: ReadonlySet<RegionCode> = new Set(["ceuta", "melilla"]);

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
  2026: {
    andalucia: ANDALUCIA_2026,
    aragon: ARAGON_2026,
    asturias: ASTURIAS_2026,
    baleares: BALEARES_2026,
    canarias: CANARIAS_2026,
    cantabria: CANTABRIA_2026,
    "castilla-la-mancha": CASTILLA_LA_MANCHA_2026,
    "castilla-y-leon": CASTILLA_Y_LEON_2026,
    cataluna: CATALUNA_2026,
    ceuta: CEUTA_MELILLA_2026,
    "comunidad-valenciana": COMUNIDAD_VALENCIANA_2026,
    extremadura: EXTREMADURA_2026,
    galicia: GALICIA_2026,
    madrid: MADRID_2026,
    melilla: CEUTA_MELILLA_2026,
    murcia: MURCIA_2026,
    "la-rioja": LA_RIOJA_2026,
  },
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
