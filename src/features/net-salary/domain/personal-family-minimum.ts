import { round2 } from "@/lib/money";
import type { PersonalFamilyMinimums } from "./params/types";
import type { Ascendant, Child, DisabilityDegree } from "./types";

export interface PersonalFamilyMinimumBreakdown {
  readonly taxpayer: number;
  readonly descendants: number;
  readonly ascendants: number;
  readonly disability: number;
  readonly total: number;
}

/** A descendant generates the minimum if under 25 or disabled, whatever their age (art. 58 LIRPF). */
export function qualifyingChildren(children: readonly Child[]): Child[] {
  return (
    children
      .filter((c) => c.age < 25 || c.disability !== "none")
      // The AEAT orders descendants from oldest to youngest to assign 1st, 2nd, 3rd...
      .sort((a, b) => b.age - a.age)
  ); // `filter` already returned a copy
}

/** An ascendant generates the minimum if 65 or older, or disabled (art. 59 LIRPF). */
export function qualifyingAscendants(ascendants: readonly Ascendant[]): Ascendant[] {
  return ascendants.filter((a) => a.age >= 65 || a.disability !== "none");
}

function disabilityAmount(
  degree: DisabilityDegree,
  reducedMobility: boolean,
  m: PersonalFamilyMinimums,
  amounts: { readonly disability33: number; readonly disability65: number } = m,
): number {
  if (degree === "none") return 0;
  const base = degree === "65plus" ? amounts.disability65 : amounts.disability33;
  const assistance = degree === "65plus" || reducedMobility ? m.disabilityAssistance : 0;
  return base + assistance;
}

/**
 * Personal and family minimum (arts. 56-61 LIRPF, or the region's replacement amounts), computed
 * as in the AEAT withholding algorithm: each child counts by half when shared, and each ascendant's
 * amount is divided among the descendants they live with.
 */
export function personalFamilyMinimum(
  params: {
    readonly age: number;
    readonly disability: DisabilityDegree;
    readonly reducedMobility: boolean;
    readonly children: readonly Child[];
    readonly ascendants: readonly Ascendant[];
  },
  m: PersonalFamilyMinimums,
): PersonalFamilyMinimumBreakdown {
  const taxpayer =
    m.taxpayer +
    (params.age >= 65 ? m.taxpayerOver65 : 0) +
    (params.age >= 75 ? m.taxpayerOver75 : 0);

  let descendants = 0;
  let descendantsDisability = 0;
  qualifyingChildren(params.children).forEach((child, index) => {
    const factor = child.shared ? 0.5 : 1;
    const ordinal = m.descendants[Math.min(index, 3)] ?? 0;
    descendants += ordinal * factor;
    if (child.age < 3) descendants += m.descendantUnder3 * factor;
    descendantsDisability +=
      disabilityAmount(child.disability, child.reducedMobility, m, m.descendantDisability) * factor;
  });

  let ascendants = 0;
  let ascendantsDisability = 0;
  for (const a of qualifyingAscendants(params.ascendants)) {
    const share = 1 / Math.max(1, Math.floor(a.cohabitants));
    ascendants += m.ascendantOver65OrDisabled * share;
    if (a.age >= 75) ascendants += m.ascendantOver75 * share;
    ascendantsDisability += disabilityAmount(a.disability, a.reducedMobility, m) * share;
  }

  const disability =
    disabilityAmount(params.disability, params.reducedMobility, m) +
    round2(descendantsDisability) +
    round2(ascendantsDisability);

  const roundedDescendants = round2(descendants);
  const roundedAscendants = round2(ascendants);
  return {
    taxpayer,
    descendants: roundedDescendants,
    ascendants: roundedAscendants,
    disability,
    total: taxpayer + roundedDescendants + roundedAscendants + disability,
  };
}
