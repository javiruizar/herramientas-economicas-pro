"use client";

import { NumberField, RadioGroup, type Option } from "@/components/form/fields";
import { parseLocaleNumber } from "@/lib/number-input";
import { describeTerm } from "@/lib/term";
import { PREPAYMENT_MODES, type PrepaymentMode } from "../domain/mortgage";
import { MAX_PREPAYMENTS } from "../domain/schema";

/** A prepayment as typed in the form, before validation. */
export interface RawPrepayment {
  readonly month: string;
  readonly amount: string;
  readonly mode: PrepaymentMode;
}

const NEW_PREPAYMENT: RawPrepayment = { month: "", amount: "", mode: "reduceTerm" };

const MODE_OPTIONS: Option<PrepaymentMode>[] = [
  { value: "reduceTerm", label: "Reducir plazo" },
  { value: "reducePayment", label: "Reducir cuota" },
];

const MODE_CODE: Record<PrepaymentMode, string> = { reduceTerm: "t", reducePayment: "c" };

/** URL value for the prepayments: `am=12-10000-t_60-5000-c` (month-amount-mode). */
export function encodePrepayments(items: readonly RawPrepayment[]): string {
  return items.map((p) => [p.month, p.amount, MODE_CODE[p.mode]].join("-")).join("_");
}

export function decodePrepayments(value: string | null): RawPrepayment[] {
  if (!value) return [];
  return value
    .split("_")
    .slice(0, MAX_PREPAYMENTS)
    .map((item) => {
      const [month = "", amount = "", mode] = item.split("-");
      const found = PREPAYMENT_MODES.find((m) => MODE_CODE[m] === mode);
      return { month, amount, mode: found ?? "reduceTerm" };
    });
}

function monthHint(raw: string): string {
  const month = parseLocaleNumber(raw);
  if (!Number.isInteger(month) || month < 1) return "Número de la cuota tras la que amortizas.";
  const year = Math.ceil(month / 12);
  const inYear = month - (year - 1) * 12;
  return `Tras la cuota ${month}: año ${year}, mes ${inYear} (a los ${describeTerm(month)}).`;
}

export function PrepaymentsList({
  items,
  onChange,
  errors,
}: {
  readonly items: readonly RawPrepayment[];
  readonly onChange: (items: RawPrepayment[]) => void;
  readonly errors: Record<string, string>;
}) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-sm font-medium text-slate-800">
        Amortizaciones anticipadas
      </legend>
      <p className="-mt-1 text-xs text-slate-600">
        Opcional: pagos extra al banco para devolver parte del capital. Tras cada uno puedes
        mantener la cuota y acabar antes (reducir plazo) o mantener el plazo y pagar menos cada mes
        (reducir cuota).
      </p>
      {items.map((item, index) => {
        const update = (patch: Partial<RawPrepayment>) =>
          onChange(items.map((p, i) => (i === index ? { ...p, ...patch } : p)));
        return (
          <fieldset key={index} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <legend className="px-1 text-sm font-semibold text-slate-800">
              Amortización {index + 1}
            </legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <NumberField
                label="Mes del préstamo"
                integer
                value={item.month}
                onChange={(month) => update({ month })}
                error={errors[`prepayments.${index}.month`]}
                hint={monthHint(item.month)}
              />
              <NumberField
                label="Importe"
                suffix="€"
                value={item.amount}
                onChange={(amount) => update({ amount })}
                error={errors[`prepayments.${index}.amount`]}
              />
            </div>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
              <RadioGroup
                legend="Qué quieres reducir"
                value={item.mode}
                onChange={(mode) => update({ mode })}
                options={MODE_OPTIONS}
              />
              <button
                type="button"
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:border-red-600 hover:text-red-700"
                onClick={() => onChange(items.filter((_, i) => i !== index))}
              >
                Quitar amortización {index + 1}
              </button>
            </div>
          </fieldset>
        );
      })}
      <button
        type="button"
        className="border-brand-700 text-brand-800 hover:bg-brand-50 self-start rounded-lg border border-dashed px-3 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50"
        disabled={items.length >= MAX_PREPAYMENTS}
        onClick={() => onChange([...items, NEW_PREPAYMENT])}
      >
        + Añadir amortización anticipada
      </button>
      {items.length > 0 && (
        <p className="text-xs text-slate-600">
          No incluye la comisión por amortización anticipada que pueda cobrar el banco (con la Ley
          5/2019, como máximo el 2 % del importe amortizado en hipotecas fijas y el 0,25 % en
          variables).
        </p>
      )}
    </fieldset>
  );
}
