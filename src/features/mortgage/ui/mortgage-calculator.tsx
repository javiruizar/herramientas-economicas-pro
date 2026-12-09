"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { NumberField, RadioGroup, type Option } from "@/components/form/fields";
import { ShareButton } from "@/components/share-button";
import { Card, Notice, SectionTitle, Stat } from "@/components/ui";
import { formatEur, formatPercent } from "@/lib/format";
import { parseLocaleNumber, toInputString } from "@/lib/number-input";
import { readParams, useSyncQueryString, type RawValues } from "@/lib/url-state";
import { fieldErrors } from "@/lib/validation";
import { calculateMortgage, effortRatio, type RateType } from "../domain/mortgage";
import {
  describeTerm,
  MAX_TERM_MONTHS,
  MORTGAGE_DEFAULTS,
  mortgageFormSchema,
  termInMonths,
  toDomainInput,
  type TermUnit,
} from "../domain/schema";
import { MortgageChart } from "./mortgage-chart";

const DEFAULT_RAW: RawValues = Object.fromEntries(
  Object.entries(MORTGAGE_DEFAULTS).map(([k, v]) => [
    k,
    typeof v === "number" ? toInputString(v) : v,
  ]),
);

const RATE_OPTIONS: Option<RateType>[] = [
  { value: "fixed", label: "Fija" },
  { value: "variable", label: "Variable" },
  { value: "mixed", label: "Mixta" },
];

const TERM_UNIT_OPTIONS: Option<TermUnit>[] = [
  { value: "years", label: "Años" },
  { value: "months", label: "Meses" },
];

/** Reads the simulation from the URL; links created before the term unit existed used `years=`. */
export function readMortgageParams(params: URLSearchParams): RawValues {
  const values = readParams(params, DEFAULT_RAW);
  const legacyYears = params.get("years");
  if (legacyYears !== null && !params.has("term")) {
    return { ...values, term: legacyYears, termUnit: "years" };
  }
  return values;
}

/**
 * Converts the typed term when the unit changes so the loan stays the same: 30 años -> 360 meses.
 * From months to years it rounds to whole years (306 meses -> 26 años), shown in the field hint.
 */
export function convertTerm(raw: RawValues, unit: TermUnit): RawValues {
  if (raw.termUnit === unit) return raw;
  const value = parseLocaleNumber(raw.term ?? "");
  if (!Number.isInteger(value) || value <= 0) return { ...raw, termUnit: unit };
  const converted = unit === "months" ? value * 12 : Math.max(1, Math.round(value / 12));
  return { ...raw, termUnit: unit, term: String(converted) };
}

export function MortgageCalculatorFromUrl() {
  const params = useSearchParams();
  return (
    <MortgageCalculator initial={readMortgageParams(new URLSearchParams(params.toString()))} />
  );
}

export function MortgageCalculator({ initial = DEFAULT_RAW }: { readonly initial?: RawValues }) {
  const [raw, setRaw] = useState<RawValues>(initial);
  const set = (key: string) => (value: string) => setRaw((prev) => ({ ...prev, [key]: value }));

  const parsed = mortgageFormSchema.safeParse(raw);
  const errors = fieldErrors(parsed.error);
  const form = parsed.success ? parsed.data : null;
  const result = form ? calculateMortgage(toDomainInput(form)) : null;
  useSyncQueryString(parsed.success ? new URLSearchParams(raw).toString() : null);

  const rateType = (raw.rateType ?? "fixed") as RateType;
  const termUnit = (raw.termUnit ?? "years") as TermUnit;
  const months = form ? termInMonths(form) : null;
  const firstStage = result?.stages[0];
  const secondStage = result?.stages[1];
  const ltv = form && form.homePrice > 0 ? form.loanAmount / form.homePrice : null;
  const effort =
    form && firstStage
      ? effortRatio(
          Math.max(firstStage.monthlyPayment, secondStage?.monthlyPayment ?? 0),
          form.monthlyIncome,
        )
      : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <Card>
        <SectionTitle>Datos de la hipoteca</SectionTitle>
        <form className="flex flex-col gap-5" onSubmit={(e) => e.preventDefault()} noValidate>
          <NumberField
            label="Precio de la vivienda"
            suffix="€"
            value={raw.homePrice ?? ""}
            onChange={set("homePrice")}
            error={errors.homePrice}
            hint="Opcional: sirve para calcular el porcentaje financiado."
          />
          <NumberField
            label="Importe del préstamo"
            suffix="€"
            value={raw.loanAmount ?? ""}
            onChange={set("loanAmount")}
            error={errors.loanAmount}
          />
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
            <NumberField
              label="Plazo"
              suffix={termUnit === "years" ? "años" : "meses"}
              integer
              value={raw.term ?? ""}
              onChange={set("term")}
              error={errors.term}
              hint={
                months !== null
                  ? `${months} cuotas mensuales (${describeTerm(months)})`
                  : `Máximo ${MAX_TERM_MONTHS / 12} años o ${MAX_TERM_MONTHS} meses.`
              }
            />
            <RadioGroup
              legend="Unidad"
              value={termUnit}
              onChange={(unit) => setRaw((prev) => convertTerm(prev, unit))}
              options={TERM_UNIT_OPTIONS}
            />
          </div>
          <RadioGroup
            legend="Tipo de interés"
            value={rateType}
            onChange={set("rateType")}
            options={RATE_OPTIONS}
          />

          {rateType !== "variable" && (
            <NumberField
              label={rateType === "mixed" ? "Interés del tramo fijo (TIN)" : "Interés anual (TIN)"}
              suffix="%"
              value={raw.fixedRatePct ?? ""}
              onChange={set("fixedRatePct")}
              error={errors.fixedRatePct}
            />
          )}
          {rateType === "mixed" && (
            <NumberField
              label="Años a tipo fijo"
              suffix="años"
              integer
              value={raw.fixedYears ?? ""}
              onChange={set("fixedYears")}
              error={errors.fixedYears}
            />
          )}
          {rateType !== "fixed" && (
            <div className="grid grid-cols-2 gap-3">
              <NumberField
                label="Euríbor estimado"
                suffix="%"
                value={raw.euriborPct ?? ""}
                onChange={set("euriborPct")}
                error={errors.euriborPct}
              />
              <NumberField
                label="Diferencial"
                suffix="%"
                value={raw.spreadPct ?? ""}
                onChange={set("spreadPct")}
                error={errors.spreadPct}
              />
            </div>
          )}
          {rateType !== "fixed" && (
            <p className="-mt-2 text-xs text-slate-600">
              Se supone que el Euríbor se mantiene constante durante todo el tramo variable.
            </p>
          )}
          <NumberField
            label="Ingresos netos mensuales del hogar"
            suffix="€"
            value={raw.monthlyIncome ?? ""}
            onChange={set("monthlyIncome")}
            error={errors.monthlyIncome}
            hint="Opcional: para calcular qué parte de tus ingresos se va en la cuota."
          />
        </form>
      </Card>

      <section aria-labelledby="mortgage-results" className="flex min-w-0 flex-col gap-6">
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="mortgage-results" className="text-lg font-semibold text-slate-900">
              Resultado
            </h2>
            {result && <ShareButton />}
          </div>
          <div aria-live="polite">
            {result && form && firstStage ? (
              <div className="flex flex-col gap-4">
                <dl className="grid gap-3 sm:grid-cols-2">
                  <Stat
                    emphasis
                    label={
                      secondStage
                        ? `Cuota mensual (primeros ${form.fixedYears} años)`
                        : "Cuota mensual"
                    }
                    value={formatEur(firstStage.monthlyPayment)}
                    detail={`Al ${formatPercent(firstStage.annualRate)} TIN`}
                  />
                  {secondStage ? (
                    <Stat
                      label="Cuota mensual en el tramo variable"
                      value={formatEur(secondStage.monthlyPayment)}
                      detail={`Al ${formatPercent(secondStage.annualRate)} (Euríbor + diferencial)`}
                    />
                  ) : (
                    <Stat
                      label="Número de cuotas"
                      value={String(months)}
                      detail={describeTerm(months ?? 0)}
                    />
                  )}
                  <Stat label="Intereses totales" value={formatEur(result.totalInterest)} />
                  <Stat
                    label="Total a pagar"
                    value={formatEur(result.totalPaid)}
                    detail="Capital + intereses"
                  />
                  {ltv !== null && (
                    <Stat
                      label="Porcentaje financiado"
                      value={formatPercent(ltv)}
                      detail={`Necesitas aportar ${formatEur(Math.max(form.homePrice - form.loanAmount, 0))} de ahorro, más impuestos y gastos de compra`}
                    />
                  )}
                  {effort !== null && (
                    <Stat
                      label="Tasa de esfuerzo"
                      value={formatPercent(effort)}
                      detail="Cuota más alta ÷ ingresos netos mensuales"
                    />
                  )}
                </dl>
                {ltv !== null && ltv > 0.8 && (
                  <Notice tone="warning">
                    Financias más del 80 % del precio. Muchas entidades limitan la financiación al
                    80 % del valor de tasación en vivienda habitual, salvo programas o avales
                    específicos.
                  </Notice>
                )}
                {effort !== null && effort > 0.35 && (
                  <Notice tone="warning">
                    La cuota supera el 35 % de tus ingresos netos, un umbral que muchas entidades
                    usan como referencia de endeudamiento prudente.
                  </Notice>
                )}
              </div>
            ) : (
              <p className="text-slate-700">
                Revisa los datos marcados en el formulario para ver el resultado.
              </p>
            )}
          </div>
        </Card>

        {result && (
          <>
            <Card>
              <figure>
                <figcaption className="mb-4 text-lg font-semibold text-slate-900">
                  Qué pagas cada año
                </figcaption>
                <div
                  role="img"
                  aria-label={`Gráfico de capital e intereses pagados cada año. Intereses totales: ${formatEur(result.totalInterest)}. Los datos completos están en el cuadro de amortización.`}
                >
                  <MortgageChart rows={result.rows} />
                </div>
              </figure>
            </Card>
            <Card>
              <SectionTitle id="amortization-table">Cuadro de amortización anual</SectionTitle>
              <div
                className="max-h-[28rem] overflow-auto rounded-lg border border-slate-200"
                tabIndex={0}
                role="region"
                aria-labelledby="amortization-table"
              >
                <table className="w-full min-w-[32rem] text-right text-sm tabular-nums">
                  <thead className="sticky top-0 bg-slate-100 text-slate-700">
                    <tr>
                      <th scope="col" className="px-3 py-2 text-left font-semibold">
                        Año
                      </th>
                      <th scope="col" className="px-3 py-2 font-semibold">
                        Pagado
                      </th>
                      <th scope="col" className="px-3 py-2 font-semibold">
                        Intereses
                      </th>
                      <th scope="col" className="px-3 py-2 font-semibold">
                        Capital amortizado
                      </th>
                      <th scope="col" className="px-3 py-2 font-semibold">
                        Capital pendiente
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.map((row) => (
                      <tr
                        key={row.year}
                        className="border-t border-slate-100 odd:bg-white even:bg-slate-50"
                      >
                        <th scope="row" className="px-3 py-2 text-left font-medium">
                          {row.year}
                          {months !== null && row.year * 12 > months && (
                            <>
                              {" "}
                              <span className="font-normal text-slate-600">
                                ({months % 12} {months % 12 === 1 ? "mes" : "meses"})
                              </span>
                            </>
                          )}
                        </th>
                        <td className="px-3 py-2">{formatEur(row.paid)}</td>
                        <td className="px-3 py-2">{formatEur(row.interest)}</td>
                        <td className="px-3 py-2">{formatEur(row.principal)}</td>
                        <td className="px-3 py-2 font-semibold">{formatEur(row.remaining)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </section>
    </div>
  );
}
