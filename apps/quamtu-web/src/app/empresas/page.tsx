import { getPagina } from '@/lib/cms';
import { meta } from '@/lib/seo';
import { Aliado, Banner, Cierre, Pasos, Respaldo } from '@/components/Secciones';

export const metadata = meta('Quamtu para empresas e instituciones', 'Equipos de cómputo a medida para empresas e instituciones: asesoría con datos técnicos, garantía de continuidad, soporte post-venta y casos de éxito.', '/empresas');

export default async function Page() {
  return (
    <main id="contenido">
      <Banner b={(await getPagina('empresas')).banner} fondo="/brand/respaldo.webp" />
      <Aliado />
      <Respaldo />
      <Pasos />
      <Cierre />
    </main>
  );
}
