import type { ReactNode } from "react";
import { Card, Notice, SectionTitle, Stat } from "@/components/ui";
import type { ScaleBreakdown } from "@/lib/money";
import { formatEur, formatPercent, formatRate } from "@/lib/format";
import type { NetSalaryResult } from "../domain/net-salary";
import type { PersonalFamilyMinimumBreakdown } from "../domain/personal-family-minimum";
import type { NetSalaryForm } from "../domain/schema";

function Row({
  label,
  value,
  sign,
  strong,
  sub,
}: {
  readonly label: ReactNode;
  readonly value: number;
  readonly sign?: "−" | "+" | "=";
  readonly strong?: boolean;
  readonly sub?: boolean;
}) {
  return (
    <tr
      className={`border-t border-slate-100 ${strong ? "bg-slate-50 font-semibold text-slate-900" : ""}`}
    >
      <th
        scope="row"
        className={`py-2 pr-3 text-left font-normal ${sub ? "pl-6 text-slate-600" : ""} ${strong ? "font-semibold" : ""}`}
      >
        {sign && (
          <span aria-hidden="true" className="mr-1 inline-block w-3 text-slate-500">
            {sign}
          </span>
        )}
        {label}
      </th>
      <td className="py-2 pl-3 text-right tabular-nums">{formatEur(value)}</td>
    </tr>
  );
}

function BreakdownTable({
  caption,
  children,
}: {
  readonly caption: string;
  readonly children: ReactNode;
}) {
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">{caption}</caption>
      <tbody>{children}</tbody>
    </table>
  );
}

function MinimumRows({ m }: { readonly m: PersonalFamilyMinimumBreakdown }) {
  return (
    <>
      <Row sub label="Del contribuyente" value={m.taxpayer} />
      {m.descendants > 0 && <Row sub label="Por descendientes" value={m.descendants} />}
      {m.ascendants > 0 && <Row sub label="Por ascendientes" value={m.ascendants} />}
      {m.disability > 0 && <Row sub label="Por discapacidad" value={m.disability} />}
    </>
  );
}

function bracketLabel(from: number, to: number | null): string {
  if (from === 0 && to !== null) return `Hasta ${formatEur(to)}`;
  if (to === null) return `Más de ${formatEur(from)}`;
  return `De ${formatEur(from)} a ${formatEur(to)}`;
}

/** Shows which part of an amount falls in each bracket of the scale, its rate and its tax. */
function ScaleTable({
  id,
  title,
  breakdown,
}: {
  readonly id: string;
  readonly title: string;
  readonly breakdown: ScaleBreakdown;
}) {
  return (
    <div className="overflow-x-auto" role="region" aria-labelledby={id} tabIndex={0}>
      <table className="w-full min-w-[30rem] text-sm tabular-nums">
        <caption id={id} className="mb-2 text-left font-semibold text-slate-900">
          {title}
        </caption>
        <thead className="bg-slate-100 text-slate-700">
          <tr>
            <th scope="col" className="px-2 py-1.5 text-left font-semibold">
              Tramo
            </th>
            <th scope="col" className="px-2 py-1.5 text-right font-semibold">
              Base en el tramo
            </th>
            <th scope="col" className="px-2 py-1.5 text-right font-semibold">
              Tipo
            </th>
            <th scope="col" className="px-2 py-1.5 text-right font-semibold">
              Cuota
            </th>
          </tr>
        </thead>
        <tbody>
          {breakdown.brackets.map((b) => (
            <tr key={b.from} className="border-t border-slate-100">
              <th scope="row" className="px-2 py-1.5 text-left font-normal text-slate-700">
                {bracketLabel(b.from, b.to)}
              </th>
              <td className="px-2 py-1.5 text-right">{formatEur(b.amount)}</td>
              <td className="px-2 py-1.5 text-right">{formatRate(b.rate)}</td>
              <td className="px-2 py-1.5 text-right">{formatEur(b.tax)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-slate-300 bg-slate-50 font-semibold text-slate-900">
            <th scope="row" className="px-2 py-1.5 text-left">
              Total
            </th>
            <td className="px-2 py-1.5 text-right">{formatEur(breakdown.base)}</td>
            <td />
            <td className="px-2 py-1.5 text-right">{formatEur(breakdown.total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/** Horizontal bar showing where each euro of the gross salary goes. */
function SplitBar({
  gross,
  net,
  ss,
  irpf,
}: {
  readonly gross: number;
  readonly net: number;
  readonly ss: number;
  readonly irpf: number;
}) {
  const parts = [
    { label: "Neto", value: net, color: "bg-brand-700" },
    { label: "Seguridad Social", value: ss, color: "bg-sky-600" },
    { label: "Retención IRPF", value: irpf, color: "bg-amber-500" },
  ];
  return (
    <figure className="mt-5">
      <figcaption className="sr-only">Reparto del salario bruto</figcaption>
      <div className="flex h-4 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
        {parts.map((p) => (
          <div key={p.label} className={p.color} style={{ width: `${(p.value / gross) * 100}%` }} />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-700">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span aria-hidden="true" className={`inline-block size-3 rounded-sm ${p.color}`} />
            {p.label}: <strong className="tabular-nums">{formatPercent(p.value / gross)}</strong>
          </li>
        ))}
      </ul>
    </figure>
  );
}

export function NetSalaryResults({
  form,
  result,
}: {
  readonly form: NetSalaryForm;
  readonly result: NetSalaryResult;
}) {
  const { socialSecurity: ss, withholding: wh } = result;
  const gross = form.grossAnnual;

  return (
    <>
      <dl className="grid gap-3 sm:grid-cols-2">
        <Stat
          emphasis
          label={
            form.payments === 14 ? "Neto por paga ordinaria (12 al año)" : "Neto mensual (12 pagas)"
          }
          value={formatEur(result.netOrdinaryPayment)}
          detail={
            result.netExtraPayment !== null
              ? `Pagas extra (2): ${formatEur(result.netExtraPayment)} cada una`
              : undefined
          }
        />
        <Stat
          label="Neto anual"
          value={formatEur(result.netAnnual)}
          detail={`De ${formatEur(gross)} brutos`}
        />
        <Stat
          label="Tipo de retención de IRPF"
          value={formatPercent(wh.rate)}
          detail={wh.exempt ? "Exento de retención por cuantía" : `${formatEur(wh.amount)} al año`}
        />
        <Stat
          label="Cotizaciones a la Seguridad Social"
          value={formatEur(ss.total)}
          detail={`${formatEur(ss.total / 12)} al mes`}
        />
      </dl>
      <SplitBar gross={gross} net={result.netAnnual} ss={ss.total} irpf={wh.amount} />
    </>
  );
}

export function NetSalaryDetails({
  form,
  result,
  regionName,
}: {
  readonly form: NetSalaryForm;
  readonly result: NetSalaryResult;
  readonly regionName: string;
}) {
  const { socialSecurity: ss, withholding: wh, annualTax: tax } = result;
  const unemploymentRate = form.contractType === "indefinite" ? "1,55 %" : "1,60 %";

  return (
    <>
      <Card>
        <SectionTitle>De bruto a neto</SectionTitle>
        <BreakdownTable caption="Desglose de bruto a neto anual">
          <Row strong label="Salario bruto anual" value={form.grossAnnual} />
          <Row sign="−" sub label="Contingencias comunes (4,70 %)" value={ss.commonContingencies} />
          <Row sign="−" sub label={`Desempleo (${unemploymentRate})`} value={ss.unemployment} />
          <Row sign="−" sub label="Formación profesional (0,10 %)" value={ss.vocationalTraining} />
          <Row
            sign="−"
            sub
            label="Mecanismo de equidad intergeneracional (0,15 %)"
            value={ss.intergenerationalEquity}
          />
          {ss.solidarity > 0 && (
            <Row sign="−" sub label="Cotización adicional de solidaridad" value={ss.solidarity} />
          )}
          <Row sign="−" label="Total cotizaciones a la Seguridad Social" value={ss.total} />
          <Row sign="−" label={`Retención de IRPF (${formatPercent(wh.rate)})`} value={wh.amount} />
          <Row sign="=" strong label="Salario neto anual" value={result.netAnnual} />
        </BreakdownTable>
        <p className="mt-3 text-xs text-slate-600">
          Base de cotización mensual: {formatEur(ss.monthlyBase)}
          {ss.monthlyBase < form.grossAnnual / 12
            ? " (limitada a la base máxima de 2026)"
            : " (salario anual / 12, pagas extra prorrateadas)"}
          . Coste aproximado para la empresa: {formatEur(result.employerCost)} al año (sin la
          cotización por accidentes de trabajo, que depende de la actividad).
        </p>
      </Card>

      <Card>
        <SectionTitle>Cómo se calcula la retención de IRPF</SectionTitle>
        <BreakdownTable caption="Cálculo del tipo de retención">
          <Row label="Rendimiento neto (bruto − cotizaciones)" value={wh.earned.netIncome} />
          <Row sign="−" sub label="Otros gastos deducibles" value={wh.earned.otherExpenses} />
          <Row
            sign="−"
            sub
            label="Reducción por rendimientos del trabajo"
            value={wh.earned.reduction}
          />
          {wh.otherReductions > 0 && (
            <Row
              sign="−"
              sub
              label="Reducción por más de dos descendientes"
              value={wh.otherReductions}
            />
          )}
          <Row sign="=" strong label="Base para calcular el tipo de retención" value={wh.base} />
          <Row label="Mínimo personal y familiar" value={wh.minimum.total} />
          <MinimumRows m={wh.minimum} />
          <Row strong label="Cuota de retención anual" value={wh.quota} />
        </BreakdownTable>

        {wh.quotaOnBase && wh.quotaOnMinimum && (
          <section aria-labelledby="ns-quota-breakdown" className="mt-6 flex flex-col gap-5">
            <div>
              <h3 id="ns-quota-breakdown" className="font-semibold text-slate-900">
                Desglose de la cuota de retención anual
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                La escala de retención se aplica a la base y, por separado, al mínimo personal y
                familiar. La cuota es la diferencia: así el mínimo queda libre de impuesto al tipo
                del primer tramo.
              </p>
            </div>
            <ScaleTable
              id="ns-scale-base"
              title="1. Escala aplicada a la base para calcular el tipo de retención"
              breakdown={wh.quotaOnBase}
            />
            <ScaleTable
              id="ns-scale-minimum"
              title="2. Escala aplicada al mínimo personal y familiar"
              breakdown={wh.quotaOnMinimum}
            />
            <BreakdownTable caption="Cálculo de la cuota de retención anual">
              <Row label="Cuota sobre la base (1)" value={wh.quotaOnBase.total} />
              <Row sign="−" label="Cuota sobre el mínimo (2)" value={wh.quotaOnMinimum.total} />
              {wh.limitApplied && (
                <>
                  <Row sign="=" label="Cuota antes del límite" value={wh.quotaBeforeLimit} />
                  <Row
                    label="Límite: 43 % de lo que el salario supera el límite excluyente de retención"
                    value={wh.quota}
                  />
                </>
              )}
              <Row sign="=" strong label="Cuota de retención anual" value={wh.quota} />
            </BreakdownTable>
            {wh.limitApplied && (
              <p className="text-sm text-slate-700">
                Como tu salario no supera 35.200 €, la cuota no puede pasar del 43 % de la parte del
                salario que excede el límite a partir del cual hay obligación de retener (art. 85.3
                del Reglamento del IRPF). Por eso se reduce.
              </p>
            )}
          </section>
        )}
        <p className="mt-3 text-sm text-slate-700">
          {wh.exempt
            ? "Tu salario no supera el límite a partir del cual hay obligación de retener (art. 81 del Reglamento del IRPF), así que la retención es 0."
            : `Tipo de retención = cuota ÷ salario bruto, truncado a dos decimales: ${formatPercent(wh.rate)}.`}
          {form.contractType === "shortTemporary" &&
            " En contratos de duración inferior al año el tipo mínimo es del 2 %."}
        </p>
      </Card>

      <Card>
        <SectionTitle>Estimación de la declaración de la renta</SectionTitle>
        {tax ? (
          <>
            <BreakdownTable caption="Estimación de la cuota anual del IRPF">
              <Row strong label="Base liquidable general" value={tax.taxableBase} />
              <Row label="Cuota íntegra estatal" value={tax.stateQuota} />
              <Row label={`Cuota íntegra autonómica (${regionName})`} value={tax.regionalQuota} />
              {tax.lowIncomeDeduction > 0 && (
                <Row
                  sign="−"
                  label="Deducción por obtención de rendimientos del trabajo"
                  value={tax.lowIncomeDeduction}
                />
              )}
              <Row sign="=" strong label="Cuota líquida estimada" value={tax.total} />
              <Row sign="−" label="Retenciones practicadas en nómina" value={wh.amount} />
            </BreakdownTable>
            <p
              className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-800"
              aria-live="polite"
            >
              {result.taxReturnBalance !== null && Math.abs(result.taxReturnBalance) < 1 ? (
                <>La retención se ajusta prácticamente a lo que pagarás en la declaración.</>
              ) : result.taxReturnBalance !== null && result.taxReturnBalance < 0 ? (
                <>
                  Resultado estimado de la declaración:{" "}
                  <strong>a devolver {formatEur(-result.taxReturnBalance)}</strong>.
                </>
              ) : (
                <>
                  Resultado estimado de la declaración:{" "}
                  <strong>a pagar {formatEur(result.taxReturnBalance ?? 0)}</strong>.
                </>
              )}
            </p>
            <p className="mt-3 text-xs text-slate-600">
              Declaración individual, con este salario como única renta durante todo el año. No
              incluye deducciones autonómicas, la deducción por maternidad, las aportaciones a
              planes de pensiones ni la tributación conjunta.
            </p>
          </>
        ) : (
          <Notice title={`Todavía no tenemos los datos de ${regionName}`}>
            <p>
              La retención en nómina es igual en todo el territorio común, así que el neto mensual
              es correcto. La estimación de la declaración depende de la escala autonómica y de
              momento solo está disponible para la Comunidad de Madrid.
            </p>
          </Notice>
        )}
      </Card>
    </>
  );
}
