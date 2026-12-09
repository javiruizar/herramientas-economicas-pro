import type { ReactNode } from "react";

export function Card({
  children,
  className = "",
}: {
  readonly children: ReactNode;
  readonly className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionTitle({
  children,
  id,
}: {
  readonly children: ReactNode;
  readonly id?: string;
}) {
  return (
    <h2 id={id} className="mb-4 text-lg font-semibold text-slate-900">
      {children}
    </h2>
  );
}

export interface StatProps {
  readonly label: string;
  readonly value: string;
  readonly detail?: ReactNode;
  readonly emphasis?: boolean;
}

export function Stat({ label, value, detail, emphasis }: StatProps) {
  return (
    <div
      className={`rounded-xl border p-4 ${
        emphasis
          ? "border-brand-700 bg-brand-700 text-white"
          : "border-slate-200 bg-slate-50 text-slate-900"
      }`}
    >
      <dt className={`text-sm ${emphasis ? "text-brand-50" : "text-slate-600"}`}>{label}</dt>
      <dd className="mt-1 text-2xl font-bold tabular-nums">{value}</dd>
      {detail && (
        <dd className={`mt-1 text-xs ${emphasis ? "text-brand-100" : "text-slate-600"}`}>
          {detail}
        </dd>
      )}
    </div>
  );
}

export function PageHeader({
  title,
  children,
}: {
  readonly title: string;
  readonly children?: ReactNode;
}) {
  return (
    <header className="mb-8 max-w-3xl">
      <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{title}</h1>
      {children && <div className="mt-3 text-lg text-slate-600">{children}</div>}
    </header>
  );
}

export function Notice({
  children,
  tone = "info",
  title,
}: {
  readonly children: ReactNode;
  readonly tone?: "info" | "warning";
  readonly title?: string;
}) {
  const styles =
    tone === "warning"
      ? "border-amber-300 bg-amber-50 text-amber-950"
      : "border-sky-200 bg-sky-50 text-sky-950";
  return (
    <div className={`rounded-xl border p-4 text-sm ${styles}`}>
      {title && <p className="mb-1 font-semibold">{title}</p>}
      <div className="space-y-1">{children}</div>
    </div>
  );
}

export function Prose({ children }: { readonly children: ReactNode }) {
  return (
    <div className="[&_a]:text-brand-800 max-w-3xl space-y-4 text-slate-700 [&_a]:font-medium [&_a]:underline [&_a]:underline-offset-2 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-slate-900 [&_h3]:mt-6 [&_h3]:font-semibold [&_h3]:text-slate-900 [&_li]:ml-5 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ul]:list-disc [&_ul]:space-y-1">
      {children}
    </div>
  );
}
