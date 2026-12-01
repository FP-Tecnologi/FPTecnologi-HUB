/*
 * /llms.txt (GEO): resumen del sitio para asistentes de IA, con la lista de artículos del blog al día.
 * La parte fija se edita aquí; los artículos salen del blog (dashboard → Blogs).
 */
import { getArticulos } from "@/lib/blog";

export const revalidate = 300;

const BASE = `# Company IMC E.I.R.L.

> Company IMC E.I.R.L. es una empresa peruana de soluciones tecnológicas para empresas e instituciones: venta de equipos de cómputo, impresión, networking, servidores y software, e implementación de proyectos de cableado estructurado y centrales telefónicas. Atiende también al sector público a través de Perú Compras.

Sitio: https://companyimc.com · Idioma: español (Perú) · Ubicación: Pueblo Libre, Lima, Perú · Contacto: ventas@companyimc.com · Teléfono y WhatsApp: +51 984 262 805

## Páginas principales

- [Servicios](https://companyimc.com/servicios/): cómputo, impresión, networking, servidores y software.
- [Productos](https://companyimc.com/productos/): computadoras, monitores, impresoras y proyectores de las principales marcas.
- [Perú Compras](https://companyimc.com/peru-compras/): atención a entidades del Estado.
- [Nosotros](https://companyimc.com/nosotros/): quiénes somos y proyectos (cableado estructurado y centrales telefónicas).
- [Contacto](https://companyimc.com/contacto/): teléfono, WhatsApp, correo y dirección. Horario: lunes a viernes, 8:30 a. m. a 6:30 p. m.
- [Blog](https://companyimc.com/blog/): guías sobre tecnología para empresas.

## Notas

- Los equipos y proyectos se trabajan por cotización; la web no publica precios.
`;

export async function GET() {
  const articulos = await getArticulos();
  const blog = articulos.length
    ? `## Artículos del blog\n\n${articulos.map((a) => `- [${a.titulo}](https://companyimc.com/blog/${a.slug}/): ${a.resumen}`).join('\n')}\n\n`
    : '';
  const texto = BASE.includes('## Notas') ? BASE.replace('## Notas', `${blog}## Notas`) : `${BASE}\n${blog}`;
  return new Response(texto, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
