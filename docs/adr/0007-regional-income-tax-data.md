# 0007 – Datos autonómicos del IRPF para todas las comunidades

- **Estado**: Aceptado
- **Fecha**: 2026-12-23

## Contexto

La estimación de la declaración solo tenía los datos de Madrid (ADR 0005). Para el resto de comunidades hacen falta la escala autonómica y, si la comunidad los modifica, los mínimos personales y familiares aplicables en 2026. La retención en nómina no cambia entre comunidades de régimen común, salvo en Ceuta y Melilla.

No existe todavía un documento oficial que recoja las escalas de 2026 de todas las comunidades: el Manual práctico de Renta de la AEAT para 2026 se publica en 2027.

## Decisión

1. **Fuente de los datos**:
   - Las escalas y mínimos vigentes en 2025 se toman del _Manual práctico de Renta 2025_ de la AEAT (parte 1, capítulos 14 y 15), que transcribe cada ley autonómica con su artículo.
   - Que sigan vigentes en 2026 se apoya en _Tributación autonómica. Medidas 2026_ del Ministerio de Hacienda. Según el capítulo I, solo Extremadura y la Comunitat Valenciana cambian la escala en 2026. Según el capítulo II, en IRPF el resto solo cambia deducciones; Aragón, Murcia y Castilla y León no aprueban ninguna medida nueva.
   - Las escalas de 2026 de Extremadura (Ley 2/2026) y la Comunitat Valenciana (Ley 5/2026) se toman del capítulo II de ese documento.
2. **Si dos fuentes no coinciden, manda la norma**. En Illes Balears, el manual de la AEAT indica un mínimo general del contribuyente de 6.105 €. Pero el art. 2 del Decreto Legislativo 1/2014 (BOE consolidado a 13-06-2026) solo sube un 10 % los incrementos por edad, el 2.º y siguientes descendientes, los ascendientes y la discapacidad. Se aplica la norma, y lo confirma el capítulo I de _Medidas 2026_.
3. **La Rioja** solo modifica el mínimo por discapacidad de descendientes (art. 31 bis Ley 10/2017). Para ello se añade un importe opcional `descendantDisability` en los mínimos.
4. **Ceuta y Melilla** no tienen competencias en el IRPF. Sus residentes aplican la escala del art. 65 LIRPF (D.A. 32.ª LIRPF) con los mínimos estatales. Si además trabajan allí (art. 68.4.3.º.a), se aplican:
   - En la declaración, la deducción del 60 % de la suma de las cuotas íntegras estatal y autonómica (art. 68.4.1.º). Al ser el salario la única renta, se aplica sobre toda la cuota. La deducción de la D.A. 61.ª se aplica después, sobre la cuota líquida.
   - En la retención, la cuota multiplicada por 0,40 y un tipo mínimo del 0,80 % en contratos de menos de un año (arts. 80.2 y 86.2 RIRPF, rama CEUMELI del algoritmo de la AEAT).
5. **La Palma**: la D.A. 57.ª LIRPF (redacción del RDL 23/2026, texto consolidado del BOE) extiende la deducción del art. 68.4.1.º a los residentes en la isla en 2022-2026, con la escala y los mínimos de Canarias. En la retención se aplica lo mismo que en Ceuta y Melilla, pero en 2026 solo a los rendimientos pagados desde la entrada en vigor del RDL 23/2026 (10-09-2026), regularizando en los primeros pagos desde entonces. La calculadora muestra el tipo reducido y avisa de que las nóminas anteriores llevaron el tipo normal. La fecha está en los parámetros (`laPalmaFrom`) y la aplicabilidad de la deducción por año (`laPalmaDeduction`).
6. Un test comprueba que cada escala es coherente (cada cuota acumulada cuadra con los tramos) y que cada mínimo autonómico está dentro del ±10 % del estatal (art. 46.1.a Ley 22/2009).

## Consecuencias

- Las 15 comunidades de régimen común, Ceuta, Melilla y La Palma tienen estimación de la declaración. Sigue sin incluir deducciones autonómicas.
- Quedan fuera:
  - Los residentes en Ceuta o Melilla que trabajan fuera pero llevan tres años de residencia y tienen allí un tercio de su patrimonio (art. 68.4.1.º.b).
  - La retención exacta de 2026 en La Palma, que depende de lo ya retenido antes del 10 de septiembre (regularización del art. 87 RIRPF).
  - Los regímenes forales.
- Cuando la AEAT publique el manual de Renta 2026, hay que contrastar con él los valores de 2026.
