import { describe, expect, it } from "vitest";
import { netSalaryFormSchema } from "../domain/schema";
import {
  decodeNetSalary,
  DEFAULT_RAW_NET_SALARY,
  encodeNetSalary,
  NO_SALARY_CHANGE,
  type RawNetSalary,
} from "./form-state";

const family: RawNetSalary = {
  ...DEFAULT_RAW_NET_SALARY,
  grossAnnual: "42.500",
  familySituation: "2",
  disability: "33to65",
  reducedMobility: true,
  children: [
    { age: "5", disability: "none", reducedMobility: false, shared: false },
    { age: "1", disability: "33to65", reducedMobility: true, shared: true },
  ],
  ascendants: [{ age: "80", disability: "65plus", reducedMobility: false, cohabitants: "2" }],
  salaryChange: { enabled: true, previousGrossAnnual: "40.000", fromMonth: "3", backdated: true },
};

describe("net salary URL codec", () => {
  it("round-trips a full simulation", () => {
    const decoded = decodeNetSalary(new URLSearchParams(encodeNetSalary(family)));
    expect(decoded).toEqual(family);
  });

  it("falls back to defaults with an empty query string", () => {
    expect(decodeNetSalary(new URLSearchParams())).toEqual(DEFAULT_RAW_NET_SALARY);
  });

  it("produces values the schema accepts", () => {
    const result = netSalaryFormSchema.safeParse(
      decodeNetSalary(new URLSearchParams(encodeNetSalary(family))),
    );
    expect(result.success).toBe(true);
    expect(result.data?.grossAnnual).toBe(42_500);
    expect(result.data?.salaryChange).toEqual({
      enabled: true,
      previousGrossAnnual: 40_000,
      fromMonth: 3,
      backdated: true,
    });
  });

  it("asks for the previous salary and the month only when the salary changed", () => {
    const pending = { ...family, salaryChange: { ...NO_SALARY_CHANGE, enabled: true } };
    const result = netSalaryFormSchema.safeParse(pending);
    const paths = result.error?.issues.map((i) => i.path.join("."));
    expect(paths).toEqual(
      expect.arrayContaining(["salaryChange.previousGrossAnnual", "salaryChange.fromMonth"]),
    );
    const off = { ...family, salaryChange: NO_SALARY_CHANGE };
    expect(netSalaryFormSchema.safeParse(off).success).toBe(true);
  });

  it("ignores garbage in lists without crashing", () => {
    const decoded = decodeNetSalary(new URLSearchParams("c=__x&a=&disability=foo"));
    expect(decoded.disability).toBe("none");
    expect(netSalaryFormSchema.safeParse(decoded).success).toBe(false);
  });
});
