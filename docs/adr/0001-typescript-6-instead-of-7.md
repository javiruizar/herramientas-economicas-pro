# 0001 – TypeScript 6 en lugar de TypeScript 7

- **Estado**: Aceptado
- **Fecha**: 2026-11-17

## Contexto

El stack acordado preveía usar la última versión estable de TypeScript, la 7.0.2. TypeScript 7 es una reescritura nativa del compilador (mucho más rápida); el lenguaje es el mismo que en la 6.

Antes de instalar se comprobaron en el registro npm las `peerDependencies` de las herramientas que dependen de TypeScript:

| Herramienta        | Versión         | TypeScript que acepta     |
| ------------------ | --------------- | ------------------------- |
| typescript-eslint  | 8.72.2 (última) | `>=4.8.4 <6.1.0`          |
| eslint-config-next | 16.4.6          | `>=3.3.1`                 |
| Next.js            | 16.4.6          | sin restricción declarada |
| Vitest             | 5.1.0           | sin restricción declarada |

typescript-eslint, imprescindible para que ESLint analice TypeScript, no admite TypeScript 7 ni tiene versión preliminar que lo haga.

## Opciones consideradas

1. **TypeScript 7.0.2 sin typescript-eslint**: perderíamos las reglas de lint que usan información de tipos. Descartada: el lint es parte de la calidad que queremos aprender.
2. **TypeScript 7.0.2 forzando la instalación**: typescript-eslint funcionaría o no según el caso, sin garantías. Descartada: errores difíciles de diagnosticar para alguien que empieza.
3. **TypeScript 6.0.3**, la última de la serie 6, dentro del rango que admite typescript-eslint.

## Decisión

Se usa **TypeScript 6.0.3**, declarado como `~6.0.3` en `devDependencies`: solo acepta parches (6.0.x). Con `^` se aceptaría la 6.1, que ya queda fuera del rango de typescript-eslint, y además las versiones menores de TypeScript pueden introducir errores de tipos nuevos.

## Consecuencias

- El lenguaje y lo que se aprende no cambian; la compilación es más lenta que con la 7, algo irrelevante en un proyecto de este tamaño.
- TypeScript 6 ya aplica los valores por defecto modernos pensados para la transición a la 7 (`strict` activado, `types: []`, `target` reciente), así que la migración futura debería ser pequeña.
- **Revisar** cuando typescript-eslint publique una versión que acepte TypeScript 7: entonces se crea un ADR que sustituya a este.
