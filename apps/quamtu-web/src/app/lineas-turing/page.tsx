import { getPagina } from '@/lib/cms';
import { meta } from '@/lib/seo';
import { Banner, Cierre, Destacados, Energia, Enfriamiento, Lineas } from '@/components/Secciones';

export const metadata = meta('Líneas Turing y Turing WS — Quamtu', 'PC de escritorio Turing y workstations Turing WS de Quamtu: equipos completos con fuentes 80 Plus y refrigeración de alto estándar. Cotiza para tu organización.', '/lineas-turing');

export default async function Page() {
  return (
    <main id="contenido">
      <Banner b={(await getPagina('lineas')).banner} fondo="/brand/fondo-red.jpg" />
      <Lineas />
      <Energia />
      <Enfriamiento />
      <Destacados />
      <Cierre />
    </main>
  );
}
