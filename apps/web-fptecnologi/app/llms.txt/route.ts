/*
 * /llms.txt (GEO): resumen del sitio para asistentes de IA, con la lista de artículos del blog al día.
 * La parte fija se edita aquí; los artículos salen del blog (dashboard → Blogs).
 */
import { getArticulos } from '@/lib/blog';

// Se regenera cada 5 minutos como mucho.
export const revalidate = 300;

const BASE = `# FPTecnologi & System

> FPTecnologi & System es una empresa peruana de equipamiento TI y soluciones tecnológicas para empresas: seguridad, videoconferencia, servidores, data centers, cloud y más. Es distribuidor autorizado de las principales marcas y ofrece tienda B2B con stock, servicios a medida, alquiler de equipos y soporte.

Sitio: https://fptecnologi.com · Idioma: español (Perú) · Ubicación: Breña, Lima, Perú · Cobertura: nacional

## Secciones principales

- [Servicios](https://fptecnologi.com/servicios): seguridad, videoconferencia, cloud y data centers, diseñados e implementados a medida.
- [Tienda B2B](https://fptecnologi.com/tienda): monitores, laptops, servidores y más, con stock y distribución autorizada.
- [Marcas](https://fptecnologi.com/marcas): marcas con las que trabaja.
- [Proyectos](https://fptecnologi.com/proyectos): casos y trabajos realizados.
- [Alquiler de equipos](https://fptecnologi.com/alquiler-equipos): laptops, PCs, monitores y servidores en alquiler.
- [Cotizador](https://fptecnologi.com/cotizador): solicita una cotización.
- [Blog](https://fptecnologi.com/blog): artículos sobre tecnología para empresas.

## Empresa

- [Nosotros](https://fptecnologi.com/nosotros) · [Compliance](https://fptecnologi.com/compliance) · [Contacto](https://fptecnologi.com/contacto)
- [Tickets de soporte](https://fptecnologi.com/tickets)
- [Libro de Reclamaciones](https://fptecnologi.com/libro-de-reclamaciones): conforme a la Ley 29571.

## Notas

- Varios productos y servicios se atienden por cotización.
`;

export async function GET() {
  const articulos = await getArticulos();
  const blog = articulos.length
    ? `## Artículos del blog\n\n${articulos.map((a) => `- [${a.titulo}](https://fptecnologi.com/blog/${a.slug}): ${a.resumen}`).join('\n')}\n\n`
    : '';
  const texto = BASE.includes('## Notas') ? BASE.replace('## Notas', `${blog}## Notas`) : `${BASE}\n${blog}`;
  return new Response(texto, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
