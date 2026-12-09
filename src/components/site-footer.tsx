import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-8 text-sm text-slate-600 sm:flex-row sm:justify-between">
        <p>
          <strong className="font-semibold text-slate-800">{SITE_NAME}</strong>. Resultados
          orientativos: no constituyen asesoramiento financiero ni fiscal.
        </p>
        <nav aria-label="Información legal">
          <ul className="flex gap-4">
            <li>
              <Link
                href="/aviso-legal"
                className="underline underline-offset-2 hover:text-slate-900"
              >
                Aviso legal
              </Link>
            </li>
            <li>
              <Link
                href="/metodologia"
                className="underline underline-offset-2 hover:text-slate-900"
              >
                Metodología y fuentes
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
