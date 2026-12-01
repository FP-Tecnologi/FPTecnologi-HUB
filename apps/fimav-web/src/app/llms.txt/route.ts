/*
 * /llms.txt (GEO): resumen del sitio para asistentes de IA, con la lista de artículos del blog al día.
 * La parte fija se edita aquí; los artículos salen del blog (dashboard → Blogs).
 */
import { getArticulos } from '@/lib/blog';

export const revalidate = 300;

const BASE = `# Fimav Perú

> Fimav Perú E.I.R.L. es una organización comercial peruana especializada en bienes y servicios tecnológicos para empresas y entidades del Estado: equipos de cómputo, impresión, networking, servidores, aire acondicionado, consumibles, software y más. Atiende ventas y postventa a través de Perú Compras.

Sitio: https://fimavperu.com · Idioma: español (Perú) · Ubicación: Breña, Lima, Perú · Cobertura: nacional

## Catálogo

- [Catálogo completo](https://fimavperu.com/catalogo): 12 categorías de productos tecnológicos y de oficina.
- [Desktops y notebooks](https://fimavperu.com/catalogo/escritorios-notebooks) · [Impresoras](https://fimavperu.com/catalogo/impresoras) · [Servidores](https://fimavperu.com/catalogo/servidores) · [Networking](https://fimavperu.com/catalogo/networking) · [Aire acondicionado](https://fimavperu.com/catalogo/aire-acondicionado)

## Empresa

- [Nosotros](https://fimavperu.com/nosotros): misión, visión y por qué escogernos.
- [Perú Compras](https://fimavperu.com/peru-compras): cómo atendemos al sector Estado.
- [Contacto](https://fimavperu.com/contacto) y [Cotizar](https://fimavperu.com/cotizar).
- [Libro de Reclamaciones](https://fimavperu.com/libro-de-reclamaciones): conforme a la Ley 29571.

## Notas

- Los productos se venden por cotización; la web no publica precios.
- Marcas con las que trabaja: Lenovo, HP, Dell, LG, Samsung, Epson, Lexmark, Daikin, HPE.
`;

export async function GET() {
  const articulos = await getArticulos();
  const blog = articulos.length
    ? `## Artículos del blog\n\n${articulos.map((a) => `- [${a.titulo}](https://fimavperu.com/blog/${a.slug}): ${a.resumen}`).join('\n')}\n\n`
    : '';
  const texto = BASE.includes('## Notas') ? BASE.replace('## Notas', `${blog}## Notas`) : `${BASE}\n${blog}`;
  return new Response(texto, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
