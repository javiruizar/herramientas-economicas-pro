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
    },
  );
});
