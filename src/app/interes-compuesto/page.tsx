import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader, Prose } from "@/components/ui";
import {
  CompoundInterestCalculator,
  CompoundInterestCalculatorFromUrl,
} from "@/features/compound-interest/ui/compound-interest-calculator";

export const metadata: Metadata = {
  title: "Calculadora de interés compuesto",
  description:
    "Calcula cuánto crece tu ahorro con interés compuesto: aportaciones mensuales o anuales, frecuencia de capitalización, comisiones e inflación. Tabla y gráfico año a año.",
  alternates: { canonical: "/interes-compuesto" },
};

export default function CompoundInterestPage() {
  return (
    <>
      <PageHeader title="Calculadora de interés compuesto">
        <p>
          Simula cómo crece un capital cuando los intereses generan, a su vez, más intereses. Ajusta
          las aportaciones, la rentabilidad, las comisiones y la inflación, y comparte la simulación
          con un enlace.
        </p>
      </PageHeader>

      <Suspense fallback={<CompoundInterestCalculator />}>
        <CompoundInterestCalculatorFromUrl />
      </Suspense>

      <section className="mt-12" aria-labelledby="como-funciona">
        <Prose>
          <h2 id="como-funciona">Cómo se calcula</h2>
          <p>
            Con interés compuesto, los intereses de cada periodo se suman al capital y pasan a
            generar intereses en los periodos siguientes. Sin aportaciones, el capital final es{" "}
            <strong>C × (1 + r/m)^(m × n)</strong>, donde <em>C</em> es el capital inicial,{" "}
            <em>r</em> la rentabilidad nominal anual, <em>m</em> el número de capitalizaciones al
            año y <em>n</em> el número de años.
          </p>
          <ul>
            <li>
              <strong>Aportaciones:</strong> se suman cada mes o cada año, al inicio del periodo
              (empiezan a rentar ese mismo periodo) o al final.
            </li>
            <li>
              <strong>Capitalización:</strong> cuanto más frecuente, mayor es la rentabilidad
              efectiva (TAE). Si aportas más a menudo de lo que se capitaliza, se usa el tipo
              equivalente del periodo de aportación.
            </li>
            <li>
              <strong>Comisiones:</strong> se descuentan cada periodo como un porcentaje anual sobre
              el saldo, igual que las comisiones de gestión de un fondo.
            </li>
            <li>
              <strong>Inflación:</strong> el «capital en euros de hoy» divide el capital de cada año
              entre (1 + inflación)^año para mostrar su poder adquisitivo actual.
            </li>
          </ul>
          <p>
            La simulación supone una rentabilidad constante y no tiene en cuenta impuestos sobre las
            ganancias. Las inversiones reales fluctúan: rentabilidades pasadas no garantizan
            rentabilidades futuras.
          </p>
        </Prose>
      </section>
    </>
  );
}
