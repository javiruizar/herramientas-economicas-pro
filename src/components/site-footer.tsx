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
        <nav aria-label="Información">
          <ul className="flex flex-wrap gap-4">
            <li>
              <Link
                href="/por-que-existe-esta-web"
                className="underline underline-offset-2 hover:text-slate-900"
              >
                Por qué existe esta web
              </Link>
            </li>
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
      <p className="flex items-center justify-center gap-1.5 px-4 pb-6 text-xs text-slate-600">
        Web hecha con
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          role="img"
          aria-label="amor"
          className="text-brand-700 size-3.5"
        >
          <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" />
        </svg>
        por{" "}
        <a
          href="https://javierruiz.org"
          target="_blank"
          rel="noopener"
          className="hover:text-brand-800 font-medium text-slate-800 underline-offset-4 transition-colors hover:underline"
        >
          Javier Ruiz
        </a>
      </p>
    </footer>
  );
}
