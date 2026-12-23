import Link from "next/link";
import { TOOLS } from "@/lib/site";

const ICONS: Record<string, string> = {
  "/interes-compuesto": "📈",
  "/hipoteca": "🏠",
  "/sueldo-neto": "💶",
};

export default function HomePage() {
  return (
    <>
      <section className="mb-12 max-w-3xl">
        <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          Calculadoras financieras claras y sin letra pequeña
        </h1>
        <p className="mt-4 text-lg text-slate-600">
          Planifica tu ahorro, compara hipotecas y entiende tu nómina. Gratis, sin registro y con
          los cálculos explicados. Todo se calcula en tu navegador: no guardamos ningún dato.
        </p>
      </section>

      <section aria-labelledby="herramientas">
        <h2 id="herramientas" className="sr-only">
          Herramientas
        </h2>
        <ul className="grid gap-5 md:grid-cols-3">
          {TOOLS.map((tool) => (
            <li key={tool.href}>
              <Link
                href={tool.href}
                className="group hover:border-brand-700 flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <span aria-hidden="true" className="mb-4 text-3xl">
                  {ICONS[tool.href]}
                </span>
                <span className="group-hover:text-brand-800 text-lg font-semibold text-slate-900">
                  {tool.title}
                </span>
                <span className="mt-2 flex-1 text-slate-600">{tool.description}</span>
                <span className="text-brand-700 mt-4 text-sm font-semibold">
                  Abrir calculadora <span aria-hidden="true">→</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
        <p>
          Los resultados son <strong>orientativos</strong> y no constituyen asesoramiento financiero
          ni fiscal. Los parámetros fiscales proceden de fuentes oficiales (BOE, Agencia Tributaria,
          Seguridad Social) y se citan en{" "}
          <Link
            href="/metodologia"
            className="text-brand-800 font-medium underline underline-offset-2"
          >
            metodología y fuentes
          </Link>
          .
        </p>
        <p className="mt-2">
          ¿Por qué hice estas calculadoras?{" "}
          <Link
            href="/por-que-existe-esta-web"
            className="text-brand-800 font-medium underline underline-offset-2"
          >
            Te lo cuento aquí
          </Link>
          .
        </p>
      </section>
    </>
  );
}
