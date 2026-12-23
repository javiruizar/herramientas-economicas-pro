# 0005 – Alcance de la calculadora de sueldo neto

- **Estado**: Aceptado. El punto 3 queda ampliado por el ADR 0007 (todas las comunidades de régimen común, y Ceuta y Melilla). La regularización por cambio de sueldo entra en el alcance (2026-12-23).
- **Fecha**: 2026-12-09

## Contexto

El proyecto de aprendizaje dejó pendientes tres decisiones: qué calcula la herramienta (retención o cuota), el año fiscal inicial y cómo tratar las comunidades sin datos.

**Retención**: lo que la empresa descuenta en cada nómina a cuenta del IRPF. La AEAT publica cada año el algoritmo oficial: escala de retención propia (19 %–47 %), mínimos estatales, límites excluyentes (art. 81 RIRPF), límite del 43 % (art. 85.3) y tipo mínimo del 2 % en contratos de menos de un año. **No depende de la comunidad autónoma.**

**Cuota**: lo que realmente se paga por el año en la declaración: escala estatal (art. 63 LIRPF) + escala autonómica, con mínimos autonómicos y deducciones. La diferencia con las retenciones es el resultado de la declaración.

## Decisión

1. Se calculan **las dos**. El neto mensual (lo que el usuario busca) usa la retención; aparte se muestra una estimación de la declaración (declaración individual, el salario como única renta, con la deducción de la D.A. 61ª LIRPF y sin deducciones autonómicas).
2. Año fiscal inicial: **2026**, con el algoritmo de la AEAT aplicable desde el 10 de septiembre de 2026 y la Orden PJC/297/2026 de cotización.
3. Comunidad inicial: **Madrid** (texto refundido de tributos cedidos, consolidado a 10-07-2026). El resto de comunidades de régimen común se pueden seleccionar: calculan la retención (que es común) y avisan de que la estimación de la declaración aún no está disponible. País Vasco y Navarra aparecen deshabilitadas.

### Simplificaciones

- Base de cotización = bruto / 12 con tope máximo; sin base mínima de grupo (solo afectaría a contratos parciales). Cotización de solidaridad sobre bruto / 12.
- Coste empresa sin AT/EP (depende de la actividad).
- Desempleo temporal al 1,60 % para cualquier contrato temporal (algunas modalidades, como los formativos o de sustitución, cotizan al 1,55 %).
- Retención: sin regularizaciones (salvo la de cambio de sueldo, añadida el 2026-12-23 según el apartado «Regularización» del algoritmo de la AEAT, causa 1), pensiones compensatorias, anualidades, movilidad geográfica, préstamos de vivienda ni Ceuta/Melilla/La Palma (después añadidos por el ADR 0007).
- Si el salario está por debajo del límite excluyente, la retención es 0 aunque el contrato sea de menos de un año.

## Consecuencias

- Los casos de prueba se han calculado a mano con el algoritmo oficial y están documentados en los tests; **pendiente** contrastarlos con el servicio de cálculo de retenciones de la AEAT.
- Añadir una comunidad es añadir un archivo de datos y registrarlo (ver README).
