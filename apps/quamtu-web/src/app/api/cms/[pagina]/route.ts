/*
 * Contenido de cada página (defaults + lo guardado) para que el editor del dashboard (Web Quamtu) arranque con los textos
 * que hoy se ven. Web estática: se genera un JSON por página al compilar (out/api/cms/<pagina>); la cabecera CORS en
 * producción la pone public/.htaccess. Guardar se hace contra la API central, con sesión.
 */
import { PAGINAS_CMS, getPagina, type PaginaCms } from '@/lib/cms';

export const dynamic = 'force-static';
export const generateStaticParams = () => PAGINAS_CMS.map((pagina) => ({ pagina }));

export async function GET(_req: Request, { params }: { params: Promise<{ pagina: string }> }) {
  const { pagina } = await params;
  if (!PAGINAS_CMS.includes(pagina as PaginaCms)) return Response.json({ message: 'Página desconocida' }, { status: 404 });
  return Response.json(await getPagina(pagina as PaginaCms), { headers: { 'Access-Control-Allow-Origin': '*' } });
}
