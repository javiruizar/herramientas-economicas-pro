import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import {
  CompoundInterestCalculator,
  readCompoundInterestParams,
} from "./compound-interest-calculator";

describe("readCompoundInterestParams", () => {
  it("maps the legacy `years` parameter", () => {
    expect(readCompoundInterestParams(new URLSearchParams("years=15"))).toMatchObject({
      term: "15",
      termUnit: "years",
    });
  });

  it("prefers `term` when both are present", () => {
    const values = readCompoundInterestParams(
      new URLSearchParams("years=15&term=18&termUnit=months"),
    );
    expect(values).toMatchObject({ term: "18", termUnit: "months" });
  });
});

describe("CompoundInterestCalculator", () => {
  it("lets the user type the term in months", async () => {
    const user = userEvent.setup();
    render(<CompoundInterestCalculator />);
    await user.click(screen.getByRole("radio", { name: "Meses" }));
    const term = screen.getByLabelText("Plazo");
    expect(term).toHaveValue("240");
    await user.clear(term);
    await user.type(term, "30");
    expect(screen.getByText("2 años y 6 meses")).toBeInTheDocument();
    expect(screen.getByText("Capital final a 2 años y 6 meses")).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "3 (6 meses)" })).toBeInTheDocument();
  });

  it("validates the maximum term in months", async () => {
    const user = userEvent.setup();
    render(<CompoundInterestCalculator />);
    await user.click(screen.getByRole("radio", { name: "Meses" }));
    const term = screen.getByLabelText("Plazo");
    await user.clear(term);
    await user.type(term, "1300");
    expect(screen.getByText("Máximo 1.200 meses (100 años)")).toBeInTheDocument();
    expect(term).toHaveAttribute("aria-invalid", "true");
  });
});
