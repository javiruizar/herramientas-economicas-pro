import { describe, expect, it } from "vitest";
import { netSalaryFormSchema } from "../domain/schema";
import {
  decodeNetSalary,
  DEFAULT_RAW_NET_SALARY,
  encodeNetSalary,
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
  });

  it("ignores garbage in lists without crashing", () => {
    const decoded = decodeNetSalary(new URLSearchParams("c=__x&a=&disability=foo"));
    expect(decoded.disability).toBe("none");
    expect(netSalaryFormSchema.safeParse(decoded).success).toBe(false);
  });
});
