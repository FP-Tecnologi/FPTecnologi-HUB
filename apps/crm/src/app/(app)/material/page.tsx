'use client';
import { useEffect, useMemo, useState } from 'react';
import { Download, ExternalLink, FileText, Search } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { abrirArchivoPrivado, api } from '@/lib/api';
import { usePorMarca } from '@/lib/porMarca';
import { Aviso, BotonCopiar, Encabezado, EtiquetaMarca, Vacio } from '@/components/ui';

interface Folleto { id: string; titulo: string; activo: boolean; url: string; pdf: string; bytes: number; createdAt: string }
interface RecursoEquipo {
  id: string; titulo: string; descripcion: string | null; categoria: string; variante: string | null;
  marcaRef: string | null; marcaNombre: string | null; nombreOriginal: string; ext: string; bytes: number; createdAt: string;
}

/** Una fila de la biblioteca: folleto (con enlace público para el cliente) o archivo del equipo (descarga con sesión). */
type Item =
  | { tipo: 'folleto'; id: string; titulo: string; categoria: 'FOLLETOS'; marca: string | null; fecha: string; folleto: Folleto }
  | { tipo: 'recurso'; id: string; titulo: string; categoria: string; marca: string | null; fecha: string; recurso: RecursoEquipo };

const CATEGORIAS: Record<string, string> = {
  FOLLETOS: 'Folletos', PRESENTACIONES: 'Presentaciones', DOCUMENTOS: 'Documentos', PLANTILLAS: 'Plantillas', CORREOS: 'Correos',
  LOGOS: 'Logos', IMAGENES: 'Imágenes', VIDEOS: 'Videos', TIPOGRAFIAS: 'Tipografías', OTROS: 'Otros',
};

const peso = (b: number) => (b >= 1_048_576 ? `${(b / 1_048_576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

export default function Material() {
  const { marcas } = useAuth();
  const folletos = usePorMarca(marcas, (marcaId) => api.get<Folleto[]>('/folletos', { marcaId }));
  const [recursos, setRecursos] = useState<RecursoEquipo[] | null>(null);
  const [errorRecursos, setErrorRecursos] = useState(false);
  const [q, setQ] = useState('');
  const [marca, setMarca] = useState('');
  const [categoria, setCategoria] = useState('');
  const [errorDescarga, setErrorDescarga] = useState('');

  useEffect(() => {
    api.get<{ items: RecursoEquipo[] }>('/recursos-equipo').then((r) => setRecursos(r.items)).catch(() => { setRecursos([]); setErrorRecursos(true); });
  }, []);

  const misMarcas = useMemo(() => new Map(marcas.map((m) => [m.marcaId, m.marca.nombre])), [marcas]);

  const items = useMemo<Item[]>(() => {
    const deFolletos: Item[] = folletos.datos.flatMap(({ marca: m, valor }) =>
      valor.filter((f) => f.activo).map((f) => ({ tipo: 'folleto' as const, id: f.id, titulo: f.titulo, categoria: 'FOLLETOS' as const, marca: m.marcaId, fecha: f.createdAt, folleto: f })),
    );
    // Del material del equipo, el general y el de sus marcas (no el de marcas que no lleva).
    const deRecursos: Item[] = (recursos ?? [])
      .filter((r) => !r.marcaRef || misMarcas.has(r.marcaRef))
      .map((r) => ({ tipo: 'recurso' as const, id: r.id, titulo: r.titulo, categoria: r.categoria, marca: r.marcaRef, fecha: r.createdAt, recurso: r }));
    return [...deFolletos, ...deRecursos].sort((a, b) => b.fecha.localeCompare(a.fecha));
  }, [folletos.datos, recursos, misMarcas]);

  const categoriasPresentes = useMemo(() => [...new Set(items.map((i) => i.categoria))], [items]);

  const filtrados = items.filter((i) => {
    if (marca === 'general' ? i.marca !== null : marca && i.marca !== marca) return false;
    if (categoria && i.categoria !== categoria) return false;
    const t = q.trim().toLowerCase();
    return !t || i.titulo.toLowerCase().includes(t) || (i.tipo === 'recurso' && (i.recurso.descripcion ?? '').toLowerCase().includes(t));
  });

  const cargando = folletos.cargando || recursos === null;
  const select = 'rounded-lg border border-linea bg-surface px-3 py-2 text-sm';

  async function descargar(r: RecursoEquipo) {
    setErrorDescarga('');
    try { await abrirArchivoPrivado(`/recursos-equipo/${r.id}/archivo`, r.nombreOriginal); } catch { setErrorDescarga(`No se pudo descargar «${r.titulo}». Inténtalo otra vez.`); }
  }

  return (
    <>
      <Encabezado titulo="Material de venta">Folletos para enviar al cliente y el material del equipo de todas tus marcas, en un solo lugar.</Encabezado>

      <div className="flex flex-wrap gap-2">
        <label className="relative min-w-56 flex-1">
          <span className="sr-only">Buscar</span>
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-suave" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre…" className={`${select} w-full pl-9`} />
        </label>
        <select value={marca} onChange={(e) => setMarca(e.target.value)} className={select} aria-label="Marca">
          <option value="">Todas mis marcas</option>
          {marcas.map((m) => <option key={m.marcaId} value={m.marcaId}>{m.marca.nombre}</option>)}
          <option value="general">General (todas)</option>
        </select>
        <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className={select} aria-label="Tipo">
          <option value="">Todo tipo</option>
          {categoriasPresentes.map((c) => <option key={c} value={c}>{CATEGORIAS[c] ?? c}</option>)}
        </select>
      </div>

      <div className="flex flex-col gap-2 empty:hidden">
        {folletos.fallidas.length > 0 && <Aviso>No se pudieron cargar los folletos de {folletos.fallidas.map((m) => m.marca.nombre).join(', ')}.</Aviso>}
        {errorRecursos && <Aviso>No se pudo cargar el material del equipo.</Aviso>}
        {errorDescarga && <Aviso>{errorDescarga}</Aviso>}
      </div>

      {cargando ? (
        <p className="text-suave">Cargando material…</p>
      ) : filtrados.length === 0 ? (
        <Vacio>{items.length === 0 ? 'Todavía no hay material de tus marcas.' : 'Nada coincide con la búsqueda.'}</Vacio>
      ) : (
        <ul className="divide-y divide-linea overflow-hidden rounded-2xl border border-linea bg-surface">
          {filtrados.map((i) => (
            <li key={`${i.tipo}-${i.id}`} className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 px-4 py-3 sm:flex">
              <FileText className="size-5 shrink-0 text-suave" aria-hidden />
              <div className="min-w-0 sm:flex-1">
                <p className="truncate font-medium">{i.titulo}</p>
                <p className="mt-0.5! flex flex-wrap items-center gap-2 text-sm text-suave">
                  <EtiquetaMarca nombre={i.marca ? (misMarcas.get(i.marca) ?? 'Otra marca') : 'General'} />
                  <span>{CATEGORIAS[i.categoria] ?? i.categoria}</span>
                  {i.tipo === 'recurso' && <span>· {i.recurso.ext.toUpperCase()} · {peso(i.recurso.bytes)}</span>}
                  {i.tipo === 'recurso' && i.recurso.variante && <span>· {i.recurso.variante}</span>}
                </p>
              </div>
              <div className="col-span-2 flex shrink-0 gap-2 sm:col-span-1">
                {i.tipo === 'folleto' ? (
                  <>
                    <a href={i.folleto.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg border border-linea px-2.5 py-1.5 text-sm font-medium hover:bg-fondo">
                      <ExternalLink className="size-4" aria-hidden /> Ver
                    </a>
                    <BotonCopiar texto={i.folleto.url} />
                  </>
                ) : (
                  <button type="button" onClick={() => void descargar(i.recurso)} className="inline-flex items-center gap-1.5 rounded-lg border border-linea px-2.5 py-1.5 text-sm font-medium hover:bg-fondo">
                    <Download className="size-4" aria-hidden /> Descargar
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
