import ConsultaGarantia from '@/components/ConsultaGarantia';
import { meta } from '@/lib/seo';

export const metadata = meta('Consulta tu garantía — Quamtu', 'Consulta el estado y el tiempo restante de la garantía de tu equipo Quamtu con su número de serie.', '/garantia');

export default function Page() {
  return (
    <main id="contenido" className="mx-auto max-w-2xl px-5 pb-24 pt-28">
      <h1 className="titulo-b font-display text-3xl font-bold sm:text-4xl">Consulta tu <span className="titulo-neon">garantía</span></h1>
      <p className="mt-3 text-lg">Ingresa el número de serie de tu equipo y el DNI, RUC o CE de la compra.</p>
      <ConsultaGarantia />
    </main>
  );
}
