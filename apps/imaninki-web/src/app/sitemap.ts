import type { MetadataRoute } from 'next';
import { getArticulos } from '@/lib/blog';
import { getLineas } from '@/lib/lineas';
import { getPagina } from '@/lib/cms';
import { SITIO } from '@/lib/seo';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [lineas, articulos, legalPub] = await Promise.all([getLineas(), getArticulos(), getPagina('legal').then((p) => p.estado.publicado)]);
  const legal = legalPub ? ['/legal/privacidad', '/legal/terminos', '/legal/devoluciones'] : [];
  const rutas = ['/', '/nosotros', '/blog', '/contacto', '/catalogos', ...lineas.map((l) => `/lineas/${l.id}`), '/libro-de-reclamaciones', '/tickets', ...legal];
  return [
    ...rutas.map((r) => ({ url: `${SITIO}${r}`, changeFrequency: r === '/' ? 'weekly' as const : 'monthly' as const, priority: r === '/' ? 1 : r.startsWith('/lineas') ? 0.8 : 0.5 })),
    ...articulos.map((a) => ({ url: `${SITIO}/blog/${a.slug}`, lastModified: a.updatedAt ?? a.publicadoEn ?? undefined, changeFrequency: 'monthly' as const, priority: 0.6 })),
  ];
}
