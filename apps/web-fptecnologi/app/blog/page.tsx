import { PageHero } from '@/components/site/PageHero';
import { BlogListado } from '@/components/site/BlogListado';
import { Contact } from '@/components/home/Contact';
import { Footer } from '@/components/home/Footer';
import { getArticulos } from '@/lib/blog';
import { metaSeo } from '@/lib/seo';

const SITE = process.env.SITE_URL ?? 'https://fptecnologi.com';

export const generateMetadata = () => metaSeo('blog', { title: 'Blog', description: 'Artículos y guías de tecnología para empresas: seguridad, videoconferencia, infraestructura TI y novedades de FPTecnologi & System.' });
// Lo que se publica en el dashboard aparece al instante.
export const dynamic = 'force-dynamic';

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ categoria?: string; etiqueta?: string; q?: string }> }) {
  const { categoria, etiqueta, q } = await searchParams;
  const articulos = await getArticulos();
  // Blog con todos sus artículos (GEO): buscadores y asistentes descubren lo publicado desde una sola página.
  const blogLd = {
    '@context': 'https://schema.org', '@type': 'Blog', '@id': `${SITE}/blog#blog`, name: 'Blog de FPTecnologi & System', url: `${SITE}/blog`,
    inLanguage: 'es-PE', publisher: { '@id': `${SITE}/#organizacion` },
    blogPost: articulos.map((a) => ({
      '@type': 'BlogPosting', headline: a.titulo, description: a.resumen, url: `${SITE}/blog/${a.slug}`,
      datePublished: a.publicadoEn ?? undefined, dateModified: a.updatedAt ?? a.publicadoEn ?? undefined,
      ...(a.portadaUrl ? { image: a.portadaUrl.startsWith('http') ? a.portadaUrl : `${SITE}${a.portadaUrl}` } : {}),
    })),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(blogLd).replace(/</g, '\\u003c') }} />
      <PageHero
        crumbs={[
          { label: 'Inicio', href: '/' },
          { label: 'Blog', href: '/blog' },
        ]}
        titulo="Ideas y guías de"
        destacado="tecnología para empresas"
        descripcion="Consejos prácticos sobre equipamiento, seguridad, datos y trabajo híbrido, escritos por nuestro equipo."
        imagen="/images/modelo9/hero-office.jpg"
      />
      <main id="contenido">
        <BlogListado articulos={articulos} inicial={{ categoria, etiqueta, q }} />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
