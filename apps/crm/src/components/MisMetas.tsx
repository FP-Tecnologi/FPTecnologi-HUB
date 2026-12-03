'use client';
/*
 * Metas del mes en Inicio: de cada marca asignada, la meta propia y la de la marca con lo ganado (GET /crm/metas).
 * Solo lectura; admin y jefe comercial las fijan en Reportes. El jefe recibe las de todo el equipo: aquí se filtran.
 */
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { moneda } from '@/lib/moneda';
import { usePorMarca } from '@/lib/porMarca';
import { Aviso, EtiquetaMarca, tarjeta } from '@/components/ui';

interface Meta { id: string; usuarioId: string | null; moneda: string; monto: number; ganado: number; avance: number | null }

export function MisMetas() {
  const { usuario, marcas, marcasListas } = useAuth();
  // Sin `periodo` la API responde con el mes en curso.
  const { datos, fallidas, cargando } = usePorMarca(marcas, (marcaId) => api.get<{ metas: Meta[] }>('/crm/metas', { marcaId }));
  const conMeta = datos
    .map(({ marca, valor }) => ({ marca, metas: valor.metas.filter((m) => m.usuarioId === null || m.usuarioId === usuario?.id) }))
    .filter((d) => d.metas.length);
  const mes = new Date().toLocaleDateString('es-PE', { month: 'long', year: 'numeric' });

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg! font-semibold">Metas de {mes}</h2>
        <Link href="/reportes/" className="text-sm font-medium text-brand">Ver reportes</Link>
      </div>
      {fallidas.length > 0 && <Aviso>No se pudieron cargar las metas de {fallidas.map((m) => m.marca.nombre).join(', ')}.</Aviso>}
      {!marcasListas || cargando ? (
        <p className="text-suave">Cargando…</p>
      ) : conMeta.length === 0 ? (
        datos.length > 0 && <p className="text-suave">No hay metas fijadas para este mes.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {conMeta.map(({ marca, metas }) => (
            <li key={marca.marcaId} className={`${tarjeta} flex flex-col gap-3`}>
              <EtiquetaMarca nombre={marca.marca.nombre} color={marca.marca.colorPrimario} logo={marca.marca.logo} />
              {metas.map((m) => {
                const quien = m.usuarioId ? 'Mi meta' : 'Meta de la marca';
                const ancho = Math.min(m.avance ?? 0, 100);
                return (
                  <div key={m.id} className="flex flex-col gap-1.5">
                    <div className="flex justify-between gap-2 text-sm">
                      <span className="font-medium">{quien}</span>
                      <span className="text-suave">{m.avance == null ? '—' : `${m.avance}%`}</span>
                    </div>
                    <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={ancho} aria-label={`${quien} en ${marca.marca.nombre}`}
                      className="h-2 overflow-hidden rounded-full" style={{ background: 'var(--ax-surface-subtle)' }}>
                      <div className="h-full" style={{ width: `${ancho}%`, background: (m.avance ?? 0) >= 100 ? 'var(--ax-success-500)' : 'var(--ax-accent)' }} />
                    </div>
                    <span className="text-sm text-suave">{moneda(m.ganado, m.moneda)} de {moneda(m.monto, m.moneda)}</span>
                  </div>
                );
              })}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
