import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { applyScale, marginalRate, round2, truncate2, type ScaleRow } from "./money";

describe("round2", () => {
  it.each([
    [1.005, 1.01],
    [2.675, 2.68],
    [0.004, 0],
    [-1.005, -1.01],
    [10, 10],
  ])("round2(%d) = %d", (input, expected) => {
    expect(round2(input)).toBe(expected);
  });
});

describe("truncate2", () => {
  it.each([
    [17.85964523, 17.85],
    [17.85, 17.85],
    [0.019, 0.01],
    [19.999, 19.99],
  ])("truncate2(%d) = %d", (input, expected) => {
    expect(truncate2(input)).toBe(expected);
  });
});

describe("applyScale", () => {
  const scale: ScaleRow[] = [
    { from: 0, quota: 0, rate: 0.1 },
    { from: 10_000, quota: 1_000, rate: 0.2 },
    { from: 20_000, quota: 3_000, rate: 0.3 },
  ];

  it("returns 0 for non positive bases", () => {
    expect(applyScale(0, scale)).toBe(0);
    expect(applyScale(-5, scale)).toBe(0);
  });

  it("adds the row quota and the rate over the rest of the base", () => {
    expect(applyScale(25_000, scale)).toBeCloseTo(1_000 + 2_000 + 1_500);
  });

  it("is monotonic", () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 1e7, noNaN: true }),
        fc.double({ min: 0, max: 1e5, noNaN: true }),
        (base, delta) => {
          expect(applyScale(base + delta, scale)).toBeGreaterThanOrEqual(
            applyScale(base, scale) - 1e-6,
          );
        },
      ),
    );
  });

  it("finds the marginal rate", () => {
    expect(marginalRate(5_000, scale)).toBe(0.1);
    expect(marginalRate(9_999, scale)).toBe(0.1);
    expect(marginalRate(10_001, scale)).toBe(0.2);
    expect(marginalRate(1e9, scale)).toBe(0.3);
  });
});
