import type { Metadata } from "next";
import { PageHeader, Prose } from "@/components/ui";
import {
  getRegionalParams,
  getYearParams,
  AVAILABLE_YEARS,
} from "@/features/net-salary/domain/params";
import type { Source } from "@/features/net-salary/domain/params/types";

export const metadata: Metadata = {
  title: "Metodología y fuentes",
  description:
    "Cómo calculamos cada herramienta, qué simplificaciones aplicamos y de qué fuentes oficiales salen los parámetros fiscales.",
  alternates: { canonical: "/metodologia" },
};

function SourceList({ sources }: { readonly sources: readonly Source[] }) {
  return (
    <ul>
      {sources.map((s) => (
        <li key={`${s.url}-${s.reference}`}>
          <a href={s.url} rel="noopener noreferrer" target="_blank">
            {s.title}
          </a>
          : {s.reference}.
        </li>
      ))}
    </ul>
  );
}

export default function MethodologyPage() {
  const year = AVAILABLE_YEARS[0] ?? 2026;
  const params = getYearParams(year);
  const madrid = getRegionalParams(year, "madrid");

  return (
    <>
      <PageHeader title="Metodología y fuentes">
        <p>Qué calcula cada herramienta, cómo lo hace y de dónde salen los datos.</p>
      </PageHeader>
      <Prose>
        <p>
          Todos los cálculos se hacen en tu navegador con funciones públicas y probadas; no se envía
          ni se guarda ningún dato. Los resultados son orientativos y no constituyen asesoramiento
          financiero ni fiscal.
        </p>

        <h2>Interés compuesto</h2>
        <ul>
          <li>
            El tipo de cada periodo de aportación es el equivalente al tipo nominal con la
            capitalización elegida: (1 + r/m)^(m/p) − 1.
          </li>
          <li>La comisión anual se aplica de forma proporcional en cada periodo sobre el saldo.</li>
          <li>El valor real descuenta la inflación: capital ÷ (1 + inflación)^años.</li>
          <li>
            No se tienen en cuenta impuestos sobre las ganancias ni variaciones de la rentabilidad.
          </li>
        </ul>

        <h2>Hipoteca</h2>
        <ul>
          <li>Sistema de amortización francés con cuotas mensuales.</li>
          <li>
            En hipotecas variables y mixtas el Euríbor se supone constante; la cuota se recalcula al
            cambiar de tramo.
          </li>
          <li>No se incluyen comisiones, seguros, impuestos ni gastos de compraventa.</li>
        </ul>

        <h2>Sueldo neto {year}</h2>
        <p>
          Aplica al Régimen General de la Seguridad Social y al IRPF de territorio común (todas las
          comunidades salvo País Vasco y Navarra, que tienen régimen foral propio).
        </p>
        <h3>Cotizaciones a la Seguridad Social</h3>
        <ul>
          <li>
            Base de cotización mensual = salario bruto anual / 12 (pagas extra prorrateadas), con el
            tope máximo de la Orden de cotización. No se aplica la base mínima del grupo de
            cotización.
          </li>
          <li>
            La cotización adicional de solidaridad se calcula sobre la parte de la retribución
            mensual (bruto / 12) que supera la base máxima.
          </li>
          <li>
            El coste para la empresa no incluye la cotización por accidentes de trabajo y
            enfermedades profesionales.
          </li>
        </ul>
        <h3>Retención de IRPF</h3>
        <p>
          Sigue el algoritmo oficial de la Agencia Tributaria para el ejercicio: gastos deducibles,
          reducción por rendimientos del trabajo, mínimo personal y familiar, límites excluyentes de
          retención, límite del 43 % y tipo mínimo del 2 % en contratos de menos de un año. No
          contempla regularizaciones a mitad de año, pensiones compensatorias ni anualidades por
          alimentos, préstamos de vivienda anteriores a 2013, movilidad geográfica ni las
          especialidades de Ceuta, Melilla y La Palma.
        </p>
        <h3>Estimación de la declaración</h3>
        <p>
          Declaración individual con el salario como única renta. Aplica la escala estatal y la
          autonómica con sus mínimos personales y familiares y la deducción por obtención de
          rendimientos del trabajo (D.A. 61ª de la Ley del IRPF). No incluye deducciones autonómicas
          ni otras deducciones estatales.
        </p>

        <h2>Fuentes oficiales ({year})</h2>
        {params && (
          <>
            <h3>Seguridad Social</h3>
            <SourceList sources={params.socialSecurity.sources} />
            <h3>IRPF estatal</h3>
            <SourceList sources={params.stateIncomeTax.sources} />
            <h3>Retenciones</h3>
            <SourceList sources={params.withholding.sources} />
          </>
        )}
        {madrid && (
          <>
            <h3>Comunidad de Madrid</h3>
            <SourceList sources={madrid.sources} />
          </>
        )}
      </Prose>
    </>
  );
}
