"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  CheckboxField,
  NumberField,
  RadioGroup,
  SelectField,
  type Option,
} from "@/components/form/fields";
import { ShareButton } from "@/components/share-button";
import { Card, Notice, SectionTitle } from "@/components/ui";
import { MONTH_NAMES } from "@/lib/format";
import { useSyncQueryString } from "@/lib/url-state";
import { fieldErrors } from "@/lib/validation";
import { calculateNetSalary } from "../domain/net-salary";
import { AVAILABLE_YEARS, CEUTA_MELILLA, listRegions, type RegionCode } from "../domain/params";
import { netSalaryFormSchema, toDomainInput } from "../domain/schema";
import type { ContractType, DisabilityDegree } from "../domain/types";
import { AscendantsList, ChildrenList, DISABILITY_OPTIONS } from "./family-lists";
import {
  decodeNetSalary,
  DEFAULT_RAW_NET_SALARY,
  encodeNetSalary,
  type RawNetSalary,
  type RawSalaryChange,
} from "./form-state";
import { NetSalaryDetails, NetSalaryResults, RegularizationCard } from "./net-salary-results";

const CONTRACT_OPTIONS: Option<ContractType>[] = [
  { value: "indefinite", label: "Indefinido" },
  { value: "temporary", label: "Temporal de un año o más" },
  { value: "shortTemporary", label: "Temporal de menos de un año" },
];

const FAMILY_OPTIONS: Option<string>[] = [
  {
    value: "3",
    label: "Otra situación (p. ej. sin hijos, o cónyuge con ingresos de más de 1.500 €)",
  },
  { value: "2", label: "Casado/a, y mi cónyuge no gana más de 1.500 € al año" },
  {
    value: "1",
    label: "Soltero/a, viudo/a, divorciado/a o separado/a con hijos a mi cargo en exclusiva",
  },
];

const CHANGE_MONTH_OPTIONS: Option<string>[] = [
  { value: "", label: "Elige el mes" },
  ...MONTH_NAMES.slice(1).map((name, i) => ({
    value: String(i + 2),
    label: name.charAt(0).toUpperCase() + name.slice(1),
  })),
];

const BACKDATED_OPTIONS: Option<string>[] = [
  { value: "no", label: "Solo desde ese mes" },
  { value: "yes", label: "Desde enero (me pagan atrasos)" },
];

const PAYMENT_OPTIONS: Option<string>[] = [
  { value: "14", label: "14 pagas" },
  { value: "12", label: "12 pagas (prorrateadas)" },
];

export function NetSalaryCalculatorFromUrl() {
  const params = useSearchParams();
  return <NetSalaryCalculator initial={decodeNetSalary(new URLSearchParams(params.toString()))} />;
}

export function NetSalaryCalculator({
  initial = DEFAULT_RAW_NET_SALARY,
}: {
  readonly initial?: RawNetSalary;
}) {
  const [raw, setRaw] = useState<RawNetSalary>(initial);
  const set =
    <K extends keyof RawNetSalary>(key: K) =>
    (value: RawNetSalary[K]) =>
      setRaw((prev) => ({ ...prev, [key]: value }));

  const setChange =
    <K extends keyof RawSalaryChange>(key: K) =>
    (value: RawSalaryChange[K]) =>
      setRaw((prev) => ({ ...prev, salaryChange: { ...prev.salaryChange, [key]: value } }));

  const parsed = netSalaryFormSchema.safeParse(raw);
  const errors = fieldErrors(parsed.error);
  const form = parsed.success ? parsed.data : null;
  const result = form ? calculateNetSalary(toDomainInput(form)) : null;
  useSyncQueryString(parsed.success ? encodeNetSalary(raw) : null);

  const year = Number(raw.year) || AVAILABLE_YEARS[0] || 2026;
  const regions = listRegions(year);
  const region = regions.find((r) => r.code === raw.region);
  const regionOptions: Option<string>[] = regions.map((r) => ({
    value: r.code,
    label:
      r.status === "pending"
        ? `${r.name} (solo retención)`
        : r.status === "foral"
          ? `${r.name}: no disponible`
          : r.name,
    disabled: r.status === "foral",
  }));

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
      <Card>
        <form className="flex flex-col gap-8" onSubmit={(e) => e.preventDefault()} noValidate>
          <section className="flex flex-col gap-5" aria-labelledby="ns-salary">
            <SectionTitle id="ns-salary">Tu salario</SectionTitle>
            <NumberField
              label="Salario bruto anual"
              suffix="€"
              value={raw.grossAnnual}
              onChange={set("grossAnnual")}
              error={errors.grossAnnual}
              hint="Total anual antes de impuestos y cotizaciones, con las pagas extra incluidas."
            />
            <RadioGroup
              legend="Número de pagas"
              value={raw.payments}
              onChange={set("payments")}
              options={PAYMENT_OPTIONS}
            />
            <CheckboxField
              label="Mi sueldo ha cambiado este año"
              checked={raw.salaryChange.enabled}
              onChange={setChange("enabled")}
              hint="Márcala si este año te han subido o bajado el sueldo. Tu empresa recalcula entonces el tipo de retención (regularización), y el que aplica desde ese mes no es el del año completo. Pon el sueldo nuevo en «Salario bruto anual»."
            />
            {raw.salaryChange.enabled && (
              <fieldset className="border-brand-200 flex flex-col gap-4 border-l-2 pl-4">
                <legend className="sr-only">Datos del cambio de sueldo</legend>
                <NumberField
                  label="Salario bruto anual anterior"
                  suffix="€"
                  value={raw.salaryChange.previousGrossAnnual}
                  onChange={setChange("previousGrossAnnual")}
                  error={errors["salaryChange.previousGrossAnnual"]}
                  hint="El sueldo anual que tenías antes del cambio, con las pagas extra. Si solo sabes el bruto mensual, multiplícalo por el número de pagas."
                />
                <SelectField
                  label="Mes de la primera nómina con el sueldo nuevo"
                  value={raw.salaryChange.fromMonth}
                  onChange={setChange("fromMonth")}
                  options={CHANGE_MONTH_OPTIONS}
                  error={errors["salaryChange.fromMonth"]}
                  hint="Las nóminas de los meses anteriores se cobraron con el sueldo antiguo y su retención."
                />
                <RadioGroup
                  legend="¿Desde cuándo cuenta el sueldo nuevo?"
                  value={raw.salaryChange.backdated ? "yes" : "no"}
                  onChange={(v) => setChange("backdated")(v === "yes")}
                  options={BACKDATED_OPTIONS}
                  hint="Elige «Desde enero» si en esa nómina te pagaron la diferencia de los meses anteriores (atrasos), como en muchas subidas de convenio."
                />
              </fieldset>
            )}
            <div className="grid gap-4 sm:grid-cols-[7rem_minmax(0,1fr)]">
              <SelectField
                label="Año fiscal"
                value={raw.year}
                onChange={set("year")}
                options={AVAILABLE_YEARS.map((y) => ({ value: String(y), label: String(y) }))}
                error={errors.year}
              />
              <SelectField
                label="Comunidad autónoma"
                value={raw.region}
                onChange={set("region")}
                options={regionOptions}
                error={errors.region}
              />
            </div>
            <p className="-mt-2 text-xs text-slate-600">
              País Vasco y Navarra tienen régimen fiscal foral propio y quedan fuera de esta
              calculadora.
            </p>
            {CEUTA_MELILLA.has(raw.region as RegionCode) && (
              <CheckboxField
                label={`Trabajo en ${region?.name ?? "la ciudad"}`}
                checked={raw.worksInCeutaMelilla}
                onChange={set("worksInCeutaMelilla")}
                hint="Si vives y trabajas en Ceuta o Melilla, la retención y la cuota se reducen un 60 %."
              />
            )}
            {raw.region === "canarias" && (
              <CheckboxField
                label="Vivo y trabajo en la isla de La Palma"
                checked={raw.worksInLaPalma}
                onChange={set("worksInLaPalma")}
                hint="Hasta 2026, la retención y la cuota se reducen un 60 %, como en Ceuta y Melilla."
              />
            )}
            <SelectField
              label="Tipo de contrato"
              value={raw.contractType as ContractType}
              onChange={set("contractType")}
              options={CONTRACT_OPTIONS}
            />
          </section>

          <section className="flex flex-col gap-5" aria-labelledby="ns-personal">
            <SectionTitle id="ns-personal">Situación personal</SectionTitle>
            <NumberField
              label="Tu edad a 31 de diciembre"
              suffix="años"
              integer
              value={raw.age}
              onChange={set("age")}
              error={errors.age}
            />
            <SelectField
              label="Situación familiar"
              value={raw.familySituation}
              onChange={set("familySituation")}
              options={FAMILY_OPTIONS}
              error={errors.familySituation}
              hint="Es la que se declara a la empresa en el modelo 145."
            />
            <SelectField
              label="Tu grado de discapacidad"
              value={raw.disability as DisabilityDegree}
              onChange={(value) =>
                setRaw((prev) => ({
                  ...prev,
                  disability: value,
                  reducedMobility: value === "33to65" && prev.reducedMobility,
                }))
              }
              options={DISABILITY_OPTIONS}
            />
            {raw.disability === "33to65" && (
              <CheckboxField
                label="Necesito ayuda de terceras personas o tengo movilidad reducida"
                checked={raw.reducedMobility}
                onChange={set("reducedMobility")}
              />
            )}
          </section>

          <section className="flex flex-col gap-4" aria-labelledby="ns-children">
            <div>
              <SectionTitle id="ns-children">Hijos y otros descendientes</SectionTitle>
              <p className="-mt-2 text-sm text-slate-600">
                Menores de 25 años (o con discapacidad, de cualquier edad) que convivan contigo y no
                tengan rentas superiores a 8.000 € al año.
              </p>
            </div>
            <ChildrenList items={raw.children} onChange={set("children")} errors={errors} />
          </section>

          <section className="flex flex-col gap-4" aria-labelledby="ns-ascendants">
            <div>
              <SectionTitle id="ns-ascendants">Ascendientes a cargo</SectionTitle>
              <p className="-mt-2 text-sm text-slate-600">
                Padres o abuelos mayores de 65 años (o con discapacidad) que convivan contigo al
                menos la mitad del año y no tengan rentas superiores a 8.000 € al año.
              </p>
            </div>
            <AscendantsList items={raw.ascendants} onChange={set("ascendants")} errors={errors} />
          </section>
        </form>
      </Card>

      <section aria-labelledby="ns-results" className="flex min-w-0 flex-col gap-6">
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="ns-results" className="text-lg font-semibold text-slate-900">
              Tu sueldo neto en {year}
            </h2>
            {result && <ShareButton />}
          </div>
          <div aria-live="polite">
            {result && form ? (
              <NetSalaryResults form={form} result={result} />
            ) : (
              <p className="text-slate-700">
                Revisa los datos marcados en el formulario para ver el resultado.
              </p>
            )}
          </div>
        </Card>

        {result && form && <RegularizationCard form={form} result={result} />}

        {result && form && (
          <NetSalaryDetails form={form} result={result} regionName={region?.name ?? raw.region} />
        )}

        <Notice tone="warning" title="Resultados orientativos">
          <p>
            Esta calculadora aplica la normativa estatal y autonómica publicada para {year}, pero no
            sustituye a tu nómina, al simulador oficial de la Agencia Tributaria ni a un asesor
            fiscal. No constituye asesoramiento fiscal.
          </p>
        </Notice>
      </section>
    </div>
  );
}
