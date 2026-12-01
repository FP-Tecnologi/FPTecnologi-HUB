import Equipos from '@/components/Equipos';
import { meta } from '@/lib/seo';
import { getPagina } from '@/lib/cms';

export const metadata = meta('Equipos Quamtu con Nro. de Parte — Perú Compras', 'Computadoras de escritorio y estaciones de trabajo Quamtu con su Nro. de Parte o Código Único de Identificación. Cotiza por WhatsApp.', '/equipos');

export default async function Page() {
  return <Equipos banner={(await getPagina('equipos')).banner} />;
}
