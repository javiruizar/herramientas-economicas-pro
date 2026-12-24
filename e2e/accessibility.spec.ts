import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const PAGES = [
  "/",
  "/interes-compuesto",
  "/hipoteca",
  "/hipoteca?am=12-20000-t_60-10000-c",
  "/hipoteca?rateType=mixed&euriborReview=6&eb=127-3_133-3,5",
  "/sueldo-neto",
  "/sueldo-neto?grossAnnual=59500&payments=12&c=2-n-0-1&reg=1&old=58000&from=3&back=1",
  "/por-que-existe-esta-web",
  "/metodologia",
  "/aviso-legal",
  "/no-existe",
];

for (const path of PAGES) {
  test(`${path} has no detectable WCAG 2.2 AA violations`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`)).toEqual([]);
  });
}
