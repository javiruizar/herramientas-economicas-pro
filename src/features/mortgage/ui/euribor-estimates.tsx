"use client";

import { useId } from "react";
import { parseLocaleNumber } from "@/lib/number-input";
import type { RawValues } from "@/lib/url-state";
import { revisionMonths, type EuriborReview, type RateType } from "../domain/mortgage";

/** Estimated Euríbor typed for each revision, by loan month. Empty values keep the previous one. */
export type RawEuriborEstimates = Readonly<Record<number, string>>;

/** URL value: `eb=13-3,5_61-2` (month-Euríbor), only the revisions with a value. */
export function encodeEuriborEstimates(estimates: RawEuriborEstimates): string {
  return Object.entries(estimates)
    .filter(([, value]) => value.trim() !== "")
    .map(([month, value]) => `${month}-${value}`)
    .join("_");
}

export function decodeEuriborEstimates(value: string | null): Record<number, string> {
  const result: Record<number, string> = {};
  for (const item of value?.split("_") ?? []) {
    const [month, euribor] = item.split("-");
    const m = Number(month);
    if (Number.isInteger(m) && m > 0 && euribor) result[m] = euribor;
  }
  return result;
}

/** Revision months for the raw form values, or none while they are not valid numbers. */
export function rawRevisionMonths(raw: RawValues): number[] {
  const term = parseLocaleNumber(raw.term ?? "");
  const fixedYears = parseLocaleNumber(raw.fixedYears ?? "");
  if (!Number.isInteger(term) || term <= 0) return [];
  const months = raw.termUnit === "months" ? term : term * 12;
  if (months > 480 || (raw.rateType === "mixed" && !Number.isInteger(fixedYears))) return [];
  return revisionMonths({
    loanAmount: 0,
    months,
    rateType: (raw.rateType ?? "fixed") as RateType,
    fixedRate: 0,
    fixedYears,
    euribor: 0,
    spread: 0,
    euriborReview: (raw.euriborReview ?? "constant") as EuriborReview,
  });
}

function describeMonth(month: number): string {
  const year = Math.ceil(month / 12);
  return `año ${year}, mes ${month - (year - 1) * 12}`;
}

export function EuriborEstimates({
  months,
  initial,
  values,
  onChange,
  errors,
}: {
  readonly months: readonly number[];
  /** Raw initial Euríbor, shown as the value a revision inherits when nothing is typed. */
  readonly initial: string;
  readonly values: RawEuriborEstimates;
  readonly onChange: (values: RawEuriborEstimates) => void;
  readonly errors: Readonly<Record<number, string>>;
}) {
  const id = useId();
  if (months.length === 0) return null;
  // What each revision inherits when left empty: the last value typed before it.
  const placeholders = months.reduce<string[]>((acc, month, index) => {
    const previous =
      index === 0 ? initial : (values[months[index - 1]!] ?? "").trim() || acc[index - 1]!;
    acc.push(previous);
    return acc;
  }, []);

  return (
    <div className="flex flex-col gap-2">
      <p id={`${id}-title`} className="text-sm font-medium text-slate-800">
        Euríbor estimado en cada revisión
      </p>
      <p className="-mt-1 text-xs text-slate-600">
        Deja vacías las revisiones en las que no cambie: se mantiene el último valor que hayas
        puesto.
      </p>
      <div
        className="max-h-72 overflow-auto rounded-lg border border-slate-200"
        role="region"
        aria-labelledby={`${id}-title`}
        tabIndex={0}
      >
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-slate-100 text-slate-700">
            <tr>
              <th scope="col" className="px-3 py-2 text-left font-semibold">
                Desde la cuota
              </th>
              <th scope="col" className="px-3 py-2 text-left font-semibold">
                Euríbor
              </th>
            </tr>
          </thead>
          <tbody>
            {months.map((month, index) => {
              const value = values[month] ?? "";
              const placeholder = placeholders[index];
              const error = errors[month];
              const inputId = `${id}-${month}`;
              return (
                <tr key={month} className="border-t border-slate-100">
                  <th scope="row" className="px-3 py-1.5 text-left font-normal text-slate-700">
                    <label htmlFor={inputId}>
                      <span className="sr-only">Euríbor estimado desde la cuota </span>
                      {month}{" "}
                      <span className="text-xs text-slate-500">({describeMonth(month)})</span>
                    </label>
                  </th>
                  <td className="px-3 py-1.5">
                    <div className="relative">
                      <input
                        id={inputId}
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        value={value}
                        placeholder={placeholder}
                        aria-invalid={error ? true : undefined}
                        aria-describedby={error ? `${inputId}-error` : undefined}
                        onChange={(e) => onChange({ ...values, [month]: e.target.value })}
                        className={`focus:border-brand-700 focus:ring-brand-700 w-24 rounded-md border bg-white py-1 pr-7 pl-2 text-right tabular-nums placeholder:text-slate-500 focus:ring-1 focus:outline-none ${
                          error ? "border-red-700" : "border-slate-300"
                        }`}
                      />
                      <span className="pointer-events-none absolute top-1/2 left-20 -translate-y-1/2 text-slate-500">
                        %
                      </span>
                    </div>
                    {error && (
                      <p id={`${inputId}-error`} className="mt-1 text-xs text-red-700">
                        {error}
                      </p>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
