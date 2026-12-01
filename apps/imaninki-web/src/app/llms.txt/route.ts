/*
 * /llms.txt (GEO): resumen del sitio para asistentes de IA, con la lista de artículos del blog al día.
 * La parte fija se edita aquí; los artículos salen del blog (dashboard → Blogs).
 */
import { getArticulos } from '@/lib/blog';

export const revalidate = 300;

const BASE = `# Imaninki

> Imaninki es una marca peruana de pinturas, mobiliario corporativo y soluciones para construcción y emergencia. Vende de forma directa, participa en licitaciones públicas y privadas y publica sus fichas en Perú Compras, con distribución a nivel nacional.

Sitio: https://imaninki.com · Idioma: español (Perú) · Contacto: ventas@imaninki.com · Teléfono y WhatsApp: +51 933 098 493

## Líneas de producto

- [Línea de Pinturas](https://imaninki.com/lineas/pinturas): pintura vial de tráfico, gloss, arquitectónica, látex y base.
- [Línea de Mobiliario](https://imaninki.com/lineas/mobiliario): sillas presidenciales, gerenciales, de cuero y butacas.
- [Construcción y Emergencia](https://imaninki.com/lineas/construccion): calaminas, carpas, camas plegables, carretillas y herramientas.

## Información de la empresa

- [Nosotros](https://imaninki.com/nosotros): misión, visión, valores y propuesta de valor.
- [Contacto y preguntas frecuentes](https://imaninki.com/contacto): WhatsApp, teléfono, correo y formulario.
- [Libro de Reclamaciones](https://imaninki.com/libro-de-reclamaciones): registro y consulta de reclamos conforme a la Ley 29571.

## Notas

- Los productos se venden por cotización; la web no publica precios.
- Las imágenes del sitio son referenciales.
`;

export async function GET() {
  const articulos = await getArticulos();
  const blog = articulos.length
    ? `## Artículos del blog\n\n${articulos.map((a) => `- [${a.titulo}](https://imaninki.com/blog/${a.slug}): ${a.resumen}`).join('\n')}\n\n`
    : '';
  const texto = BASE.includes('## Notas') ? BASE.replace('## Notas', `${blog}## Notas`) : `${BASE}\n${blog}`;
  return new Response(texto, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
