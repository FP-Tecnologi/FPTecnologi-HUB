import Catalogo from '@/components/Catalogo';
import { Cierre } from '@/components/Secciones';
import { meta } from '@/lib/seo';

export const metadata = meta('Catálogo de equipos — Quamtu', 'Computadoras de escritorio y estaciones de trabajo Quamtu disponibles, con su número de parte y ficha técnica.', '/catalogo');

export default function Page() {
  return (
    <main id="contenido" className="pt-16">
      <Catalogo />
      <Cierre />
    </main>
  );
}
