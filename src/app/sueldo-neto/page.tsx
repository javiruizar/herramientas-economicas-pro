import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader, Prose } from "@/components/ui";
import {
  NetSalaryCalculator,
  NetSalaryCalculatorFromUrl,
} from "@/features/net-salary/ui/net-salary-calculator";

export const metadata: Metadata = {
  title: "Calculadora de sueldo neto 2026",
  description:
    "Calcula tu sueldo neto mensual y anual en 2026: cotizaciones a la Seguridad Social, retención de IRPF según el algoritmo de la AEAT y estimación de la declaración de la renta.",
  alternates: { canonical: "/sueldo-neto" },
};

export default function NetSalaryPage() {
  return (
    <>
      <PageHeader title="Calculadora de sueldo neto 2026">
        <p>
          Pasa de salario bruto a neto con las cotizaciones a la Seguridad Social y la retención de
          IRPF de 2026 para España (territorio común), y estima si la declaración de la renta te
          saldrá a pagar o a devolver.
        </p>
      </PageHeader>

      <Suspense fallback={<NetSalaryCalculator />}>
        <NetSalaryCalculatorFromUrl />
      </Suspense>

      <section className="mt-12" aria-labelledby="retencion-vs-cuota">
        <Prose>
          <h2 id="retencion-vs-cuota">Retención en nómina frente a cuota de la declaración</h2>
          <p>
            Cada mes la empresa te <strong>retiene</strong> una parte del salario y la ingresa en
            Hacienda a cuenta del IRPF. El tipo de retención se calcula con un procedimiento oficial
            que publica la Agencia Tributaria: usa una escala propia (del 19 % al 47 %), los mínimos
            personales y familiares estatales y los datos que comunicas en el modelo 145. Es igual
            en toda España (salvo País Vasco y Navarra), vivas en la comunidad que vivas.
          </p>
          <p>
            La <strong>cuota</strong> es lo que realmente debes pagar por el año, y se calcula en la
            declaración de la renta: aplica la escala estatal y la de tu comunidad autónoma, los
            mínimos autonómicos, y las deducciones que te correspondan. La diferencia entre la cuota
            y lo que te han retenido es el resultado de la declaración: a devolver si te retuvieron
            de más, a pagar si te retuvieron de menos.
          </p>
          <p>
            Por eso esta calculadora muestra las dos cosas: el{" "}
            <strong>neto que cobrarás cada mes</strong> (con la retención) y una{" "}
            <strong>estimación de la declaración</strong> (con la cuota, para tu comunidad
            autónoma). Si vives y trabajas en Ceuta, Melilla o la isla de La Palma, la retención y
            la cuota se reducen un 60 %.
          </p>

          <h2>Qué se descuenta de tu nómina</h2>
          <ul>
            <li>
              <strong>Cotizaciones a la Seguridad Social</strong> (6,50 % con contrato indefinido):
              contingencias comunes 4,70 %, desempleo 1,55 % (1,60 % en contratos temporales),
              formación profesional 0,10 % y mecanismo de equidad intergeneracional 0,15 %. Se
              aplican sobre la base de cotización, con un máximo de 5.101,20 € al mes en 2026; por
              encima se paga la cotización adicional de solidaridad.
            </li>
            <li>
              <strong>Retención de IRPF</strong>: un porcentaje de cada paga, calculado con el
              algoritmo oficial de la AEAT para 2026.
            </li>
          </ul>
          <p>
            Consulta todas las fuentes oficiales y las simplificaciones en{" "}
            <Link href="/metodologia">metodología y fuentes</Link>. Para tu caso concreto, usa
            también el{" "}
            <a
              href="https://sede.agenciatributaria.gob.es/Sede/Retenciones.shtml"
              rel="noopener noreferrer"
              target="_blank"
            >
              servicio de cálculo de retenciones de la Agencia Tributaria
            </a>
            .
          </p>
        </Prose>
      </section>
    </>
  );
}
