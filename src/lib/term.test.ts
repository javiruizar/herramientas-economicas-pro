import { describe, expect, it } from "vitest";
import { convertTerm, describeTerm, termInMonths } from "./term";

describe("termInMonths", () => {
  it.each([
    [{ term: 30, termUnit: "years" as const }, 360],
    [{ term: 306, termUnit: "months" as const }, 306],
  ])("converts %o to %i months", (term, months) => {
    expect(termInMonths(term)).toBe(months);
  });
});

describe("describeTerm", () => {
  it.each([
    [360, "30 años"],
    [12, "1 año"],
    [306, "25 años y 6 meses"],
    [13, "1 año y 1 mes"],
    [7, "7 meses"],
  ])("describes %i months as %s", (months, text) => {
    expect(describeTerm(months)).toBe(text);
  });
});

describe("convertTerm", () => {
  it.each([
    [{ term: "30", termUnit: "years" }, "months", "360"],
    [{ term: "360", termUnit: "months" }, "years", "30"],
    [{ term: "306", termUnit: "months" }, "years", "26"],
    [{ term: "5", termUnit: "months" }, "years", "1"],
    [{ term: "", termUnit: "years" }, "months", ""],
  ] as const)("%o to %s -> %s", (raw, unit, expected) => {
    expect(convertTerm(raw, unit)).toMatchObject({ term: expected, termUnit: unit });
  });
});
