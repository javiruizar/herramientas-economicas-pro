import { describe, expect, it } from "vitest";
import type { ScaleRow } from "@/lib/money";
import { AVAILABLE_YEARS, getRegionalParams, getYearParams, REGION_CODES } from ".";

/**
 * Guards against typos when copying official tables: each row's published quota must equal the
 * previous quota plus the previous rate applied over the bracket (within the cent of rounding).
 */
function expectConsistentScale(scale: readonly ScaleRow[]) {
  expect(scale[0]).toMatchObject({ from: 0, quota: 0 });
  for (let i = 1; i < scale.length; i++) {
    const prev = scale[i - 1]!;
    const row = scale[i]!;
    expect(row.from).toBeGreaterThan(prev.from);
    expect(row.rate).toBeGreaterThan(prev.rate);
    expect(
      Math.abs(row.quota - (prev.quota + (row.from - prev.from) * prev.rate)),
    ).toBeLessThanOrEqual(0.011);
  }
}

describe.each(AVAILABLE_YEARS)("fiscal parameters %i", (year) => {
  const params = getYearParams(year)!;

  it("has a consistent state scale", () => expectConsistentScale(params.stateIncomeTax.scale));
  it("has a consistent withholding scale", () => expectConsistentScale(params.withholding.scale));

  it("cites official sources for every block", () => {
    for (const block of [params.socialSecurity, params.stateIncomeTax, params.withholding]) {
      expect(block.sources.length).toBeGreaterThan(0);
      for (const s of block.sources)
        expect(s.url).toMatch(/^https:\/\/(www\.boe\.es|sede\.agenciatributaria\.gob\.es)\//);
    }
  });

  it.each(REGION_CODES.filter((code) => getRegionalParams(year, code)))(
    "has consistent data for %s",
    (code) => {
      const regional = getRegionalParams(year, code)!;
      expectConsistentScale(regional.scale);
      expect(regional.sources.length).toBeGreaterThan(0);
      for (const s of regional.sources)
        expect(s.url).toMatch(
          /^https:\/\/(www\.boe\.es|sede\.agenciatributaria\.gob\.es|www\.hacienda\.gob\.es)\//,
        );
      // Art. 46.1.a) Ley 22/2009: regions may move each minimum by at most ±10 % of the state one.
      const state = params.stateIncomeTax.minimums;
      const m = regional.minimums;
      const pairs: [number, number][] = [
        [m.taxpayer, state.taxpayer],
        [m.taxpayerOver65, state.taxpayerOver65],
        [m.taxpayerOver75, state.taxpayerOver75],
        ...m.descendants.map((d, i): [number, number] => [d, state.descendants[i]!]),
        [m.descendantUnder3, state.descendantUnder3],
        [m.ascendantOver65OrDisabled, state.ascendantOver65OrDisabled],
        [m.ascendantOver75, state.ascendantOver75],
        [m.disability33, state.disability33],
        [m.disability65, state.disability65],
        [m.disabilityAssistance, state.disabilityAssistance],
      ];
      for (const [regionalAmount, stateAmount] of pairs) {
        expect(regionalAmount).toBeGreaterThanOrEqual(stateAmount * 0.9 - 1e-9);
        expect(regionalAmount).toBeLessThanOrEqual(stateAmount * 1.1 + 1e-9);
      }
    },
  );
});
