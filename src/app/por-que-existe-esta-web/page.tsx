import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Prose } from "@/components/ui";
import { TOOLS } from "@/lib/site";

export const metadata: Metadata = {
  title: "Por qué existe esta web",
  description:
    "Por qué hice estas calculadoras: entender la hipoteca, la nómina y el interés compuesto sin depender de hojas de Excel.",
  alternates: { canonical: "/por-que-existe-esta-web" },
};

export default function WhyPage() {
  return (
    <>
      <PageHeader title="Por qué existe esta web" />
      <Prose>
        <p>
          A medida que he ido creciendo, he necesitado entender cómo se calculan muchas cosas que
          afectan a mi dinero: la cuota y los intereses de una hipoteca, el sueldo neto, qué
          significa cada línea de mi nómina y por qué me retienen lo que me retienen, o cuánto
          pueden crecer mis inversiones con el interés compuesto.
        </p>
        <p>
          Casi siempre tenía que buscar y contrastar mucha información y acababa haciéndome mis
          propias hojas de Excel para poder simular mis casos. No encontraba en internet
          herramientas que me dieran la flexibilidad que necesitaba y que, a la vez, tuvieran una
          interfaz rápida, sencilla y clara.
        </p>
        <p>
          Por eso decidí hacer esta web con las herramientas económicas que he ido necesitando. Así
          ya no tengo que usar desde el móvil los Excel que me había hecho, algo muy incómodo, y
          puedo hacer mis simulaciones de forma sencilla.
        </p>
        <p>
          Y ya puestos, la he publicado para que cualquiera pueda aprovechar este trabajo,{" "}
          <strong>de forma totalmente gratuita</strong>.
        </p>

        <h2>Qué puedes hacer aquí</h2>
        <ul>
          {TOOLS.map((tool) => (
            <li key={tool.href}>
              <Link href={tool.href}>{tool.title}</Link>: {tool.description}
            </li>
          ))}
        </ul>
        <p>
          Todos los cálculos se hacen en tu navegador y no se guarda ningún dato. Si quieres saber
          de dónde sale cada número, en <Link href="/metodologia">metodología y fuentes</Link> están
          las fórmulas y la normativa oficial que se aplica.
        </p>
      </Prose>
    </>
  );
}
