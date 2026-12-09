# Herramientas económicas (versión productiva)

Web de calculadoras financieras (interés compuesto, hipoteca, sueldo neto en España). Es la versión de producción del proyecto de aprendizaje `../herramientas-economicas`, que **no se toca** desde aquí.

Referencias: `README.md` (comandos y estructura), `docs/SPEC.md` (requisitos), `docs/adr/` (decisiones).

## Convenciones

- Interfaz en español; código, nombres, comentarios y commits (Conventional Commits) en inglés; documentos de `docs/` en español.
- Arquitectura por funcionalidad: `src/features/<feature>/domain` (funciones puras + tests, sin React ni Next) y `src/features/<feature>/ui`.
- **Parámetros fiscales**: nunca en el código de cálculo. Van en `src/features/net-salary/domain/params/<año>/`, con la fuente oficial (BOE, AEAT, BOCM, Seguridad Social) y el artículo citados junto a cada valor. Si un valor no aparece en una fuente oficial, se dice; nunca se inventa.
- Dinero: `number` con redondeo solo donde la norma lo exige (ADR 0003).
- Calidad: TypeScript estricto, WCAG 2.2 AA, responsive, sin backend. Tests junto al código (`foo.ts` → `foo.test.ts`).
- Antes de dar algo por terminado: `pnpm check` y `pnpm e2e` en verde.
- Versiones: comprobar en el registro npm y las `peerDependencies` antes de actualizar (ver ADR 0001 y 0002).
- Playwright instala Chromium dentro de `node_modules` (`PLAYWRIGHT_BROWSERS_PATH=0`); no instalar nada fuera del proyecto.
