import { notFound } from 'next/navigation';
import { LEGAL, LEGAL_SLUGS, parrafosDe, rellenar, type LegalSlug } from '@/lib/legal';
import { getProveedor } from '@/lib/proveedor';
import { WHATSAPP } from '@/lib/contacto';

export const dynamicParams = false;
export const generateStaticParams = () => LEGAL_SLUGS.map((slug) => ({ slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const d = LEGAL[(await params).slug as LegalSlug];
  return d ? { title: `${d.titulo} — Quamtu`, description: `${d.titulo} de Quamtu.`, alternates: { canonical: `/legal/${(await params).slug}` } } : {};
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const d = LEGAL[(await params).slug as LegalSlug];
  if (!d) notFound();
  const p = await getProveedor();
  const titular = `${p.razonSocial ?? p.nombreComercial}${p.ruc ? `, con RUC N.° ${p.ruc}` : ''}, con domicilio en ${p.direccion}`;
  const tel = `+${WHATSAPP.slice(0, 2)} ${WHATSAPP.slice(2, 5)} ${WHATSAPP.slice(5, 8)} ${WHATSAPP.slice(8)}`;
  const contacto = p.email ? `al correo ${p.email} o por WhatsApp al ${tel}` : `por WhatsApp al ${tel}`;
  return (
    <main id="contenido" className="mx-auto max-w-3xl px-4 pb-24 pt-24 sm:px-5 sm:pt-28">
      <h1 className="font-display text-3xl font-bold sm:text-4xl md:text-5xl">{d.titulo}</h1>
      <div className="mt-8 space-y-4 leading-relaxed text-slate-300">
        {parrafosDe(rellenar(d.texto, titular, contacto)).map((t, i) =>
          t.startsWith('## ') ? <h2 key={i} className="pt-4 font-display text-xl font-bold">{t.slice(3)}</h2> : <p key={i}>{t}</p>,
        )}
      </div>
    </main>
  );
}
