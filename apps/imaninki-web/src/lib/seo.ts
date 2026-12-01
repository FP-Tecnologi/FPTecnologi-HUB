import type { Metadata } from 'next';
import { contacto, type Linea } from './contenido';

export const SITIO = 'https://imaninki.com';
export const IMAGEN_SOCIAL = { url: '/fotos/cumbre.webp', width: 1900, height: 1267, alt: 'Imaninki: soluciones en construcción e industria' };

/** Metadatos de una página: canonical, Open Graph y Twitter con el mismo título y descripción. */
export function meta(titulo: string, descripcion: string, ruta: string): Metadata {
  return {
    title: titulo,
    description: descripcion,
    alternates: { canonical: ruta, languages: { 'es-PE': ruta } },
    openGraph: { title: `${titulo} | Imaninki`, description: descripcion, url: ruta, siteName: 'Imaninki', locale: 'es_PE', type: 'website', images: [IMAGEN_SOCIAL] },
    twitter: { card: 'summary_large_image', title: `${titulo} | Imaninki`, description: descripcion, images: [IMAGEN_SOCIAL.url] },
  };
}

const abs = (ruta: string) => `${SITIO}${ruta}`;

/** Organización (E-E-A-T y GEO): quién es Imaninki, qué vende, a quién y dónde. Se emite en todas las páginas. */
export const organizacion = (lineas: Linea[]) => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${SITIO}/#organizacion`,
  name: 'Imaninki',
  legalName: 'CORPORACION JAE SOLUTIONS E.I.R.L.',
  taxID: '20606010886',
  url: SITIO,
  logo: abs('/brand/logo.png'),
  image: abs(IMAGEN_SOCIAL.url),
  slogan: 'Soluciones en construcción e industria',
  description: 'Imaninki ofrece pinturas, mobiliario corporativo y soluciones para construcción y emergencia, con venta directa, licitaciones públicas y privadas y fichas en Perú Compras.',
  email: contacto.correo,
  telephone: contacto.telefono,
  address: { '@type': 'PostalAddress', addressCountry: 'PE' },
  areaServed: { '@type': 'Country', name: 'Perú' },
  knowsLanguage: 'es-PE',
  contactPoint: [{ '@type': 'ContactPoint', contactType: 'ventas', telephone: contacto.telefono, email: contacto.correo, areaServed: 'PE', availableLanguage: 'es' }],
  makesOffer: lineas.map((l) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: l.nombre, url: abs(`/lineas/${l.id}`) } })),
});

export const sitioWeb = { '@context': 'https://schema.org', '@type': 'WebSite', '@id': `${SITIO}/#sitio`, url: SITIO, name: 'Imaninki', inLanguage: 'es-PE', publisher: { '@id': `${SITIO}/#organizacion` } };

/** Migas de pan para una página interior. */
export const migas = (items: { nombre: string; ruta: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [{ nombre: 'Inicio', ruta: '/' }, ...items].map((m, i) => ({ '@type': 'ListItem', position: i + 1, name: m.nombre, item: abs(m.ruta) })),
});

/** Línea de producto: lista de productos con su descripción (sin precios: la venta es por cotización). */
export const jsonLinea = (l: Linea) => {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: l.nombre,
    url: abs(`/lineas/${l.id}`),
    description: `${l.lema} ${l.texto}`,
    inLanguage: 'es-PE',
    isPartOf: { '@id': `${SITIO}/#sitio` },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: l.productos.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: { '@type': 'Product', name: p.nombre, description: p.descripcion, image: abs(p.img), brand: { '@type': 'Brand', name: 'Imaninki' }, url: abs(`/lineas/${l.id}`) },
      })),
    },
  };
};

// ---------------------------------------------------------------------------------------------------------- blog

type ArticuloSeo = { titulo: string; slug: string; resumen: string; categoria: string; etiquetas: string[]; autorNombre: string; publicadoEn: string | null; updatedAt?: string | null };
const rutaBlog = (slug?: string) => (slug ? `/blog/${slug}` : '/blog');
const absBlog = (u: string) => (u.startsWith('http') ? u : `${SITIO}${u}`);
const fechaMod = (a: ArticuloSeo) => a.updatedAt ?? a.publicadoEn ?? undefined;

/** Metadatos de un artículo: Open Graph de tipo artículo con su portada, fechas, autor y etiquetas. */
export function metaArticulo(a: ArticuloSeo, portada: string): Metadata {
  const titulo = `${a.titulo} | Imaninki`;
  const ruta = rutaBlog(a.slug);
  return {
    title: a.titulo,
    description: a.resumen,
    keywords: a.etiquetas,
    authors: [{ name: a.autorNombre }],
    alternates: { canonical: ruta, languages: { 'es-PE': ruta } },
    openGraph: {
      type: 'article', title: titulo, description: a.resumen, url: ruta, siteName: 'Imaninki', locale: 'es_PE', images: [{ url: portada, alt: a.titulo }],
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
  name: 'Blog de Imaninki',
  url: absBlog(rutaBlog()),
  inLanguage: 'es-PE',
  publisher: { '@id': `${SITIO}/#organizacion` },
  blogPost: articulos.map((a) => ({
    '@type': 'BlogPosting', headline: a.titulo, description: a.resumen, url: absBlog(rutaBlog(a.slug)),
    datePublished: a.publicadoEn ?? undefined, dateModified: fechaMod(a), ...(a.portadaUrl ? { image: absBlog(a.portadaUrl) } : {}),
  })),
});
