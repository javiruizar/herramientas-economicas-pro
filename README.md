# Herramientas económicas

Web con calculadoras financieras gratuitas, sin registro y sin backend: todos los cálculos se hacen en el navegador.

- **Interés compuesto**: aportaciones mensuales o anuales (al inicio o al final del periodo), frecuencia de capitalización, comisiones, inflación, tabla año a año y gráfico.
- **Hipoteca**: cuota con amortización francesa para tipo fijo, variable o mixto (Euríbor constante o revisado cada 6 o 12 meses), intereses totales, amortizaciones anticipadas (reduciendo plazo o cuota), y cuadro de amortización anual y mensual.
- **Sueldo neto 2026** (territorio común): cotizaciones a la Seguridad Social, retención de IRPF según el algoritmo oficial de la AEAT, y estimación de la declaración de la renta (escala estatal + escala y mínimos de cada comunidad de régimen común, Ceuta, Melilla y La Palma).

Cada simulación se guarda en la URL para poder compartirla.

## Stack

Next.js 16 (App Router, páginas estáticas) · React 19 · TypeScript 6 estricto · Tailwind CSS 4 · Zod 4 · Recharts · Vitest 5 + fast-check · Playwright + axe · ESLint 9 + Prettier · pnpm 12 · Node 26.

## Comandos

| Comando            | Qué hace                                                   |
| ------------------ | ---------------------------------------------------------- |
| `pnpm install`     | Instala dependencias                                       |
| `pnpm dev`         | Servidor de desarrollo en http://localhost:3000            |
| `pnpm build`       | Build de producción                                        |
| `pnpm start`       | Sirve el build de producción                               |
| `pnpm typecheck`   | Comprueba tipos                                            |
| `pnpm lint`        | ESLint                                                     |
| `pnpm format`      | Formatea con Prettier (`format:check` solo comprueba)      |
| `pnpm test`        | Tests unitarios (Vitest)                                   |
| `pnpm e2e:install` | Descarga Chromium para Playwright dentro de `node_modules` |
| `pnpm e2e`         | Tests E2E y de accesibilidad (axe, WCAG 2.2 AA)            |
| `pnpm check`       | typecheck + lint + format:check + test                     |

## Estructura

```
src/
  app/                          # rutas de Next.js (páginas, sitemap, robots)
  components/                   # componentes compartidos (layout, formularios accesibles)
  lib/                          # utilidades: dinero, formato, parseo de números, estado en la URL
  features/<feature>/domain/    # lógica pura + tests (sin React ni Next)
  features/<feature>/ui/        # componentes de la calculadora
  features/net-salary/domain/params/<año>/   # parámetros fiscales versionados, con su fuente
e2e/                            # tests Playwright
docs/                           # especificación y decisiones de arquitectura (ADR)
```

## Parámetros fiscales

No hay valores normativos en el código de cálculo: están en `src/features/net-salary/domain/params/`, versionados por año y comunidad autónoma, con la fuente oficial (BOE, AEAT, Ministerio de Hacienda, boletines autonómicos) y el artículo citados junto a cada valor. Un test comprueba que las escalas copiadas sean coherentes.

**Añadir una comunidad autónoma**: crear `params/<año>/regions/<comunidad>.ts` con su escala y mínimos (citando la fuente) y registrarla en `REGIONAL` dentro de `params/index.ts`.

**Añadir un año**: copiar la carpeta del año anterior, actualizar cada valor contra la fuente oficial del nuevo año y registrarlo en `YEARS`.

## Despliegue

Pensado para Vercel. Define `NEXT_PUBLIC_SITE_URL` con el dominio público (ver `.env.example`) para que las URL canónicas, `sitemap.xml` y `robots.txt` sean correctas.

## Aviso

Los resultados son orientativos y no constituyen asesoramiento financiero ni fiscal.
