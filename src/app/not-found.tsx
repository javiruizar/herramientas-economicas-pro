import Link from "next/link";
import { TOOLS } from "@/lib/site";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl py-12 text-center">
      <p className="text-brand-700 text-sm font-semibold">Error 404</p>
      <h1 className="mt-2 text-3xl font-bold text-slate-900">No encontramos esta página</h1>
      <p className="mt-3 text-slate-600">
        Puede que el enlace esté mal escrito o que la página ya no exista.
      </p>
      <ul className="mt-8 flex flex-col gap-2">
        {TOOLS.map((tool) => (
          <li key={tool.href}>
            <Link
              href={tool.href}
              className="text-brand-800 font-medium underline underline-offset-2"
            >
              {tool.title}
            </Link>
          </li>
        ))}
        <li>
          <Link href="/" className="text-brand-800 font-medium underline underline-offset-2">
            Volver al inicio
          </Link>
        </li>
      </ul>
    </div>
  );
}
