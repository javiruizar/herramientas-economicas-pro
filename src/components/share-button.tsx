"use client";

import { useCopyLink } from "@/lib/url-state";

export function ShareButton() {
  const { status, copy } = useCopyLink();
  const label =
    status === "copied"
      ? "Enlace copiado"
      : status === "error"
        ? "No se pudo copiar"
        : "Copiar enlace a esta simulación";

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={copy}
        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 shadow-xs hover:bg-slate-50"
      >
        {label}
      </button>
      <span role="status" className="sr-only">
        {status === "copied"
          ? "Enlace copiado al portapapeles"
          : status === "error"
            ? "No se pudo copiar el enlace"
            : ""}
      </span>
    </div>
  );
}
