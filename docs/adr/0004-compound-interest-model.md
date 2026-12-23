# 0004 – Modelo de cálculo del interés compuesto

- **Estado**: Aceptado
- **Fecha**: 2026-12-09 (revisado el 2026-12-23)

## Contexto

La frecuencia de aportación (mensual o anual) y la de capitalización (anual a diaria) son independientes. Si se aporta cada mes pero se capitaliza cada año, los bancos aplicarían interés simple dentro del año.

## Decisión

Se simula **mes a mes** usando el **tipo mensual equivalente** `(1 + r/m)^(m/12) − 1`. Así la rentabilidad efectiva anual (TAE) coincide siempre con la de la capitalización elegida y el plazo puede ser cualquier número de meses. Las aportaciones anuales se hacen el primer mes de cada año de inversión («al inicio») o el último («al final»); si el plazo acaba a mitad de un año, ese año solo lleva la aportación del inicio. La comisión anual se aplica como factor `(1 − comisión)^(1/12)` cada mes, y el valor real divide entre `(1 + inflación)^(meses/12)`.

Revisión del 2026-12-23: antes se simulaba por periodo de aportación `p` (`(1 + r/m)^(m/p) − 1`), lo que solo admitía años enteros. Con años enteros el capital final es el mismo; con aportación anual y comisiones cambia algo el reparto entre intereses brutos y comisiones, porque la comisión se cobra cada mes.

## Consecuencias

- Cuando la capitalización es menos frecuente que las aportaciones, el resultado difiere en céntimos del interés simple intraperiodo. Es la simplificación habitual en simuladores y se documenta en la web.
- Las propiedades `saldo = aportado + intereses − comisiones` y monotonía respecto al tipo están cubiertas con fast-check.
