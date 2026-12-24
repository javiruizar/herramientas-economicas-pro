import { expect, test } from "@playwright/test";

test.describe("home", () => {
  test("links to the three calculators", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const tools = page
      .getByRole("region", { name: "Herramientas" })
      .or(page.locator("section[aria-labelledby=herramientas]"));
    await expect(tools.getByRole("link")).toHaveCount(3);
    await tools.getByRole("link", { name: /sueldo neto/i }).click();
    await expect(page).toHaveURL(/\/sueldo-neto/);
  });
});

test.describe("compound interest", () => {
  test("recalculates and keeps the simulation in the URL", async ({ page }) => {
    await page.goto("/interes-compuesto");
    await page.getByLabel("Capital inicial").fill("1000");
    await page.getByLabel("Aportación periódica").fill("0");
    await page.getByLabel("Rentabilidad anual esperada").fill("5");
    await page.getByLabel("Plazo").fill("10");
    // 1.000 × 1,05^10 = 1.628,89 €
    await expect(page.getByText(/1\.628,89\s€/).first()).toBeVisible();
    await expect(page).toHaveURL(/initialCapital=1000/);

    const url = page.url();
    await page.goto("about:blank");
    await page.goto(url);
    await expect(page.getByLabel("Capital inicial")).toHaveValue("1000");
    await expect(page.getByText(/1\.628,89\s€/).first()).toBeVisible();
  });

  test("shows validation errors next to the field", async ({ page }) => {
    await page.goto("/interes-compuesto");
    const years = page.getByLabel("Plazo");
    await years.fill("0");
    await expect(page.getByText("Debe ser al menos 1")).toBeVisible();
    await expect(years).toHaveAttribute("aria-invalid", "true");
  });

  test("accepts the term in months (also from links using the old `years` parameter)", async ({
    page,
  }) => {
    await page.goto(
      "/interes-compuesto?initialCapital=1000&contribution=0&annualRatePct=5&years=10&inflationPct=0",
    );
    await expect(page.getByText(/1\.628,89\s€/).first()).toBeVisible();

    const term = page.getByLabel("Plazo");
    await page.getByText("Meses", { exact: true }).click();
    await expect(term).toHaveValue("120");
    await term.fill("18");
    // 1.000 × 1,05^1,5 = 1.075,93 €
    await expect(page.getByText(/1\.075,93\s€/).first()).toBeVisible();
    await expect(page.getByText("Capital final a 1 año y 6 meses")).toBeVisible();
    await expect(page.getByRole("rowheader", { name: "2 (6 meses)" })).toBeVisible();
    await expect(page).toHaveURL(/termUnit=months/);
    await expect(page).toHaveURL(/term=18/);
  });
});

test.describe("mortgage", () => {
  test("computes the monthly payment (also from links using the old `years` parameter)", async ({
    page,
  }) => {
    await page.goto("/hipoteca?loanAmount=200000&years=30&rateType=fixed&fixedRatePct=3");
    // P·i/(1-(1+i)^-n) with i = 0,25 % and n = 360 -> 843,21 €
    await expect(page.getByText(/843,21\s€/).first()).toBeVisible();
  });

  test("accepts the term in months and converts when switching units", async ({ page }) => {
    await page.goto("/hipoteca");
    const term = page.getByLabel("Plazo");
    await expect(term).toHaveValue("30");
    await page.getByText("Meses", { exact: true }).click();
    await expect(term).toHaveValue("360");
    await term.fill("306");
    await expect(page.getByText("306 cuotas mensuales (25 años y 6 meses)")).toBeVisible();
    await expect(page).toHaveURL(
      /term=306&termUnit=months|termUnit=months.*term=306|term=306.*termUnit=months/,
    );
    await expect(page.getByRole("rowheader", { name: "26 (6 meses)" })).toBeVisible();
  });

  test("adds partial prepayments that reduce the term or the payment", async ({ page }) => {
    await page.goto(
      "/hipoteca?loanAmount=200000&term=30&termUnit=years&rateType=fixed&fixedRatePct=3",
    );
    await page.getByRole("button", { name: "+ Añadir amortización anticipada" }).click();
    const item = page.getByRole("group", { name: "Amortización 1" });
    await item.getByLabel("Mes del préstamo").fill("12");
    await expect(item.getByText(/Tras la cuota 12: año 1, mes 12/)).toBeVisible();
    await item.getByLabel("Importe").fill("20000");
    await expect(page).toHaveURL(/am=12-20000-t/);
    await expect(page.getByText("Intereses que te ahorras")).toBeVisible();
    await expect(page.getByText(/antes$/)).toBeVisible();
    await item.getByText("Reducir cuota", { exact: true }).click();
    await expect(page).toHaveURL(/am=12-20000-c/);
    await expect(page.getByText("Mismo plazo: 360 cuotas")).toBeVisible();
  });

  test("expands a year of the amortization table to show each month", async ({ page }) => {
    await page.goto(
      "/hipoteca?loanAmount=200000&term=30&termUnit=years&rateType=fixed&fixedRatePct=3",
    );
    const year = page.getByRole("button", { name: "1", exact: true });
    await expect(year).toHaveAttribute("aria-expanded", "false");
    await expect(page.getByRole("rowheader", { name: "Mes 1", exact: true })).toHaveCount(0);
    await year.click();
    await expect(year).toHaveAttribute("aria-expanded", "true");
    const first = page.getByRole("row", { name: /^Mes 1 / });
    await expect(first).toContainText("843,21");
    await expect(page.getByRole("rowheader", { name: "Mes 12", exact: true })).toBeVisible();
    await year.click();
    await expect(page.getByRole("rowheader", { name: "Mes 12", exact: true })).toHaveCount(0);
  });

  test("revises the Euríbor every 12 months with the estimated values", async ({ page }) => {
    await page.goto(
      "/hipoteca?loanAmount=200000&term=30&termUnit=years&rateType=variable&euriborPct=2,5&spreadPct=1",
    );
    await expect(page.getByText("Euríbor estimado en cada revisión")).toHaveCount(0);
    await page.getByText("Cada 12 meses", { exact: true }).click();
    await expect(page.getByLabel("Euríbor inicial")).toHaveValue("2,5");
    const estimate = page.getByLabel(/Euríbor estimado desde la cuota\s*13 /);
    await expect(estimate).toHaveAttribute("placeholder", "2,5");
    await estimate.fill("4");
    await expect(page).toHaveURL(/euriborReview=12.*eb=13-4/);
    // The next revision inherits the 4 %.
    await expect(page.getByLabel(/Euríbor estimado desde la cuota\s*25 /)).toHaveAttribute(
      "placeholder",
      "4",
    );
    const evolution = page.getByRole("region", { name: "Evolución del tipo y de la cuota" });
    // 200.000 € at 3,5 % over 30 years.
    await expect(evolution.getByRole("row", { name: /^1 / })).toContainText("898,09");
    await expect(evolution.getByRole("row", { name: /^13 / })).toContainText("5,00");
    await expect(page.getByText("Cuota en las revisiones")).toBeVisible();
  });

  test("shows the variable stage for mixed loans", async ({ page }) => {
    await page.goto("/hipoteca");
    await page.getByText("Mixta", { exact: true }).click();
    await expect(page.getByText("Cuota mensual en el tramo variable")).toBeVisible();
  });
});

test.describe("net salary", () => {
  test("single, 30.000 € in 14 payments: 16,42 % withholding", async ({ page }) => {
    await page.goto("/sueldo-neto");
    await page.getByLabel("Salario bruto anual").fill("30000");
    await expect(page.getByText("16,42 %").first()).toBeVisible();
    // Net annual = 30.000 - 1.950 - 4.926
    await expect(page.getByText(/23\.124,00\s€/).first()).toBeVisible();
    await expect(page.getByText("a devolver 327,98 €")).toBeVisible();
  });

  test("breaks the withholding quota down by bracket", async ({ page }) => {
    await page.goto("/sueldo-neto");
    await page.getByLabel("Salario bruto anual").fill("30000");
    const base = page.getByRole("table", { name: /escala aplicada a la base/i });
    await expect(base.getByRole("row", { name: /De 20\.200,00 € a 35\.200,00 €/ })).toContainText(
      ["5.850,00 €", "30 %", "1.755,00 €"].join(""),
    );
    const minimum = page.getByRole("table", { name: /escala aplicada al mínimo/i });
    await expect(minimum.getByRole("row", { name: /Hasta 12\.450,00 €/ })).toContainText(
      "1.054,50 €",
    );
  });

  test("links the annual quota to its breakdown", async ({ page }) => {
    await page.goto("/sueldo-neto");
    await page.getByLabel("Salario bruto anual").fill("30000");
    await page.getByRole("link", { name: /ver de dónde sale/ }).click();
    await expect(page).toHaveURL(/#ns-quota-breakdown$/);
    await expect(
      page.getByRole("heading", { name: "Desglose de la cuota de retención anual: 4.926,00 €" }),
    ).toBeInViewport();
  });

  test("regularises the rate after a salary change", async ({ page }) => {
    await page.goto("/sueldo-neto");
    await page.getByLabel("Salario bruto anual").fill("59500");
    await page.getByRole("radio", { name: /12 pagas/ }).check({ force: true });
    await page.getByRole("button", { name: /añadir hijo/i }).click();
    const child = page.getByRole("group", { name: "Hijo o descendiente 1" });
    await child.getByLabel("Edad a 31 de diciembre").fill("2");
    // Shared with the other parent by default.
    await expect(child.getByLabel(/en exclusiva/i)).not.toBeChecked();
    await expect(page.getByLabel("Salario bruto anual anterior")).toHaveCount(0);
    await page.getByLabel("Mi sueldo ha cambiado este año").check();
    await page.getByLabel("Salario bruto anual anterior").fill("58000");
    await expect(page.locator("p", { hasText: "Elige el mes" })).toBeVisible();
    await page.getByLabel("Mes de la primera nómina con el sueldo nuevo").selectOption("3");
    await page.getByRole("radio", { name: /Desde enero/ }).check({ force: true });
    await expect(page).toHaveURL(/reg=1&old=58000&from=3&back=1/);
    const card = page.getByRole("heading", { name: "Regularización por cambio de sueldo" });
    await expect(card).toBeVisible();
    // The summary shows the payslip after the change, with the regularised rate, by default.
    const after = page.getByRole("button", { name: "Después del cambio de sueldo" });
    await expect(after).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText(/Desde marzo, regularizado/)).toBeVisible();
    await expect(page.getByText("23,58 %").first()).toBeVisible();
    await page.getByRole("button", { name: "Antes del cambio de sueldo" }).click();
    await expect(page.getByText("Antes del cambio, con el sueldo anterior")).toBeVisible();
    await expect(page.getByText("23,23 %").first()).toBeVisible();
  });

  test("adds and removes children", async ({ page }) => {
    await page.goto("/sueldo-neto");
    await page.getByRole("button", { name: /añadir hijo/i }).click();
    const child = page.getByRole("group", { name: "Hijo o descendiente 1" });
    await child.getByLabel("Edad a 31 de diciembre").fill("4");
    await expect(page).toHaveURL(/c=4-n-0-1/);
    await child.getByLabel(/en exclusiva/i).check();
    await expect(page).toHaveURL(/c=4-n-0-0/);
    await page.getByRole("button", { name: "Quitar hijo 1" }).click();
    await expect(child).toHaveCount(0);
  });

  test("marks foral regions as unavailable", async ({ page }) => {
    await page.goto("/sueldo-neto");
    const option = page
      .getByRole("combobox", { name: "Comunidad autónoma" })
      .locator('option[value="pais-vasco"]');
    await expect(option).toBeDisabled();
  });

  test("estimates the tax return with the regional scale", async ({ page }) => {
    await page.goto("/sueldo-neto");
    await page.getByLabel("Salario bruto anual").fill("30000");
    await page.getByRole("combobox", { name: "Comunidad autónoma" }).selectOption("cataluna");
    // Same withholding everywhere; Cataluña: 2.463 (state) + 2.495,75 (regional) - 4.926
    await expect(page.getByText("16,42 %").first()).toBeVisible();
    await expect(page.getByText("a pagar 32,75 €")).toBeVisible();
  });

  test("applies the 60 % reduction in Ceuta", async ({ page }) => {
    await page.goto("/sueldo-neto");
    await page.getByLabel("Salario bruto anual").fill("30000");
    await page.getByRole("combobox", { name: "Comunidad autónoma" }).selectOption("ceuta");
    await expect(page.getByLabel("Trabajo en Ceuta")).toBeChecked();
    // Withholding 4.926 × 0,40 -> 6,56 %; net = 30.000 - 1.950 - 1.968
    await expect(page.getByText("6,56 %").first()).toBeVisible();
    await expect(page.getByText(/26\.082,00\s€/).first()).toBeVisible();
    await page.getByLabel("Trabajo en Ceuta").uncheck();
    await expect(page).toHaveURL(/cm=0/);
    await expect(page.getByText("16,42 %").first()).toBeVisible();
  });

  test("applies the 60 % reduction in La Palma", async ({ page }) => {
    await page.goto("/sueldo-neto");
    await page.getByLabel("Salario bruto anual").fill("30000");
    await page.getByRole("combobox", { name: "Comunidad autónoma" }).selectOption("canarias");
    const laPalma = page.getByLabel("Vivo y trabajo en la isla de La Palma");
    await expect(laPalma).not.toBeChecked();
    await expect(page.getByText("16,42 %").first()).toBeVisible();
    await laPalma.check();
    await expect(page).toHaveURL(/lp=1/);
    await expect(page.getByText("6,56 %").first()).toBeVisible();
    await expect(page.getByText(/desde el 10 de septiembre de 2026/)).toBeVisible();
  });
});

test.describe("about", () => {
  test("explains why the site exists, linked from the footer", async ({ page }) => {
    await page.goto("/");
    await page
      .getByRole("contentinfo")
      .getByRole("link", { name: "Por qué existe esta web" })
      .click();
    await expect(page).toHaveURL(/\/por-que-existe-esta-web$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Por qué existe esta web");
    await expect(page.getByText(/totalmente gratuita/)).toBeVisible();
  });
});
