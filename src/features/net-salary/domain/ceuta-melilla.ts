import { CEUTA_MELILLA, type FiscalYearParams } from "./params";
import type { NetSalaryInput } from "./types";

/**
 * True when the salary gets the deduction for income obtained in Ceuta or Melilla (art. 68.4
 * LIRPF): the taxpayer lives there and the work is done there. This is the AEAT algorithm's
 * CEUMELI = S (RESICEME = S and RENCEME = S).
 *
 * Residents for at least three years with a third of their assets there can also apply it to
 * income obtained elsewhere (art. 68.4.1º.b); that case is not covered.
 */
export function hasCeutaMelillaDeduction(
  input: Pick<NetSalaryInput, "region" | "worksInCeutaMelilla">,
): boolean {
  return CEUTA_MELILLA.has(input.region) && input.worksInCeutaMelilla;
}

/**
 * True when the same deduction applies to a resident of the island of La Palma (Canarias) who
 * works there, in the years listed by D.A. 57ª LIRPF. The AEAT algorithm handles it through the
 * same CEUMELI branch.
 */
export function hasLaPalmaDeduction(
  input: Pick<NetSalaryInput, "region" | "worksInLaPalma">,
  p: FiscalYearParams,
): boolean {
  return input.region === "canarias" && input.worksInLaPalma && p.stateIncomeTax.laPalmaDeduction;
}

/** Ceuta, Melilla or La Palma: the 60 % of art. 68.4 LIRPF and its withholding reduction. */
export function hasSixtyPercentDeduction(
  input: Pick<NetSalaryInput, "region" | "worksInCeutaMelilla" | "worksInLaPalma">,
  p: FiscalYearParams,
): boolean {
  return hasCeutaMelillaDeduction(input) || hasLaPalmaDeduction(input, p);
}
