"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { NumberField, RadioGroup, SelectField, type Option } from "@/components/form/fields";
import { ShareButton } from "@/components/share-button";
import { Card, SectionTitle, Stat } from "@/components/ui";
import { formatEur, formatPercent } from "@/lib/format";
import { toInputString } from "@/lib/number-input";
import { convertTerm, describeTerm, termInMonths, type TermUnit } from "@/lib/term";
import { readParams, useSyncQueryString, type RawValues } from "@/lib/url-state";
import { fieldErrors } from "@/lib/validation";
import {
  calculateCompoundInterest,
  type CompoundingFrequency,
  type ContributionFrequency,
  type ContributionTiming,
} from "../domain/compound-interest";
import {
  COMPOUND_INTEREST_DEFAULTS,
  compoundInterestFormSchema,
  MAX_TERM_MONTHS,
  toDomainInput,
} from "../domain/schema";
import { CompoundInterestChart } from "./compound-interest-chart";

const DEFAULT_RAW: RawValues = Object.fromEntries(
  Object.entries(COMPOUND_INTEREST_DEFAULTS).map(([k, v]) => [
    k,
    typeof v === "number" ? toInputString(v) : v,
  ]),
);

const COMPOUNDING_OPTIONS: Option<CompoundingFrequency>[] = [
  { value: "annual", label: "Anual" },
  { value: "semiannual", label: "Semestral" },
  { value: "quarterly", label: "Trimestral" },
  { value: "monthly", label: "Mensual" },
  { value: "daily", label: "Diaria" },
];

const FREQUENCY_OPTIONS: Option<ContributionFrequency>[] = [
  { value: "monthly", label: "Mensual" },
  { value: "annual", label: "Anual" },
];

const TIMING_OPTIONS: Option<ContributionTiming>[] = [
  { value: "start", label: "Al inicio del periodo" },
  { value: "end", label: "Al final del periodo" },
];

const TERM_UNIT_OPTIONS: Option<TermUnit>[] = [
  { value: "years", label: "Años" },
  { value: "months", label: "Meses" },
];

/** Reads the simulation from the URL; links created before the term unit existed used `years=`. */
export function readCompoundInterestParams(params: URLSearchParams): RawValues {
  const values = readParams(params, DEFAULT_RAW);
  const legacyYears = params.get("years");
  if (legacyYears !== null && !params.has("term")) {
    return { ...values, term: legacyYears, termUnit: "years" };
  }
  return values;
}

/** Reads the initial simulation from the URL. Must be rendered inside <Suspense>. */
export function CompoundInterestCalculatorFromUrl() {
  const params = useSearchParams();
  return (
    <CompoundInterestCalculator
      initial={readCompoundInterestParams(new URLSearchParams(params.toString()))}
    />
  );
}

export function CompoundInterestCalculator({
  initial = DEFAULT_RAW,
}: {
  readonly initial?: RawValues;
}) {
  const [raw, setRaw] = useState<RawValues>(initial);
  const set = (key: string) => (value: string) => setRaw((prev) => ({ ...prev, [key]: value }));

  const parsed = compoundInterestFormSchema.safeParse(raw);
  const errors = fieldErrors(parsed.error);
  const form = parsed.success ? parsed.data : null;
  // Cheap enough (at most 1.200 iterations) to recompute on every render.
  const result = form ? calculateCompoundInterest(toDomainInput(form)) : null;

  useSyncQueryString(parsed.success ? new URLSearchParams(raw).toString() : null);

  const showReal = (form?.inflationPct ?? 0) !== 0;
  const termUnit = (raw.termUnit ?? "years") as TermUnit;
  const months = form ? termInMonths(form) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)]">
      <Card>
        <SectionTitle>Datos de la simulación</SectionTitle>
        <form className="flex flex-col gap-5" onSubmit={(e) => e.preventDefault()} noValidate>
          <NumberField
            label="Capital inicial"
            suffix="€"
            value={raw.initialCapital ?? ""}
            onChange={set("initialCapital")}
            error={errors.initialCapital}
          />
          <NumberField
            label="Aportación periódica"
            suffix="€"
            value={raw.contribution ?? ""}
            onChange={set("contribution")}
            error={errors.contribution}
          />
          <RadioGroup
            legend="Frecuencia de la aportación"
            value={(raw.contributionFrequency ?? "monthly") as ContributionFrequency}
            onChange={set("contributionFrequency")}
            options={FREQUENCY_OPTIONS}
          />
          <RadioGroup
            legend="Momento de la aportación"
            value={(raw.contributionTiming ?? "end") as ContributionTiming}
            onChange={set("contributionTiming")}
            options={TIMING_OPTIONS}
          />
          <NumberField
            label="Rentabilidad anual esperada"
            suffix="%"
            value={raw.annualRatePct ?? ""}
            onChange={set("annualRatePct")}
            error={errors.annualRatePct}
            hint="Tipo nominal anual (TIN) antes de comisiones."
          />
          <SelectField
            label="Frecuencia de capitalización"
            value={(raw.compounding ?? "annual") as CompoundingFrequency}
            onChange={set("compounding")}
            options={COMPOUNDING_OPTIONS}
            hint="Cada cuánto se suman los intereses al capital."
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
                months !== null && termUnit === "months" && months >= 12
                  ? describeTerm(months)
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
          <details className="group rounded-lg border border-slate-200 p-3 open:bg-slate-50">
            <summary className="cursor-pointer text-sm font-medium text-slate-800">
              Opciones avanzadas: inflación y comisiones
            </summary>
            <div className="mt-4 flex flex-col gap-5">
              <NumberField
                label="Inflación anual esperada"
                suffix="%"
                value={raw.inflationPct ?? ""}
                onChange={set("inflationPct")}
                error={errors.inflationPct}
                hint="Para expresar el resultado en euros de hoy (poder adquisitivo)."
              />
              <NumberField
                label="Comisión anual sobre el saldo"
                suffix="%"
                value={raw.annualFeePct ?? ""}
                onChange={set("annualFeePct")}
                error={errors.annualFeePct}
                hint="Por ejemplo, el TER de un fondo o la comisión de un gestor."
              />
            </div>
          </details>
        </form>
      </Card>

      <section aria-labelledby="ci-results" className="flex min-w-0 flex-col gap-6">
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="ci-results" className="text-lg font-semibold text-slate-900">
              Resultado
            </h2>
            {result && <ShareButton />}
          </div>
          <div aria-live="polite">
            {result && form ? (
              <dl className="grid gap-3 sm:grid-cols-2">
                <Stat
                  emphasis
                  label={`Capital final a ${describeTerm(months ?? 0)}`}
                  value={formatEur(result.finalBalance)}
                  detail={`TAE equivalente: ${formatPercent(result.effectiveAnnualRate)}`}
                />
                <Stat
                  label="Total aportado"
                  value={formatEur(result.totalContributed)}
                  detail="Capital inicial + aportaciones"
                />
                <Stat
                  label="Intereses generados"
                  value={formatEur(result.netGain)}
                  detail={
                    result.totalFees > 0
                      ? `${formatEur(result.grossInterest)} brutos − ${formatEur(result.totalFees)} de comisiones`
                      : undefined
                  }
                />
                {showReal ? (
                  <Stat
                    label="Capital final en euros de hoy"
                    value={formatEur(result.realFinalBalance)}
                    detail={`Descontando una inflación del ${formatPercent(form.inflationPct / 100)} anual`}
                  />
                ) : (
                  <Stat label="Comisiones pagadas" value={formatEur(result.totalFees)} />
                )}
              </dl>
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
                  Evolución del capital
                </figcaption>
                <div
                  role="img"
                  aria-label={`Gráfico de la evolución del capital hasta ${formatEur(result.finalBalance)}. Los datos completos están en la tabla «Evolución año a año».`}
                >
                  <CompoundInterestChart rows={result.rows} showReal={showReal} />
                </div>
              </figure>
            </Card>

            <Card>
              <SectionTitle id="ci-table">Evolución año a año</SectionTitle>
              <div
                className="max-h-112 overflow-auto rounded-lg border border-slate-200"
                tabIndex={0}
                role="region"
                aria-labelledby="ci-table"
              >
                <table className="w-full min-w-xl text-right text-sm tabular-nums">
                  <thead className="sticky top-0 bg-slate-100 text-slate-700">
                    <tr>
                      <th scope="col" className="px-3 py-2 text-left font-semibold">
                        Año
                      </th>
                      <th scope="col" className="px-3 py-2 font-semibold">
                        Aportado
                      </th>
                      <th scope="col" className="px-3 py-2 font-semibold">
                        Intereses
                      </th>
                      {result.totalFees > 0 && (
                        <th scope="col" className="px-3 py-2 font-semibold">
                          Comisiones
                        </th>
                      )}
                      <th scope="col" className="px-3 py-2 font-semibold">
                        Capital
                      </th>
                      {showReal && (
                        <th scope="col" className="px-3 py-2 font-semibold">
                          En euros de hoy
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {result.rows.slice(1).map((row) => (
                      <tr
                        key={row.year}
                        className="border-t border-slate-100 odd:bg-white even:bg-slate-50"
                      >
                        <th scope="row" className="px-3 py-2 text-left font-medium">
                          {row.year}
                          {row.months % 12 !== 0 && (
                            <>
                              {" "}
                              <span className="font-normal text-slate-600">
                                ({row.months % 12} {row.months % 12 === 1 ? "mes" : "meses"})
                              </span>
                            </>
                          )}
                        </th>
                        <td className="px-3 py-2">{formatEur(row.contributed)}</td>
                        <td className="px-3 py-2">{formatEur(row.interest)}</td>
                        {result.totalFees > 0 && (
                          <td className="px-3 py-2">{formatEur(row.fees)}</td>
                        )}
                        <td className="px-3 py-2 font-semibold">{formatEur(row.balance)}</td>
                        {showReal && <td className="px-3 py-2">{formatEur(row.realBalance)}</td>}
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
