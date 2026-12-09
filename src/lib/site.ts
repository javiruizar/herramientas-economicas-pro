export const SITE_NAME = "Herramientas económicas";

export const SITE_DESCRIPTION =
  "Calculadoras financieras gratuitas: interés compuesto, hipoteca y sueldo neto en España. Sin registro y con los cálculos explicados.";

/** Public URL of the site. Set NEXT_PUBLIC_SITE_URL in production (e.g. https://example.com). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);

export interface Tool {
  readonly href: string;
  readonly title: string;
  readonly shortTitle: string;
  readonly description: string;
}

export const TOOLS: readonly Tool[] = [
  {
    href: "/interes-compuesto",
    title: "Calculadora de interés compuesto",
    shortTitle: "Interés compuesto",
    description:
      "Cuánto puede crecer tu ahorro con aportaciones periódicas, comisiones e inflación, año a año.",
  },
  {
    href: "/hipoteca",
    title: "Calculadora de hipoteca",
    shortTitle: "Hipoteca",
    description:
      "Cuota mensual, intereses totales y cuadro de amortización para hipotecas fijas, variables o mixtas.",
  },
  {
    href: "/sueldo-neto",
    title: "Calculadora de sueldo neto 2026",
    shortTitle: "Sueldo neto",
    description:
      "Del bruto al neto: cotizaciones a la Seguridad Social, retención de IRPF y estimación de la renta.",
  },
];
