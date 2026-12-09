# Architecture Decision Records (ADR)

Un ADR es una nota corta que deja constancia de **una** decisión técnica importante: qué problema había, qué opciones se valoraron, cuál se eligió y qué consecuencias tiene. Sirve para que dentro de seis meses se entienda por qué el código es como es, sin depender de la memoria de nadie.

## Cuándo escribir uno

Cuando la decisión es difícil de revertir, afecta a varias partes del código o alguien podría preguntar "¿por qué no se hizo de la otra forma?". Ejemplos de este proyecto: cómo se representa el dinero, qué librería de gráficos se usa, si se adopta shadcn/ui.

## Convenciones

- Un archivo por decisión: `NNNN-titulo-en-kebab-case.md`, numerado desde `0001`.
- Un ADR aceptado no se reescribe. Si la decisión cambia, se crea otro que lo sustituye y se marca el antiguo como "Sustituido por NNNN".
- Se escriben en español.

## Plantilla

```markdown
# NNNN – Título de la decisión

- **Estado**: Propuesto | Aceptado | Sustituido por NNNN
- **Fecha**: AAAA-MM-DD

## Contexto

Qué problema hay y qué restricciones condicionan la solución.

## Opciones consideradas

1. Opción A: ventajas e inconvenientes.
2. Opción B: ventajas e inconvenientes.

## Decisión

Qué se ha elegido y por qué.

## Consecuencias

Qué se gana, qué se pierde y qué habrá que vigilar.
```
