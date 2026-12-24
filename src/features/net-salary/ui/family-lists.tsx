"use client";

import { CheckboxField, NumberField, SelectField, type Option } from "@/components/form/fields";
import type { DisabilityDegree } from "../domain/types";
import { NEW_ASCENDANT, NEW_CHILD, type RawAscendant, type RawChild } from "./form-state";

export const DISABILITY_OPTIONS: Option<DisabilityDegree>[] = [
  { value: "none", label: "Sin discapacidad" },
  { value: "33to65", label: "Entre el 33 % y el 65 %" },
  { value: "65plus", label: "Igual o superior al 65 %" },
];

const removeButton =
  "rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:border-red-600 hover:text-red-700";
const addButton =
  "self-start rounded-lg border border-dashed border-brand-700 px-3 py-2 text-sm font-semibold text-brand-800 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50";

type Errors = Record<string, string>;

function replaceAt<T>(list: readonly T[], index: number, value: T): T[] {
  return list.map((item, i) => (i === index ? value : item));
}

export function ChildrenList({
  items,
  onChange,
  errors,
}: {
  readonly items: readonly RawChild[];
  readonly onChange: (items: RawChild[]) => void;
  readonly errors: Errors;
}) {
  return (
    <div className="flex flex-col gap-3">
      {items.map((child, index) => {
        const update = (patch: Partial<RawChild>) =>
          onChange(replaceAt(items, index, { ...child, ...patch }));
        return (
          <fieldset key={index} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <legend className="px-1 text-sm font-semibold text-slate-800">
              Hijo o descendiente {index + 1}
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <NumberField
                label="Edad a 31 de diciembre"
                suffix="años"
                integer
                value={child.age}
                onChange={(age) => update({ age })}
                error={errors[`children.${index}.age`]}
              />
              <SelectField
                label="Discapacidad"
                value={child.disability}
                onChange={(disability) =>
                  update({
                    disability,
                    reducedMobility: disability === "33to65" && child.reducedMobility,
                  })
                }
                options={DISABILITY_OPTIONS}
              />
            </div>
            <div className="mt-3 flex flex-col gap-2">
              <CheckboxField
                label="Lo tengo a mi cargo en exclusiva (mínimo por entero)"
                hint="Márcala solo si convive únicamente contigo, por ejemplo porque tienes la guarda y custodia exclusiva. Si vive con los dos progenitores, el mínimo se reparte a partes iguales entre ambos."
                checked={!child.shared}
                onChange={(exclusive) => update({ shared: !exclusive })}
              />
              {child.disability === "33to65" && (
                <CheckboxField
                  label="Necesita ayuda de terceras personas o tiene movilidad reducida"
                  checked={child.reducedMobility}
                  onChange={(reducedMobility) => update({ reducedMobility })}
                />
              )}
              <button
                type="button"
                className={`${removeButton} mt-1 self-start`}
                onClick={() => onChange(items.filter((_, i) => i !== index))}
              >
                Quitar hijo {index + 1}
              </button>
            </div>
          </fieldset>
        );
      })}
      <button
        type="button"
        className={addButton}
        disabled={items.length >= 16}
        onClick={() => onChange([...items, NEW_CHILD])}
      >
        + Añadir hijo o descendiente
      </button>
    </div>
  );
}

export function AscendantsList({
  items,
  onChange,
  errors,
}: {
  readonly items: readonly RawAscendant[];
  readonly onChange: (items: RawAscendant[]) => void;
  readonly errors: Errors;
}) {
  return (
    <div className="flex flex-col gap-3">
      {items.map((ascendant, index) => {
        const update = (patch: Partial<RawAscendant>) =>
          onChange(replaceAt(items, index, { ...ascendant, ...patch }));
        return (
          <fieldset key={index} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <legend className="px-1 text-sm font-semibold text-slate-800">
              Ascendiente {index + 1}
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <NumberField
                label="Edad a 31 de diciembre"
                suffix="años"
                integer
                value={ascendant.age}
                onChange={(age) => update({ age })}
                error={errors[`ascendants.${index}.age`]}
              />
              <NumberField
                label="Descendientes con los que convive"
                integer
                value={ascendant.cohabitants}
                onChange={(cohabitants) => update({ cohabitants })}
                error={errors[`ascendants.${index}.cohabitants`]}
                hint="Contándote a ti. El mínimo se reparte entre todos."
              />
              <SelectField
                label="Discapacidad"
                value={ascendant.disability}
                onChange={(disability) =>
                  update({
                    disability,
                    reducedMobility: disability === "33to65" && ascendant.reducedMobility,
                  })
                }
                options={DISABILITY_OPTIONS}
              />
            </div>
            <div className="mt-3 flex flex-col gap-2">
              {ascendant.disability === "33to65" && (
                <CheckboxField
                  label="Necesita ayuda de terceras personas o tiene movilidad reducida"
                  checked={ascendant.reducedMobility}
                  onChange={(reducedMobility) => update({ reducedMobility })}
                />
              )}
              <button
                type="button"
                className={`${removeButton} self-start`}
                onClick={() => onChange(items.filter((_, i) => i !== index))}
              >
                Quitar ascendiente {index + 1}
              </button>
            </div>
          </fieldset>
        );
      })}
      <button
        type="button"
        className={addButton}
        disabled={items.length >= 6}
        onClick={() => onChange([...items, NEW_ASCENDANT])}
      >
        + Añadir ascendiente a cargo
      </button>
    </div>
  );
}
