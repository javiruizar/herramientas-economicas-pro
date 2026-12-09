"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE_NAME, TOOLS } from "@/lib/site";

export function SiteHeader() {
  const pathname = usePathname();

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <span
            aria-hidden="true"
            className="bg-brand-700 grid size-8 place-items-center rounded-lg text-sm font-black text-white"
          >
            €
          </span>
          {SITE_NAME}
        </Link>
        <nav aria-label="Herramientas">
          <ul className="flex flex-wrap gap-1">
            {TOOLS.map((tool) => {
              const active = pathname === tool.href;
              return (
                <li key={tool.href}>
                  <Link
                    href={tool.href}
                    aria-current={active ? "page" : undefined}
                    className={`inline-block rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      active
                        ? "bg-brand-50 text-brand-800"
                        : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    {tool.shortTitle}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
