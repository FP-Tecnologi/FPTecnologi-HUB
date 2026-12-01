import { getPagina } from '@/lib/cms';
import { meta } from '@/lib/seo';
import { Banner, Cierre, Configuraciones, Energia, Pasos } from '@/components/Secciones';

export const metadata = meta('Configuraciones de equipos — Quamtu', 'Procesadores Intel y AMD, memoria DDR5, SSD, video NVIDIA RTX y fuentes 80 Plus: configura tu equipo Quamtu completo y pide tu cotización.', '/configuraciones');

export default async function Page() {
  return (
    <main id="contenido">
      <Banner b={(await getPagina('configuraciones')).banner} fondo="/brand/datacenter.webp" />
      <Configuraciones />
      <Energia />
      <Pasos />
      <Cierre />
    </main>
  );
}
