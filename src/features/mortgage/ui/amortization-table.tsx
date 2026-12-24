"use client";

import { Fragment, useState } from "react";
import { formatEur } from "@/lib/format";
import type { MortgageYearRow } from "../domain/mortgage";

const cell = "px-3 py-2";

/** Yearly amortization table; each year can be expanded to show its monthly instalments. */
export function AmortizationTable({
  rows,
  labelledBy,
}: {
  readonly rows: readonly MortgageYearRow[];
  readonly labelledBy: string;
}) {
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());
  const hasPrepayments = rows.some((r) => r.prepaid > 0);
  const toggle = (year: number) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(year)) next.delete(year);
      else next.add(year);
      return next;
    });

  return (
    <div
      className="max-h-112 overflow-auto rounded-lg border border-slate-200"
      tabIndex={0}
      role="region"
      aria-labelledby={labelledBy}
    >
      <table className="w-full min-w-xl text-right text-sm tabular-nums">
        <thead className="sticky top-0 bg-slate-100 text-slate-700">
          <tr>
            <th scope="col" className={`${cell} text-left font-semibold`}>
              Año / mes
            </th>
            <th scope="col" className={`${cell} font-semibold`}>
              Cuotas
            </th>
            <th scope="col" className={`${cell} font-semibold`}>
              Intereses
            </th>
            {hasPrepayments && (
              <th scope="col" className={`${cell} font-semibold`}>
                Amortización anticipada
              </th>
            )}
            <th scope="col" className={`${cell} font-semibold`}>
              Capital amortizado
            </th>
            <th scope="col" className={`${cell} font-semibold`}>
              Capital pendiente
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const expanded = open.has(row.year);
            const partial = row.months.length < 12;
            return (
              <Fragment key={row.year}>
                <tr className="border-t border-slate-200 bg-white">
                  <th scope="row" className={`${cell} text-left font-medium`}>
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => toggle(row.year)}
                      className="hover:text-brand-800 inline-flex items-center gap-1.5 rounded text-left"
                    >
                      <span aria-hidden="true" className="inline-block w-3 text-slate-500">
                        {expanded ? "▾" : "▸"}
                      </span>
                      <span>
                        {row.year}
                        {partial && (
                          <>
                            {" "}
                            <span className="font-normal text-slate-600">
                              ({row.months.length} {row.months.length === 1 ? "mes" : "meses"})
                            </span>
                          </>
                        )}
                      </span>
                    </button>
                  </th>
                  <td className={cell}>{formatEur(row.paid)}</td>
                  <td className={cell}>{formatEur(row.interest)}</td>
                  {hasPrepayments && (
                    <td className={cell}>{row.prepaid > 0 ? formatEur(row.prepaid) : "—"}</td>
                  )}
                  <td className={cell}>{formatEur(row.principal)}</td>
                  <td className={`${cell} font-semibold`}>{formatEur(row.remaining)}</td>
                </tr>
                {expanded &&
                  row.months.map((m) => (
                    <tr
                      key={m.month}
                      className="border-t border-slate-100 bg-slate-50 text-slate-700"
                    >
                      <th scope="row" className={`${cell} pl-9 text-left font-normal`}>
                        Mes {m.month}
                      </th>
                      <td className={cell}>{formatEur(m.payment)}</td>
                      <td className={cell}>{formatEur(m.interest)}</td>
                      {hasPrepayments && (
                        <td className={cell}>{m.prepaid > 0 ? formatEur(m.prepaid) : "—"}</td>
                      )}
                      <td className={cell}>{formatEur(m.principal + m.prepaid)}</td>
                      <td className={cell}>{formatEur(m.remaining)}</td>
                    </tr>
                  ))}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
