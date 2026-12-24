"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { NumberField, RadioGroup, type Option } from "@/components/form/fields";
import { ShareButton } from "@/components/share-button";
import { Card, SectionTitle, Stat } from "@/components/ui";
import { formatEur, formatPercent } from "@/lib/format";
import { toInputString } from "@/lib/number-input";
import { convertTerm, describeTerm, termInMonths, type TermUnit } from "@/lib/term";
import { readParams, useSyncQueryString, type RawValues } from "@/lib/url-state";
import { fieldErrors } from "@/lib/validation";
import { calculateMortgage, type EuriborReview, type RateType } from "../domain/mortgage";
import {
  MAX_TERM_MONTHS,
  MORTGAGE_DEFAULTS,
  mortgageFormSchema,
  toDomainInput,
} from "../domain/schema";
import { AmortizationTable } from "./amortization-table";
import {
  decodeEuriborEstimates,
  encodeEuriborEstimates,
  EuriborEstimates,
  rawRevisionMonths,
  type RawEuriborEstimates,
} from "./euribor-estimates";
import { MortgageChart } from "./mortgage-chart";
import {
  decodePrepayments,
  encodePrepayments,
  PrepaymentsList,
  type RawPrepayment,
} from "./prepayments";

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

const REVIEW_OPTIONS: Option<EuriborReview>[] = [
  { value: "constant", label: "Constante" },
  { value: "6", label: "Cada 6 meses" },
  { value: "12", label: "Cada 12 meses" },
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

export function MortgageCalculatorFromUrl() {
  const params = new URLSearchParams(useSearchParams().toString());
  return (
    <MortgageCalculator
      initial={readMortgageParams(params)}
      initialPrepayments={decodePrepayments(params.get("am"))}
      initialEuriborEstimates={decodeEuriborEstimates(params.get("eb"))}
    />
  );
}

function queryString(
  raw: RawValues,
  prepayments: readonly RawPrepayment[],
  estimates: RawEuriborEstimates,
): string {
  const params = new URLSearchParams(raw);
  if (prepayments.length > 0) params.set("am", encodePrepayments(prepayments));
  const eb = encodeEuriborEstimates(estimates);
  if (eb && raw.rateType !== "fixed" && raw.euriborReview !== "constant") params.set("eb", eb);
  return params.toString();
}

export function MortgageCalculator({
  initial = DEFAULT_RAW,
  initialPrepayments = [],
  initialEuriborEstimates = {},
}: {
  readonly initial?: RawValues;
  readonly initialPrepayments?: readonly RawPrepayment[];
  readonly initialEuriborEstimates?: RawEuriborEstimates;
}) {
  const [raw, setRaw] = useState<RawValues>(initial);
  const [prepayments, setPrepayments] = useState<readonly RawPrepayment[]>(initialPrepayments);
  const [estimates, setEstimates] = useState<RawEuriborEstimates>(initialEuriborEstimates);
  const set = (key: string) => (value: string) => setRaw((prev) => ({ ...prev, [key]: value }));

  // Only the revisions of the current loan with a typed value are estimates.
  const revisions = rawRevisionMonths(raw);
  const typedEstimates = revisions
    .filter((month) => (estimates[month] ?? "").trim() !== "")
    .map((month) => ({ month, euriborPct: estimates[month] ?? "" }));

  const parsed = mortgageFormSchema.safeParse({
    ...raw,
    prepayments,
    euriborEstimates: typedEstimates,
  });
  const errors = fieldErrors(parsed.error);
  const estimateErrors: Record<number, string> = {};
  typedEstimates.forEach((e, i) => {
    const error = errors[`euriborEstimates.${i}.euriborPct`];
    if (error) estimateErrors[e.month] = error;
  });
  const form = parsed.success ? parsed.data : null;
  const result = form ? calculateMortgage(toDomainInput(form)) : null;
  useSyncQueryString(parsed.success ? queryString(raw, prepayments, estimates) : null);

  const rateType = (raw.rateType ?? "fixed") as RateType;
  const termUnit = (raw.termUnit ?? "years") as TermUnit;
  const months = form ? termInMonths(form) : null;
  const review = (raw.euriborReview ?? "constant") as EuriborReview;
  const revised = rateType !== "fixed" && review !== "constant";
  const firstStage = result?.stages[0];
  // Mixed loans: the first stage is the fixed one, the next the start of the variable stage.
  const variableStage = rateType === "mixed" ? result?.stages[1] : undefined;
  const variableStages =
    result?.stages.filter((s, i) => rateType === "variable" || (rateType === "mixed" && i > 0)) ??
    [];
  const variablePayments = variableStages.map((s) => s.monthlyPayment);
  const minPayment = Math.min(...variablePayments);
  const maxPayment = Math.max(...variablePayments);
  // Rows of the rate evolution: the start of each stage whose rate changes.
  const rateChanges =
    result?.stages.filter((s, i, all) => i === 0 || s.annualRate !== all[i - 1]?.annualRate) ?? [];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <Card>
        <SectionTitle>Datos de la hipoteca</SectionTitle>
        <form className="flex flex-col gap-5" onSubmit={(e) => e.preventDefault()} noValidate>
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
                label={revised ? "Euríbor inicial" : "Euríbor estimado"}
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
            <RadioGroup
              legend="Revisión del Euríbor"
              value={review}
              onChange={set("euriborReview")}
              options={REVIEW_OPTIONS}
              hint={
                revised
                  ? `El tipo se revisa cada ${review} meses con el Euríbor que estimes para cada revisión, y la cuota se recalcula con el capital pendiente y el plazo restante.`
                  : "Se supone que el Euríbor se mantiene constante durante todo el tramo variable."
              }
            />
          )}
          {revised && (
            <EuriborEstimates
              months={revisions}
              initial={raw.euriborPct ?? ""}
              values={estimates}
              onChange={setEstimates}
              errors={estimateErrors}
            />
          )}
          <PrepaymentsList items={prepayments} onChange={setPrepayments} errors={errors} />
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
                      variableStage
                        ? `Cuota mensual (primeros ${form.fixedYears} años)`
                        : revised
                          ? "Cuota inicial"
                          : "Cuota mensual"
                    }
                    value={formatEur(firstStage.monthlyPayment)}
                    detail={`Al ${formatPercent(firstStage.annualRate)} TIN`}
                  />
                  {variableStage && (
                    <Stat
                      label={
                        revised
                          ? "Cuota al empezar el tramo variable"
                          : "Cuota mensual en el tramo variable"
                      }
                      value={formatEur(variableStage.monthlyPayment)}
                      detail={`Al ${formatPercent(variableStage.annualRate)} (Euríbor + diferencial)`}
                    />
                  )}
                  {revised && variablePayments.length > 1 && (
                    <Stat
                      label="Cuota en las revisiones"
                      value={
                        maxPayment - minPayment < 0.005
                          ? formatEur(minPayment)
                          : `${formatEur(minPayment)} – ${formatEur(maxPayment)}`
                      }
                      detail={`Mínima y máxima con los Euríbor estimados (revisión cada ${review} meses)`}
                    />
                  )}
                  {!variableStage && !revised && (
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
                    detail={
                      result.totalPrepaid > 0
                        ? `Capital + intereses, con ${formatEur(result.totalPrepaid)} de amortizaciones anticipadas`
                        : "Capital + intereses"
                    }
                  />
                  {result.withoutPrepayments && (
                    <>
                      <Stat
                        label="Intereses que te ahorras"
                        value={formatEur(
                          result.withoutPrepayments.totalInterest - result.totalInterest,
                        )}
                        detail={`Sin amortizar pagarías ${formatEur(result.withoutPrepayments.totalInterest)} de intereses`}
                      />
                      <Stat
                        label="Cuota tras las amortizaciones"
                        value={formatEur(result.finalPayment)}
                        detail={
                          result.monthsPaid < result.withoutPrepayments.monthsPaid
                            ? `Terminas de pagar en ${describeTerm(result.monthsPaid)} (${result.monthsPaid} cuotas): ${describeTerm(result.withoutPrepayments.monthsPaid - result.monthsPaid)} antes`
                            : `Mismo plazo: ${result.monthsPaid} cuotas`
                        }
                      />
                    </>
                  )}
                </dl>
              </div>
            ) : (
              <p className="text-slate-700">
                Revisa los datos marcados en el formulario para ver el resultado.
              </p>
            )}
          </div>
        </Card>

        {result && revised && form && (
          <Card>
            <SectionTitle id="rate-evolution">Evolución del tipo y de la cuota</SectionTitle>
            <p className="-mt-2 mb-3 text-sm text-slate-700">
              Cada vez que cambia el tipo, la cuota se recalcula con el capital pendiente y el plazo
              que queda.
            </p>
            <div
              className="max-h-80 overflow-auto rounded-lg border border-slate-200"
              tabIndex={0}
              role="region"
              aria-labelledby="rate-evolution"
            >
              <table className="w-full min-w-md text-right text-sm tabular-nums">
                <thead className="sticky top-0 bg-slate-100 text-slate-700">
                  <tr>
                    <th scope="col" className="px-3 py-2 text-left font-semibold">
                      Desde la cuota
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Euríbor
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Tipo (TIN)
                    </th>
                    <th scope="col" className="px-3 py-2 font-semibold">
                      Cuota
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rateChanges.map((stage, index) => {
                    const fixedStage = rateType === "mixed" && index === 0;
                    return (
                      <tr key={stage.fromMonth} className="border-t border-slate-100">
                        <th scope="row" className="px-3 py-2 text-left font-normal">
                          {stage.fromMonth}{" "}
                          <span className="text-xs text-slate-600">
                            (año {Math.ceil(stage.fromMonth / 12)})
                          </span>
                        </th>
                        <td className="px-3 py-2">
                          {fixedStage
                            ? "—"
                            : formatPercent(stage.annualRate - form.spreadPct / 100)}
                        </td>
                        <td className="px-3 py-2">
                          {formatPercent(stage.annualRate)}
                          {fixedStage && " (fijo)"}
                        </td>
                        <td className="px-3 py-2 font-semibold">
                          {formatEur(stage.monthlyPayment)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}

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
              <SectionTitle id="amortization-table">Cuadro de amortización</SectionTitle>
              <p className="-mt-2 mb-3 text-sm text-slate-700">
                Pulsa en un año para ver la cuota de cada mes.
              </p>
              <AmortizationTable rows={result.rows} labelledBy="amortization-table" />
            </Card>
          </>
        )}
      </section>
    </div>
  );
}
