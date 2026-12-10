import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import ConsultaReclamo from "@/components/ConsultaReclamo";
import FormReclamacion from "@/components/FormReclamacion";
import { Portada, Seccion } from "@/components/ui";
import { getEmpresa } from "@/lib/cms";
import { getProveedor } from "@/lib/proveedor";
import { meta, migas } from "@/lib/seo";

export const metadata: Metadata = meta("Libro de Reclamaciones", "Registra un reclamo o una queja a Company IMC conforme a la Ley 29571. Respondemos en un plazo máximo de 15 días hábiles.", "/libro-de-reclamaciones/");

export default async function LibroReclamaciones() {
  const [proveedor, e] = await Promise.all([getProveedor(), getEmpresa()]);
  return (
    <>
      <JsonLd datos={migas("Libro de Reclamaciones", "/libro-de-reclamaciones/")} />
      <div className="print:hidden">
        <Portada etiqueta="Libro de Reclamaciones" a="Registra tu" b="reclamo o queja" texto="Conforme a la Ley 29571, Código de Protección y Defensa del Consumidor. Respondemos en un plazo máximo de 15 días hábiles. Presentar un reclamo no impide acudir a Indecopi." />
      </div>
      <Seccion className="bg-white">
        <div className="mx-auto max-w-4xl">
          <FormReclamacion proveedor={proveedor} contacto={{ telefono: e.telefono, telefonoHref: e.telefonoHref }} />
          <section aria-labelledby="h-consulta" className="mt-16 print:hidden">
            <h2 id="h-consulta" className="titulo text-3xl">Consulta el <b>estado de tu hoja</b></h2>
            <div className="mt-6"><ConsultaReclamo /></div>
          </section>
        </div>
      </Seccion>
    </>
  );
}
