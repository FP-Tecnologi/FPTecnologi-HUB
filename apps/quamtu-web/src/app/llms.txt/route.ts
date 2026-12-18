/*
 * /llms.txt (GEO): resumen del sitio para asistentes de IA, con la lista de artículos del blog al día.
 * La parte fija se edita aquí; los artículos salen del blog (dashboard → Blogs).
 */
import { getArticulos } from '@/lib/blog';

// Web estática: se genera al compilar, con los artículos de ese momento.
export const dynamic = 'force-static';

const BASE = `# Quamtu

> Quamtu ofrece equipos de cómputo y estaciones de trabajo a medida en Perú, con cotización para empresas e instituciones.

Sitio: https://quamtu.com · Idioma: español (Perú) · Cobertura: Perú

## Páginas principales

- [Catálogo](https://quamtu.com/catalogo): computadoras y estaciones de trabajo con su Nro. de Parte y ficha técnica.
- [Cotizador](https://quamtu.com/cotizar): arma una cotización de equipos.
- [Tickets de soporte](https://quamtu.com/tickets): soporte técnico, verificación de equipos y reclamos, con seguimiento en línea.
- [Libro de Reclamaciones](https://quamtu.com/libro-de-reclamaciones): conforme a la Ley 29571.

## Notas

- No se publican precios: los equipos se trabajan por cotización o WhatsApp.
`;

export async function GET() {
  const articulos = await getArticulos();
  const blog = articulos.length
    ? `## Artículos del blog\n\n${articulos.map((a) => `- [${a.titulo}](https://quamtu.com/blog/${a.slug}/): ${a.resumen}`).join('\n')}\n\n`
    : '';
  const texto = BASE.includes('## Notas') ? BASE.replace('## Notas', `${blog}## Notas`) : `${BASE}\n${blog}`;
  return new Response(texto, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
