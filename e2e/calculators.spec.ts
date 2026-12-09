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
    await expect(page.getByText("Mínimo 1 año")).toBeVisible();
    await expect(years).toHaveAttribute("aria-invalid", "true");
  });
});

test.describe("mortgage", () => {
  test("computes the monthly payment (also from links using the old `years` parameter)", async ({
    page,
  }) => {
    await page.goto(
      "/hipoteca?loanAmount=200000&years=30&rateType=fixed&fixedRatePct=3&homePrice=0&monthlyIncome=0",
    );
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

  test("adds and removes children", async ({ page }) => {
    await page.goto("/sueldo-neto");
    await page.getByRole("button", { name: /añadir hijo/i }).click();
    const child = page.getByRole("group", { name: "Hijo o descendiente 1" });
    await child.getByLabel("Edad a 31 de diciembre").fill("4");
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

  test("regions without data only compute the withholding", async ({ page }) => {
    await page.goto("/sueldo-neto");
    await page.getByRole("combobox", { name: "Comunidad autónoma" }).selectOption("galicia");
    await expect(page.getByText(/todavía no tenemos los datos de galicia/i)).toBeVisible();
  });
});
