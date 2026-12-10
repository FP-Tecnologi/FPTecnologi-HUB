import { notFound } from "next/navigation";
import JsonLd from "@/components/JsonLd";
import { Portada, Seccion } from "@/components/ui";
import { getEmpresa } from "@/lib/cms";
import { LEGAL, LEGAL_SLUGS, parrafosDe, rellenar, type LegalSlug } from "@/lib/legal";
import { getProveedor } from "@/lib/proveedor";
import { meta, migas } from "@/lib/seo";

export const generateStaticParams = () => LEGAL_SLUGS.map((slug) => ({ slug }));
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = LEGAL[slug as LegalSlug];
  return d ? meta(d.titulo, `${d.titulo} de Company IMC E.I.R.L.`, `/legal/${slug}/`) : {};
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = LEGAL[slug as LegalSlug];
  if (!d) notFound();
  const [p, e] = await Promise.all([getProveedor(), getEmpresa()]);
  const titular = `${p.razonSocial}${p.ruc ? `, con RUC N.° ${p.ruc}` : ""}${p.direccion ? `, con domicilio en ${p.direccion}` : ""}`;
  const contacto = `al correo ${p.email} o al teléfono ${e.telefono}`;
  return (
    <>
      <JsonLd datos={migas(d.titulo, `/legal/${slug}/`)} />
      <Portada etiqueta="Legales" a={d.titulo.split(" ").slice(0, -1).join(" ")} b={d.titulo.split(" ").at(-1)!} texto={`${d.titulo} de Company IMC E.I.R.L.`} />
      <Seccion className="bg-white">
        <div className="mx-auto max-w-3xl space-y-4 leading-relaxed">
          {parrafosDe(rellenar(d.texto, titular, contacto)).map((t, i) =>
            t.startsWith("## ") ? <h2 key={i} className="pt-4 text-xl font-extrabold text-tinta">{t.slice(3)}</h2> : <p key={i}>{t}</p>,
          )}
        </div>
      </Seccion>
    </>
  );
}
