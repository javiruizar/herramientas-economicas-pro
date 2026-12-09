# 0006 – Páginas estáticas, estado en la URL y gráficos

- **Estado**: Aceptado
- **Fecha**: 2026-12-09

## Contexto

No hay backend. Las simulaciones deben poder compartirse con un enlace y las páginas deben ser rápidas.

## Decisión

- Todas las rutas se **prerenderizan como estáticas**. El HTML incluye la calculadora con los valores por defecto (`<Suspense fallback>`); en el cliente, `useSearchParams` lee la URL y monta la calculadora con esos valores.
- El estado del formulario guarda el texto tal cual lo escribe el usuario (admite "2,75" o "200.000"); Zod lo valida y convierte. Mientras es válido, la URL se actualiza con `history.replaceState` (sin añadir entradas al historial).
- Los inputs numéricos son `type="text"` con `inputMode="decimal"`: `type="number"` no acepta la coma decimal de forma coherente entre navegadores.
- Gráficos con **Recharts** (componentes React, compatible con React 19). Cada gráfico tiene descripción accesible y sus datos completos en una tabla.
- No se usa React Hook Form ni shadcn/ui: los formularios son pequeños y los componentes propios cubren la accesibilidad necesaria (verificada con axe).

## Consecuencias

- Hosting estático o Vercel sin funciones de servidor.
- Al cargar un enlace compartido se ve un instante con los valores por defecto antes de aplicar los de la URL.
