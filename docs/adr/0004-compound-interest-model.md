# 0004 – Modelo de cálculo del interés compuesto

- **Estado**: Aceptado
- **Fecha**: 2026-12-09

## Contexto

La frecuencia de aportación (mensual o anual) y la de capitalización (anual a diaria) son independientes. Si se aporta cada mes pero se capitaliza cada año, los bancos aplicarían interés simple dentro del año.

## Decisión

Se simula periodo a periodo con la frecuencia de aportación `p`, usando el **tipo equivalente** `(1 + r/m)^(m/p) − 1`. Así la rentabilidad efectiva anual (TAE) coincide siempre con la de la capitalización elegida. La comisión anual se aplica como factor `(1 − comisión)^(1/p)` en cada periodo, y el valor real divide entre `(1 + inflación)^año`.

## Consecuencias

- Cuando la capitalización es menos frecuente que las aportaciones, el resultado difiere en céntimos del interés simple intraperiodo. Es la simplificación habitual en simuladores y se documenta en la web.
- Las propiedades `saldo = aportado + intereses − comisiones` y monotonía respecto al tipo están cubiertas con fast-check.
