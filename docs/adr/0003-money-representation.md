# 0003 – Representación de importes y redondeo

- **Estado**: Aceptado
- **Fecha**: 2026-12-09

## Contexto

Los importes en coma flotante binaria (`number`) no representan exactamente todos los decimales (`0.1 + 0.2 !== 0.3`). Hay que decidir si eso justifica enteros en céntimos o una librería decimal.

## Opciones consideradas

1. **Enteros en céntimos**: exactos en sumas, pero las operaciones de las calculadoras son multiplicaciones por tipos, potencias y divisiones (interés compuesto, cuota francesa, porcentajes), que vuelven a producir decimales y obligan a redondear en cada paso, alejándose de las fórmulas.
2. **Librería decimal (decimal.js, big.js)**: precisión arbitraria, pero añade peso al bundle y verbosidad a todo el dominio, sin una ganancia visible: los resultados son estimaciones mostradas a dos decimales.
3. **`number` con redondeo explícito solo donde la norma lo exige**.

## Decisión

Se usa **`number` en euros** con precisión completa en los cálculos. Se redondea únicamente:

- donde la normativa lo indica: el algoritmo de la AEAT usa `REDONDEAR1` (al céntimo, 0,005 → 0,01) y `TRUNCAR` (tipo de retención a dos decimales), implementados en `src/lib/money.ts` con una tolerancia para absorber el ruido binario;
- al mostrar los resultados (`Intl.NumberFormat`).

Las escalas de gravamen se modelan como las tablas legales (desde / cuota acumulada / tipo) para reproducir al céntimo las cuotas publicadas, que ya vienen redondeadas.

## Consecuencias

- El dominio es legible y fiel a las fórmulas; los tests comparan con `toBeCloseTo`.
- Un double tiene ~15 cifras significativas: sobra para importes de hasta cientos de millones con céntimos.
- Si algún día se calculan liquidaciones exactas (no estimaciones), habrá que revisar esta decisión.
