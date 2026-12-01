import type { Metadata } from 'next';
import { categorias } from './categorias';
import { contacto as respaldo } from './contacto';
import type { Contacto } from './cms';

export const SITIO = 'https://fimavperu.com';
export const IMAGEN_SOCIAL = { url: '/brand/og.jpg', alt: 'Fimav Perú: especialistas en bienes y servicios' };
const abs = (ruta: string) => `${SITIO}${ruta}`;

/** Metadatos de una página: canonical, Open Graph y Twitter con el mismo título y descripción. */
export function meta(titulo: string, descripcion: string, ruta: string): Metadata {
  return {
    title: titulo,
    description: descripcion,
    alternates: { canonical: ruta, languages: { 'es-PE': ruta } },
    openGraph: { title: `${titulo} | Fimav Perú`, description: descripcion, url: ruta, siteName: 'Fimav Perú', locale: 'es_PE', type: 'website', images: [IMAGEN_SOCIAL] },
    twitter: { card: 'summary_large_image', title: `${titulo} | Fimav Perú`, description: descripcion, images: [IMAGEN_SOCIAL.url] },
  };
}

/** Organización (GEO y SEO local): quién es Fimav, qué vende, a quién y dónde. Usa los datos vigentes del CMS. */
export const organizacion = (c: Contacto) => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${SITIO}/#organizacion`,
  name: 'Fimav Perú',
  legalName: respaldo.razonSocialLegal,
  taxID: respaldo.ruc,
  url: SITIO,
  logo: abs('/brand/og.jpg'),
  image: abs(IMAGEN_SOCIAL.url),
  description: 'Organización comercial especializada en bienes y servicios tecnológicos para empresas y entidades del Estado: equipos de cómputo, impresión, networking, servidores, aire acondicionado y más. Atiende en Perú Compras.',
  email: c.ventas,
  telephone: c.telefono,
  address: { '@type': 'PostalAddress', streetAddress: c.direccion, addressCountry: 'PE' },
  areaServed: { '@type': 'Country', name: 'Perú' },
  knowsLanguage: 'es-PE',
  contactPoint: [{ '@type': 'ContactPoint', contactType: 'ventas', telephone: c.telefono, email: c.ventas, areaServed: 'PE', availableLanguage: 'es' }],
  makesOffer: categorias.map((k) => ({ '@type': 'Offer', itemOffered: { '@type': 'Product', name: k.nombre, url: abs(`/catalogo/${k.slug}`) } })),
});

export const sitioWeb = { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITIO}/#sitio`, url: SITIO, name: 'Fimav Perú', inLanguage: 'es-PE', publisher: { '@id': `${SITIO}/#organizacion` } };

/** Migas de pan para una página interior. */
export const migas = (items: { nombre: string; ruta: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [{ nombre: 'Inicio', ruta: '/' }, ...items].map((m, i) => ({ '@type': 'ListItem', position: i + 1, name: m.nombre, item: abs(m.ruta) })),
});

/** Categoría del catálogo (sin precios: la venta es por cotización). */
export const jsonCategoria = (c: { slug: string; nombre: string; resumen: string; marcas: string[] }) => ({
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  name: c.nombre,
  url: abs(`/catalogo/${c.slug}`),
  description: c.resumen,
  inLanguage: 'es-PE',
  isPartOf: { '@id': `${SITIO}/#sitio` },
  about: c.marcas.map((m) => ({ '@type': 'Brand', name: m })),
});

// ---------------------------------------------------------------------------------------------------------- blog

type ArticuloSeo = { titulo: string; slug: string; resumen: string; categoria: string; etiquetas: string[]; autorNombre: string; publicadoEn: string | null; updatedAt?: string | null };
const rutaBlog = (slug?: string) => (slug ? `/blog/${slug}` : '/blog');
const absBlog = (u: string) => (u.startsWith('http') ? u : `${SITIO}${u}`);
const fechaMod = (a: ArticuloSeo) => a.updatedAt ?? a.publicadoEn ?? undefined;

/** Metadatos de un artículo: Open Graph de tipo artículo con su portada, fechas, autor y etiquetas. */
export function metaArticulo(a: ArticuloSeo, portada: string): Metadata {
  const titulo = `${a.titulo} | Fimav Perú`;
  const ruta = rutaBlog(a.slug);
  return {
    title: a.titulo,
    description: a.resumen,
    keywords: a.etiquetas,
    authors: [{ name: a.autorNombre }],
    alternates: { canonical: ruta, languages: { 'es-PE': ruta } },
    openGraph: {
      type: 'article', title: titulo, description: a.resumen, url: ruta, siteName: 'Fimav Perú', locale: 'es_PE', images: [{ url: portada, alt: a.titulo }],
      publishedTime: a.publicadoEn ?? undefined, modifiedTime: fechaMod(a), authors: [a.autorNombre], section: a.categoria, tags: a.etiquetas,
    },
    twitter: { card: 'summary_large_image', title: titulo, description: a.resumen, images: [portada] },
  };
}

/** Autor: «Equipo …» es la empresa; cualquier otro nombre, una persona. */
const autorLd = (nombre: string) => (/^equipo\b/i.test(nombre) ? { '@type': 'Organization', name: nombre, url: SITIO } : { '@type': 'Person', name: nombre });

/** BlogPosting (SEO y GEO): qué dice el artículo, quién lo firma, cuándo y de qué sitio es. */
export const jsonArticulo = (a: ArticuloSeo & { contenido: string }, portada: string) => ({
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  '@id': `${absBlog(rutaBlog(a.slug))}#articulo`,
  headline: a.titulo,
  description: a.resumen,
  image: absBlog(portada),
  datePublished: a.publicadoEn ?? undefined,
  dateModified: fechaMod(a),
  author: autorLd(a.autorNombre),
  publisher: { '@id': `${SITIO}/#organizacion` },
  mainEntityOfPage: absBlog(rutaBlog(a.slug)),
  isPartOf: { '@id': `${SITIO}/blog#blog` },
  articleSection: a.categoria,
  keywords: a.etiquetas.join(', '),
  wordCount: a.contenido.split(/\s+/).filter(Boolean).length,
  inLanguage: 'es-PE',
});

/** Blog con todos sus artículos (GEO): buscadores y asistentes descubren lo publicado desde una sola página. */
export const jsonBlog = (articulos: (ArticuloSeo & { portadaUrl: string | null })[]) => ({
  '@context': 'https://schema.org',
  '@type': 'Blog',
  '@id': `${SITIO}/blog#blog`,
  name: 'Blog de Fimav Perú',
  url: absBlog(rutaBlog()),
  inLanguage: 'es-PE',
  publisher: { '@id': `${SITIO}/#organizacion` },
  blogPost: articulos.map((a) => ({
    '@type': 'BlogPosting', headline: a.titulo, description: a.resumen, url: absBlog(rutaBlog(a.slug)),
    datePublished: a.publicadoEn ?? undefined, dateModified: fechaMod(a), ...(a.portadaUrl ? { image: absBlog(a.portadaUrl) } : {}),
  })),
});
