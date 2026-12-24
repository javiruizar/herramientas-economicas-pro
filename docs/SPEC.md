# Especificación

Versión productiva del proyecto de aprendizaje `herramientas-economicas`. Recoge los requisitos de su `docs/SPEC.md` y añade la calculadora de hipoteca.

## Producto

Web con herramientas financieras: home y tres calculadoras. Interfaz en español; código, nombres y commits en inglés.

### Calculadora de interés compuesto

- **Entradas**: capital inicial, aportación periódica (mensual o anual), momento de la aportación (inicio/final), rentabilidad anual esperada, frecuencia de capitalización y plazo en años o meses.
- **Salidas**: capital final, total aportado, intereses generados, tabla de evolución año a año y gráfico.
- **Extras (hechos)**: ajuste por inflación (valor real), comisiones anuales y parámetros en la URL para compartir una simulación.

### Calculadora de hipoteca

- **Entradas**: importe del préstamo, plazo, tipo fijo / variable (Euríbor + diferencial) / mixto, años a tipo fijo, revisión del Euríbor (constante, cada 6 o cada 12 meses, con el Euríbor estimado en cada revisión) y amortizaciones anticipadas parciales (opcional: mes, importe y si reducen plazo o cuota).
- **Salidas**: cuota mensual (y cuota del tramo variable en mixtas), intereses totales, total pagado, evolución del tipo y la cuota en cada revisión, gráfico y cuadro de amortización anual desplegable por meses; con amortizaciones anticipadas, intereses ahorrados, cuota final y plazo real.

### Calculadora de sueldo neto (España, territorio común)

- **Entradas**: salario bruto anual, número de pagas (12 o 14), comunidad autónoma, año fiscal, edad, tipo de contrato, situación familiar, hijos (edad, discapacidad y si el mínimo se computa por entero; por defecto, por mitad entre ambos progenitores), ascendientes a cargo (edad, discapacidad, convivencia) y discapacidad del trabajador.
- **Salidas**: desglose de cotizaciones a la Seguridad Social, base para el tipo de retención, mínimo personal y familiar, tipo de retención de IRPF, neto anual, neto por paga, estimación de la cuota anual y resultado de la declaración, coste para la empresa.
- **Parámetros fiscales**: en datos versionados por año y comunidad, con la fuente oficial citada junto a cada valor. Nunca se inventan.
- **Retención vs cuota**: se calculan las dos (ver ADR 0005).
- **Cambio de sueldo durante el año**: casilla opcional (sueldo anterior, mes de la primera nómina con el nuevo y si hay atrasos desde enero) que calcula el tipo regularizado del art. 87 RIRPF y el neto por nómina desde ese mes.
- **Alcance**: año fiscal 2026; escala estatal + escala y mínimos autonómicos de las 15 comunidades de régimen común, y Ceuta, Melilla y La Palma con la reducción del 60 % en la retención y en la cuota (ver ADR 0007). País Vasco y Navarra (régimen foral) quedan fuera y la interfaz lo dice.
- **Aviso legal**: resultados orientativos, no asesoramiento fiscal.

## Requisitos de calidad

Accesible (WCAG 2.2 AA, auditado con axe en E2E), responsive, rápida (páginas estáticas), sin backend: los cálculos son funciones puras.

## Pendiente / ideas

- País Vasco y Navarra (régimen foral: tablas de retención y tarifa propias).
- Deducciones autonómicas y tributación conjunta en la estimación de la declaración.
- Despliegue en Vercel con dominio en Cloudflare, protección de rama y Dependabot/Renovate.
