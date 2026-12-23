import { z } from "zod";
import { zNumber } from "@/lib/number-input";
import { AVAILABLE_YEARS, REGION_CODES } from "./params";
import { CONTRACT_TYPES, DISABILITY_DEGREES, type NetSalaryInput } from "./types";

const disability = z.enum(DISABILITY_DEGREES);
const age = zNumber((n) =>
  n.int("Edad en años enteros").min(0, "Edad no válida").max(120, "Edad no válida"),
);

export const childSchema = z.object({
  age,
  disability,
  reducedMobility: z.boolean(),
  shared: z.boolean(),
});

export const ascendantSchema = z.object({
  age,
  disability,
  reducedMobility: z.boolean(),
  cohabitants: zNumber((n) => n.int().min(1, "Mínimo 1").max(9, "Máximo 9")),
});

const salaryChangeSchema = z.discriminatedUnion("enabled", [
  z.object({ enabled: z.literal(false) }),
  z.object({
    enabled: z.literal(true),
    previousGrossAnnual: zNumber((n) =>
      n.positive("Introduce el salario anterior").max(1e8, "Importe demasiado alto"),
    ),
    fromMonth: z
      .string()
      .regex(/^(?:[2-9]|1[0-2])$/, "Elige el mes")
      .transform(Number),
    backdated: z.boolean(),
  }),
]);

export const netSalaryFormSchema = z
  .object({
    year: zNumber((n) => n.refine((y) => AVAILABLE_YEARS.includes(y), "Año fiscal no disponible")),
    region: z.enum(REGION_CODES),
    grossAnnual: zNumber((n) =>
      n.positive("Introduce un salario mayor que 0").max(1e8, "Importe demasiado alto"),
    ),
    payments: zNumber().pipe(z.union([z.literal(12), z.literal(14)])),
    age: zNumber((n) =>
      n.int("Edad en años enteros").min(16, "Edad mínima 16 años").max(100, "Edad no válida"),
    ),
    contractType: z.enum(CONTRACT_TYPES),
    familySituation: zNumber().pipe(z.union([z.literal(1), z.literal(2), z.literal(3)])),
    children: z.array(childSchema).max(16, "Máximo 16 descendientes"),
    ascendants: z.array(ascendantSchema).max(6, "Máximo 6 ascendientes"),
    disability,
    reducedMobility: z.boolean(),
    worksInCeutaMelilla: z.boolean(),
    worksInLaPalma: z.boolean(),
    salaryChange: salaryChangeSchema,
  })
  .superRefine((value, ctx) => {
    if (value.familySituation === 1 && value.children.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["familySituation"],
        message: "La situación 1 exige tener al menos un hijo a cargo",
      });
    }
    if (value.region === "navarra" || value.region === "pais-vasco") {
      ctx.addIssue({
        code: "custom",
        path: ["region"],
        message:
          "País Vasco y Navarra tienen régimen foral propio y quedan fuera de esta calculadora",
      });
    }
  });

export type NetSalaryForm = z.infer<typeof netSalaryFormSchema>;

export const NET_SALARY_DEFAULTS: NetSalaryForm = {
  year: AVAILABLE_YEARS[0] ?? 2026,
  region: "madrid",
  grossAnnual: 30_000,
  payments: 14,
  age: 35,
  contractType: "indefinite",
  familySituation: 3,
  children: [],
  ascendants: [],
  disability: "none",
  reducedMobility: false,
  worksInCeutaMelilla: true,
  worksInLaPalma: false,
  salaryChange: { enabled: false },
};

export function toDomainInput(form: NetSalaryForm): NetSalaryInput {
  const { salaryChange, ...rest } = form;
  return {
    ...rest,
    salaryChange: salaryChange.enabled
      ? {
          previousGrossAnnual: salaryChange.previousGrossAnnual,
          fromMonth: salaryChange.fromMonth,
          backdated: salaryChange.backdated,
        }
      : null,
  };
}
