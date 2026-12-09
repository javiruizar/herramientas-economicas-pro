import { describe, expect, it } from "vitest";
import { parseLocaleNumber, toInputString, zNumber } from "./number-input";

describe("parseLocaleNumber", () => {
  it.each([
    ["1500", 1500],
    ["2,75", 2.75],
    ["2.75", 2.75],
    ["200.000", 200_000],
    ["1.234.567", 1_234_567],
    ["200.000,50", 200_000.5],
    [" 30 000 € ", 30_000],
    ["-1,5", -1.5],
    ["7%", 7],
  ])("parses %s as %d", (raw, expected) => {
    expect(parseLocaleNumber(raw)).toBe(expected);
  });

  it.each(["", "abc", "1,2,3", "--1", "1e5"])("rejects %j", (raw) => {
    expect(parseLocaleNumber(raw)).toBeNaN();
  });
});

describe("zNumber", () => {
  it("accepts strings and numbers", () => {
    expect(zNumber().parse("2,5")).toBe(2.5);
    expect(zNumber().parse(3)).toBe(3);
  });

  it("returns a Spanish message for invalid input", () => {
    const result = zNumber().safeParse("");
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Introduce un número válido");
  });
});

describe("toInputString", () => {
  it("uses a decimal comma", () => {
    expect(toInputString(2.75)).toBe("2,75");
    expect(toInputString(200000)).toBe("200000");
  });
});
