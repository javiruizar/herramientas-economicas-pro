# 0002 – ESLint 9 en lugar de ESLint 10

- **Estado**: Aceptado
- **Fecha**: 2026-12-09

## Contexto

La última versión de ESLint es la 10.16. `eslint-config-next` 16.5.1 depende de `eslint-plugin-react` 7.37, `eslint-plugin-jsx-a11y` 6.10 y `eslint-plugin-import` 2.32, cuyas `peerDependencies` solo aceptan ESLint hasta la 9 (`pnpm peers check` lo marca como incompatible).

## Opciones consideradas

1. **ESLint 10 ignorando el aviso**: los plugins podrían fallar en ejecución por APIs retiradas en ESLint 10.
2. **Prescindir de `eslint-config-next`**: perderíamos las reglas de Next, React Hooks y accesibilidad.
3. **ESLint 9.39**, la última de la serie 9, compatible con todo.

## Decisión

Se usa **ESLint `^9`** con la configuración plana (`eslint.config.mjs`).

## Consecuencias

- Sin avisos de dependencias; las reglas de Next, React y jsx-a11y funcionan.
- **Revisar** cuando `eslint-config-next` declare soporte para ESLint 10.
