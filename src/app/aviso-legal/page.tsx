import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader, Prose } from "@/components/ui";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Aviso legal",
  description: "Condiciones de uso de las calculadoras y limitación de responsabilidad.",
  alternates: { canonical: "/aviso-legal" },
};

export default function LegalNoticePage() {
  return (
    <>
      <PageHeader title="Aviso legal" />
      <Prose>
        <h2>Carácter orientativo</h2>
        <p>
          Las herramientas de {SITE_NAME} ofrecen <strong>estimaciones orientativas</strong> con
          fines informativos y educativos. No constituyen asesoramiento financiero, fiscal, laboral
          ni jurídico, ni sustituyen a la nómina, a los simuladores oficiales de la Agencia
          Tributaria o de la Seguridad Social, a una oferta vinculante de una entidad financiera ni
          al consejo de un profesional.
        </p>
        <p>
          Los cálculos se basan en la normativa publicada en fuentes oficiales y en las
          simplificaciones descritas en <Link href="/metodologia">metodología y fuentes</Link>. Tu
          situación real puede incluir circunstancias que las herramientas no contemplan.
        </p>

        <h2>Alcance de la calculadora de sueldo neto</h2>
        <p>
          Se aplica al territorio fiscal común. <strong>País Vasco y Navarra</strong> tienen régimen
          foral propio y quedan fuera de su alcance.
        </p>

        <h2>Responsabilidad</h2>
        <p>
          Aunque se procura que la información sea exacta y esté actualizada, no se garantiza la
          ausencia de errores ni se asume responsabilidad por las decisiones tomadas a partir de los
          resultados. Comprueba siempre los datos importantes con las fuentes oficiales o con un
          profesional.
        </p>

        <h2>Privacidad</h2>
        <p>
          Los cálculos se hacen íntegramente en tu navegador. Los datos que introduces no se envían
          a ningún servidor ni se almacenan; solo aparecen en la dirección de la página para que
          puedas compartir la simulación si lo deseas.
        </p>
      </Prose>
    </>
  );
}
