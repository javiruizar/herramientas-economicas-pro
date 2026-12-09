import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { convertTerm, MortgageCalculator, readMortgageParams } from "./mortgage-calculator";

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

describe("readMortgageParams", () => {
  it("maps the legacy `years` parameter", () => {
    expect(readMortgageParams(new URLSearchParams("years=25"))).toMatchObject({
      term: "25",
      termUnit: "years",
    });
  });

  it("prefers `term` when both are present", () => {
    const values = readMortgageParams(new URLSearchParams("years=25&term=300&termUnit=months"));
    expect(values).toMatchObject({ term: "300", termUnit: "months" });
  });
});

describe("MortgageCalculator", () => {
  it("lets the user type the term in months", async () => {
    const user = userEvent.setup();
    render(<MortgageCalculator />);
    await user.click(screen.getByRole("radio", { name: "Meses" }));
    const term = screen.getByLabelText("Plazo");
    expect(term).toHaveValue("360");
    await user.clear(term);
    await user.type(term, "306");
    expect(screen.getByText("306 cuotas mensuales (25 años y 6 meses)")).toBeInTheDocument();
  });

  it("validates the maximum term in months", async () => {
    const user = userEvent.setup();
    render(<MortgageCalculator />);
    await user.click(screen.getByRole("radio", { name: "Meses" }));
    const term = screen.getByLabelText("Plazo");
    await user.clear(term);
    await user.type(term, "500");
    expect(screen.getByText("Máximo 480 meses (40 años)")).toBeInTheDocument();
    expect(term).toHaveAttribute("aria-invalid", "true");
  });
});
