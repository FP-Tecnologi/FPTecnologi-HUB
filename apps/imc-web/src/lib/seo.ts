import type { Metadata } from "next";
import { EMPRESA, SERVICIOS, MARCAS } from "./datos";

export const SITIO = "https://companyimc.com";

/** Metadatos de una página: canonical, Open Graph y Twitter con el mismo título y descripción. */
export function meta(titulo: string, descripcion: string, ruta: string): Metadata {
  return {
    title: titulo,
    description: descripcion,
    alternates: { canonical: ruta, languages: { "es-PE": ruta } },
    openGraph: { title: `${titulo} | Company IMC`, description: descripcion, url: ruta, siteName: "Company IMC", locale: "es_PE", type: "website" },
    twitter: { card: "summary_large_image", title: `${titulo} | Company IMC`, description: descripcion },
  };
}

const abs = (ruta: string) => `${SITIO}${ruta}`;

/** Empresa local (E-E-A-T y GEO): quién es, qué ofrece, dónde está y a quién atiende. Se emite en todas las páginas. */
export const organizacion = {
  "@context": "https://schema.org",
  "@type": ["Organization", "LocalBusiness"],
  "@id": `${SITIO}/#organizacion`,
  name: EMPRESA.nombre,
  alternateName: "Company IMC",
  url: SITIO,
  logo: abs("/logo.svg"),
  image: abs("/logo.svg"),
  description:
    "Equipos de cómputo, impresión, networking, servidores, software, cableado estructurado y centrales telefónicas para empresas e instituciones. Proveedor en Perú Compras.",
  email: EMPRESA.correo,
  telephone: EMPRESA.telefono,
  address: { "@type": "PostalAddress", streetAddress: "Pq. Manuel García Rosell, Urb. Círculo Nro. 197", addressLocality: "Pueblo Libre", addressRegion: "Lima", addressCountry: "PE" },
  areaServed: { "@type": "Country", name: "Perú" },
  knowsLanguage: "es-PE",
  openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "08:30", closes: "18:30" }],
  contactPoint: [{ "@type": "ContactPoint", contactType: "ventas", telephone: EMPRESA.telefono, email: EMPRESA.correo, areaServed: "PE", availableLanguage: "es" }],
  brand: MARCAS.map((m) => ({ "@type": "Brand", name: m.n })),
  makesOffer: SERVICIOS.map((s) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: s.t, description: s.d, url: abs("/servicios/") } })),
};

export const sitioWeb = { "@context": "https://schema.org", "@type": "WebSite", "@id": `${SITIO}/#sitio`, url: SITIO, name: "Company IMC", inLanguage: "es-PE", publisher: { "@id": `${SITIO}/#organizacion` } };

/** Migas de pan para una página interior. */
export const migas = (nombre: string, ruta: string) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [{ nombre: "Inicio", ruta: "/" }, { nombre, ruta }].map((m, i) => ({ "@type": "ListItem", position: i + 1, name: m.nombre, item: abs(m.ruta) })),
});

// ---------------------------------------------------------------------------------------------------------- blog

type ArticuloSeo = { titulo: string; slug: string; resumen: string; categoria: string; etiquetas: string[]; autorNombre: string; publicadoEn: string | null; updatedAt?: string | null };
const rutaBlog = (slug?: string) => (slug ? `/blog/${slug}/` : '/blog/');
const absBlog = (u: string) => (u.startsWith('http') ? u : `${SITIO}${u}`);
const fechaMod = (a: ArticuloSeo) => a.updatedAt ?? a.publicadoEn ?? undefined;

/** Metadatos de un artículo: Open Graph de tipo artículo con su portada, fechas, autor y etiquetas. */
export function metaArticulo(a: ArticuloSeo, portada: string): Metadata {
  const titulo = `${a.titulo} | Company IMC`;
  const ruta = rutaBlog(a.slug);
  return {
    title: a.titulo,
    description: a.resumen,
    keywords: a.etiquetas,
    authors: [{ name: a.autorNombre }],
    alternates: { canonical: ruta, languages: { 'es-PE': ruta } },
    openGraph: {
      type: 'article', title: titulo, description: a.resumen, url: ruta, siteName: 'Company IMC', locale: 'es_PE', images: [{ url: portada, alt: a.titulo }],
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
  name: 'Blog de Company IMC',
  url: absBlog(rutaBlog()),
  inLanguage: 'es-PE',
  publisher: { '@id': `${SITIO}/#organizacion` },
  blogPost: articulos.map((a) => ({
    '@type': 'BlogPosting', headline: a.titulo, description: a.resumen, url: absBlog(rutaBlog(a.slug)),
    datePublished: a.publicadoEn ?? undefined, dateModified: fechaMod(a), ...(a.portadaUrl ? { image: absBlog(a.portadaUrl) } : {}),
  })),
});
