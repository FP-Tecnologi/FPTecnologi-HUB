'use client';
/* Inicio: lo que hay que atender (ver lib/alertas). Cada fila abre su oportunidad. */
import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth';
import { GRUPOS, cuando, enlaceOportunidad, leerAlertas, type Alertas as Datos } from '@/lib/alertas';
import { Aviso, tarjeta } from '@/components/ui';

export function Alertas() {
  const { marcas } = useAuth();
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (marcas.length) leerAlertas().then(setDatos).catch(() => setError(true));
  }, [marcas.length]);

  if (!marcas.length) return null;
  const grupos = datos ? GRUPOS.filter((g) => datos[g.clave].total) : [];

  return (
    <section className="flex flex-col gap-3" id="seguimiento">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg! font-semibold">Seguimiento</h2>
        <a href="/agenda/" className="text-sm font-medium text-brand">Ver agenda</a>
      </div>
      {error ? (
        <Aviso>No se pudieron cargar las alertas.</Aviso>
      ) : !datos ? (
        <p className="text-suave">Cargando…</p>
      ) : !grupos.length ? (
        <p className="text-suave">Estás al día: no hay nada vencido, para hoy ni sin movimiento.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {grupos.map((g) => (
            <div key={g.clave} className={`${tarjeta} min-w-0`}>
              <h3 className="flex items-center justify-between gap-2 text-sm! font-semibold">
                {g.titulo}
                <span style={{ color: g.tono }}>{datos[g.clave].total}</span>
              </h3>
              <ul className="mt-2! flex flex-col">
                {datos[g.clave].items.map((a) => (
                  <li key={a.clave} className="border-t border-linea">
                    <a href={enlaceOportunidad(a)} className="flex justify-between gap-3 py-2! text-sm hover:text-brand">
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{a.texto}</span>
                        <span className="block truncate text-suave">{[a.tipo, a.texto === a.oportunidad ? null : a.oportunidad, a.marca].filter(Boolean).join(' · ')}</span>
                      </span>
                      <span className="shrink-0 text-suave">{cuando(a)}</span>
                    </a>
                  </li>
                ))}
              </ul>
              {datos[g.clave].total > datos[g.clave].items.length && <p className="text-sm text-suave">y {datos[g.clave].total - datos[g.clave].items.length} más.</p>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
