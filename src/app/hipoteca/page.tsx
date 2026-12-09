import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, Prose } from "@/components/ui";
import {
  MortgageCalculator,
  MortgageCalculatorFromUrl,
} from "@/features/mortgage/ui/mortgage-calculator";

export const metadata: Metadata = {
  title: "Calculadora de hipoteca",
  description:
    "Calcula la cuota mensual de tu hipoteca fija, variable o mixta, los intereses totales y el cuadro de amortización año a año.",
  alternates: { canonical: "/hipoteca" },
};

export default function MortgagePage() {
  return (
    <>
      <PageHeader title="Calculadora de hipoteca">
        <p>
          Calcula la cuota mensual, cuánto pagarás en intereses y cómo se reduce la deuda año a año.
          Compara hipotecas a tipo fijo, variable o mixto.
        </p>
      </PageHeader>

      <Suspense fallback={<MortgageCalculator />}>
        <MortgageCalculatorFromUrl />
      </Suspense>

      <section className="mt-12" aria-labelledby="como-funciona">
        <Prose>
          <h2 id="como-funciona">Cómo se calcula</h2>
          <p>
            Se usa el <strong>sistema de amortización francés</strong>, el habitual en España: pagas
            una cuota constante mientras no cambia el tipo de interés. Al principio la mayor parte
            de la cuota son intereses y, con el tiempo, aumenta la parte que amortiza capital. La
            cuota es <strong>P × i / (1 − (1 + i)^−n)</strong>, donde <em>P</em> es el capital
            pendiente, <em>i</em> el tipo de interés mensual (TIN / 12) y <em>n</em> el número de
            cuotas que quedan.
          </p>
          <ul>
            <li>
              <strong>Fija:</strong> el mismo tipo de interés durante toda la vida del préstamo.
            </li>
            <li>
              <strong>Variable:</strong> el tipo es Euríbor + diferencial. Como nadie sabe cómo
              evolucionará el Euríbor, la calculadora supone que se mantiene constante en el valor
              que indiques.
            </li>
            <li>
              <strong>Mixta:</strong> tipo fijo durante los primeros años y variable después. Al
              cambiar de tramo, la cuota se recalcula sobre el capital pendiente y el plazo
              restante.
            </li>
          </ul>
          <p>
            El cálculo usa el TIN y no incluye comisiones, seguros vinculados, impuestos ni gastos
            de compraventa (por ejemplo, ITP o IVA, notaría, registro o tasación), que pueden
            suponer un importe considerable adicional.
          </p>
        </Prose>
      </section>
    </>
  );
}
