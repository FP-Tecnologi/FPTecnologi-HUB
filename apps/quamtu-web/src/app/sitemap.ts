import type { MetadataRoute } from 'next';
import { getArticulos } from '@/lib/blog';
import { SITIO } from '@/lib/seo';

export const dynamic = 'force-static';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rutas = ['/', '/catalogo', '/lineas-turing', '/configuraciones', '/empresas', '/cotizar', '/garantia', '/blog', '/tickets', '/libro-de-reclamaciones', '/legal/privacidad', '/legal/terminos', '/legal/cookies'];
  const articulos = await getArticulos();
  return [
    ...rutas.map((r) => ({ url: `${SITIO}${r === '/' ? r : `${r}/`}`, changeFrequency: r === '/' ? 'weekly' as const : 'monthly' as const, priority: r === '/' ? 1 : r === '/catalogo' ? 0.8 : 0.4 })),
    ...articulos.map((a) => ({ url: `${SITIO}/blog/${a.slug}/`, lastModified: a.updatedAt ?? a.publicadoEn ?? undefined, changeFrequency: 'monthly' as const, priority: 0.6 })),
  ];
}
