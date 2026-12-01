import type { Metadata } from 'next';
import { WHATSAPP } from './contacto';

export const SITIO = 'https://quamtu.com';
export const IMAGEN_SOCIAL = { url: '/og.jpg', width: 1200, height: 630, alt: 'Quamtu: equipos de cómputo a medida' };
const abs = (ruta: string) => `${SITIO}${ruta}`;

/** Metadatos de una página: canonical, Open Graph y Twitter. El título ya trae la marca (la plantilla del layout es `%s`). */
export function meta(titulo: string, descripcion: string, ruta: string, extra: Metadata = {}): Metadata {
  return {
    title: titulo,
    description: descripcion,
    alternates: { canonical: ruta, languages: { 'es-PE': ruta } },
    openGraph: { title: titulo, description: descripcion, url: ruta, siteName: 'Quamtu', locale: 'es_PE', type: 'website', images: [IMAGEN_SOCIAL] },
    twitter: { card: 'summary_large_image', title: titulo, description: descripcion, images: [IMAGEN_SOCIAL.url] },
    ...extra,
  };
}

/** Páginas sin valor para buscadores (seguimiento de tickets). */
export const sinIndexar: Metadata = { robots: { index: false, follow: false } };

/** Organización (GEO): qué es Quamtu, qué vende y dónde atiende. */
export const organizacion = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${SITIO}/#organizacion`,
  name: 'Quamtu',
  url: SITIO,
  logo: abs('/og.jpg'),
  image: abs(IMAGEN_SOCIAL.url),
  description: 'Quamtu ofrece equipos de cómputo y estaciones de trabajo a medida; cotiza para tu empresa o institución.',
  telephone: `+${WHATSAPP}`,
  areaServed: { '@type': 'Country', name: 'Perú' },
  knowsLanguage: 'es-PE',
  contactPoint: [{ '@type': 'ContactPoint', contactType: 'ventas', telephone: `+${WHATSAPP}`, areaServed: 'PE', availableLanguage: 'es' }],
};

export const sitioWeb = { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITIO}/#sitio`, url: SITIO, name: 'Quamtu', inLanguage: 'es-PE', publisher: { '@id': `${SITIO}/#organizacion` } };

/** Migas de pan para una página interior. */
export const migas = (items: { nombre: string; ruta: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [{ nombre: 'Inicio', ruta: '/' }, ...items].map((m, i) => ({ '@type': 'ListItem', position: i + 1, name: m.nombre, item: abs(m.ruta.endsWith('/') ? m.ruta : `${m.ruta}/`) })),
});

// ---------------------------------------------------------------------------------------------------------- blog

type ArticuloSeo = { titulo: string; slug: string; resumen: string; categoria: string; etiquetas: string[]; autorNombre: string; publicadoEn: string | null; updatedAt?: string | null };
// La web exporta con barra final (next.config trailingSlash): las URL absolutas la llevan, como el canonical.
const rutaBlog = (slug?: string) => (slug ? `/blog/${slug}/` : '/blog/');
const absBlog = (u: string) => (u.startsWith('http') ? u : `${SITIO}${u}`);
const fechaMod = (a: ArticuloSeo) => a.updatedAt ?? a.publicadoEn ?? undefined;

/** Metadatos de un artículo: Open Graph de tipo artículo con su portada, fechas, autor y etiquetas. */
export function metaArticulo(a: ArticuloSeo, portada: string): Metadata {
  const titulo = `${a.titulo} — Quamtu`;
  const ruta = rutaBlog(a.slug);
  return {
    title: titulo,
    description: a.resumen,
    keywords: a.etiquetas,
    authors: [{ name: a.autorNombre }],
    alternates: { canonical: ruta, languages: { 'es-PE': ruta } },
    openGraph: {
      type: 'article', title: titulo, description: a.resumen, url: ruta, siteName: 'Quamtu', locale: 'es_PE', images: [{ url: portada, alt: a.titulo }],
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
  name: 'Blog de Quamtu',
  url: absBlog(rutaBlog()),
  inLanguage: 'es-PE',
  publisher: { '@id': `${SITIO}/#organizacion` },
  blogPost: articulos.map((a) => ({
    '@type': 'BlogPosting', headline: a.titulo, description: a.resumen, url: absBlog(rutaBlog(a.slug)),
    datePublished: a.publicadoEn ?? undefined, dateModified: fechaMod(a), ...(a.portadaUrl ? { image: absBlog(a.portadaUrl) } : {}),
  })),
});
