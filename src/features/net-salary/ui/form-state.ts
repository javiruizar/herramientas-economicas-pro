import { toInputString } from "@/lib/number-input";
import { NET_SALARY_DEFAULTS } from "../domain/schema";
import { DISABILITY_DEGREES, type DisabilityDegree } from "../domain/types";

export interface RawChild {
  readonly age: string;
  readonly disability: DisabilityDegree;
  readonly reducedMobility: boolean;
  readonly shared: boolean;
}

export interface RawAscendant {
  readonly age: string;
  readonly disability: DisabilityDegree;
  readonly reducedMobility: boolean;
  readonly cohabitants: string;
}

export interface RawSalaryChange {
  readonly enabled: boolean;
  readonly previousGrossAnnual: string;
  /** "2" … "12", or "" while no month is chosen. */
  readonly fromMonth: string;
  readonly backdated: boolean;
}

export const NO_SALARY_CHANGE: RawSalaryChange = {
  enabled: false,
  previousGrossAnnual: "",
  fromMonth: "",
  backdated: false,
};

/** What the form holds before validation (numbers as typed text). */
export interface RawNetSalary {
  readonly year: string;
  readonly region: string;
  readonly grossAnnual: string;
  readonly payments: string;
  readonly age: string;
  readonly contractType: string;
  readonly familySituation: string;
  readonly disability: string;
  readonly reducedMobility: boolean;
  readonly worksInCeutaMelilla: boolean;
  readonly worksInLaPalma: boolean;
  readonly salaryChange: RawSalaryChange;
  readonly children: readonly RawChild[];
  readonly ascendants: readonly RawAscendant[];
}

/** A new child is shared by default: living with both parents splits the minimum (art. 61 LIRPF). */
export const NEW_CHILD: RawChild = {
  age: "",
  disability: "none",
  reducedMobility: false,
  shared: true,
};
export const NEW_ASCENDANT: RawAscendant = {
  age: "",
  disability: "none",
  reducedMobility: false,
  cohabitants: "1",
};

const d = NET_SALARY_DEFAULTS;
export const DEFAULT_RAW_NET_SALARY: RawNetSalary = {
  year: String(d.year),
  region: d.region,
  grossAnnual: toInputString(d.grossAnnual),
  payments: String(d.payments),
  age: String(d.age),
  contractType: d.contractType,
  familySituation: String(d.familySituation),
  disability: d.disability,
  reducedMobility: d.reducedMobility,
  worksInCeutaMelilla: d.worksInCeutaMelilla,
  worksInLaPalma: d.worksInLaPalma,
  salaryChange: NO_SALARY_CHANGE,
  children: [],
  ascendants: [],
};

const SCALAR_KEYS = [
  "year",
  "region",
  "grossAnnual",
  "payments",
  "age",
  "contractType",
  "familySituation",
  "disability",
] as const;

const DISABILITY_CODE: Record<DisabilityDegree, string> = {
  none: "n",
  "33to65": "33",
  "65plus": "65",
};
const CODE_DISABILITY: Record<string, DisabilityDegree> = {
  n: "none",
  "33": "33to65",
  "65": "65plus",
};

const flag = (b: boolean) => (b ? "1" : "0");

/**
 * Query string for sharing a simulation. Descendants and ascendants are packed into one parameter
 * each to keep links short: `c=5-n-0-0_1-33-1-1` (age-disability-mobility-shared) and
 * `a=80-65-0-2` (age-disability-mobility-cohabitants).
 */
export function encodeNetSalary(raw: RawNetSalary): string {
  const params = new URLSearchParams();
  for (const key of SCALAR_KEYS) params.set(key, raw[key]);
  if (raw.reducedMobility) params.set("mob", "1");
  // Only meaningful in Ceuta and Melilla, where working there is the usual case.
  if (!raw.worksInCeutaMelilla) params.set("cm", "0");
  if (raw.worksInLaPalma) params.set("lp", "1");
  if (raw.salaryChange.enabled) {
    params.set("reg", "1");
    params.set("old", raw.salaryChange.previousGrossAnnual);
    params.set("from", raw.salaryChange.fromMonth);
    if (raw.salaryChange.backdated) params.set("back", "1");
  }
  if (raw.children.length > 0) {
    params.set(
      "c",
      raw.children
        .map((c) =>
          [c.age, DISABILITY_CODE[c.disability], flag(c.reducedMobility), flag(c.shared)].join("-"),
        )
        .join("_"),
    );
  }
  if (raw.ascendants.length > 0) {
    params.set(
      "a",
      raw.ascendants
        .map((a) =>
          [a.age, DISABILITY_CODE[a.disability], flag(a.reducedMobility), a.cohabitants].join("-"),
        )
        .join("_"),
    );
  }
  return params.toString();
}

function parseList<T>(
  value: string | null,
  max: number,
  parse: (parts: string[]) => T | null,
): T[] {
  if (!value) return [];
  return value
    .split("_")
    .slice(0, max)
    .map((item) => parse(item.split("-")))
    .filter((x): x is T => x !== null);
}

export function decodeNetSalary(params: URLSearchParams): RawNetSalary {
  const scalars: Record<string, string> = {};
  for (const key of SCALAR_KEYS) scalars[key] = params.get(key) ?? DEFAULT_RAW_NET_SALARY[key];

  const disability = (code: string | undefined): DisabilityDegree =>
    CODE_DISABILITY[code ?? "n"] ?? "none";

  const children = parseList(params.get("c"), 16, ([age, dis, mob, shared]) =>
    age === undefined
      ? null
      : { age, disability: disability(dis), reducedMobility: mob === "1", shared: shared === "1" },
  );
  const ascendants = parseList(params.get("a"), 6, ([age, dis, mob, cohabitants]) =>
    age === undefined
      ? null
      : {
          age,
          disability: disability(dis),
          reducedMobility: mob === "1",
          cohabitants: cohabitants ?? "1",
        },
  );

  const rawDisability = scalars.disability ?? "none";
  return {
    year: scalars.year ?? DEFAULT_RAW_NET_SALARY.year,
    region: scalars.region ?? DEFAULT_RAW_NET_SALARY.region,
    grossAnnual: scalars.grossAnnual ?? DEFAULT_RAW_NET_SALARY.grossAnnual,
    payments: scalars.payments ?? DEFAULT_RAW_NET_SALARY.payments,
    age: scalars.age ?? DEFAULT_RAW_NET_SALARY.age,
    contractType: scalars.contractType ?? DEFAULT_RAW_NET_SALARY.contractType,
    familySituation: scalars.familySituation ?? DEFAULT_RAW_NET_SALARY.familySituation,
    disability: (DISABILITY_DEGREES as readonly string[]).includes(rawDisability)
      ? rawDisability
      : "none",
    reducedMobility: params.get("mob") === "1",
    worksInCeutaMelilla: params.get("cm") !== "0",
    worksInLaPalma: params.get("lp") === "1",
    salaryChange:
      params.get("reg") === "1"
        ? {
            enabled: true,
            previousGrossAnnual: params.get("old") ?? "",
            fromMonth: params.get("from") ?? "",
            backdated: params.get("back") === "1",
          }
        : NO_SALARY_CHANGE,
    children,
    ascendants,
  };
}
