'use client';
/*
 * Tarjeta «Seguimiento comercial» del resumen: reuniones, tareas y próximas acciones vencidas o de hoy, oportunidades sin
 * movimiento y cierres cercanos (GET /crm/global/alertas, las mismas del CRM). Sin nada que atender no se muestra.
 */
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '../../lib/api';
import { useMarcaDelAviso } from '../../hooks/useVistaMenu';
import { Card } from './piezas';

interface Alerta { clave: string; tipo: string; texto: string; fecha: string; oportunidadId: string; oportunidad: string; marcaId: string; marca: string }
type Clave = 'vencidas' | 'hoy' | 'sinMovimiento' | 'cierres';
type Alertas = Record<Clave, { total: number; items: Alerta[] }>;

const GRUPOS: [Clave, string][] = [['vencidas', 'Vencidas'], ['hoy', 'Para hoy'], ['sinMovimiento', 'Sin movimiento hace 7 días o más'], ['cierres', 'Cierres en 7 días o atrasados']];

export function AlertasSeguimiento({ marcaIds }: { marcaIds: string[] }) {
  const router = useRouter();
  const irAMarca = useMarcaDelAviso();
  const [datos, setDatos] = useState<Alertas | null>(null);
  const clave = marcaIds.join(',');

  useEffect(() => {
    let vivo = true;
    setDatos(null);
    if (clave) api.get<Alertas>(`/crm/global/alertas?marcas=${clave}`).then((d) => vivo && setDatos(d)).catch(() => {});
    return () => { vivo = false; };
  }, [clave]);

  const grupos = datos ? GRUPOS.filter(([g]) => datos[g]?.total) : [];
  if (!datos || !grupos.length) return null;
  const abrir = (a: Alerta) => { irAMarca(a.marcaId); router.push(`/crm/oportunidades?id=${a.oportunidadId}`); };

  return (
    <Card titulo="Seguimiento comercial" sub={grupos.map(([g, t]) => `${t}: ${datos[g].total}`).join(' · ')} cols={12} enlace={{ href: '/crm/agenda', label: 'Ver agenda' }}>
      <div style={{ display: 'grid', gap: 'var(--ax-space-4)', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))' }}>
        {grupos.map(([g, titulo]) => (
          <div key={g}>
            <h3 style={{ fontSize: 'var(--ax-text-sm)', fontWeight: 600, margin: 0 }}>{titulo} ({datos[g].total})</h3>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {datos[g].items.slice(0, 5).map((a) => (
                <li key={a.clave} style={{ borderBlockStart: '1px solid var(--ax-border)' }}>
                  <button type="button" onClick={() => abrir(a)} style={{ all: 'unset', cursor: 'pointer', display: 'block', width: '100%', padding: 'var(--ax-space-2) 0', fontSize: 'var(--ax-text-sm)' }}>
                    <span style={{ display: 'block', color: 'var(--ax-text-strong)' }}>{a.texto}</span>
                    <span style={{ color: 'var(--ax-text-muted)' }}>
                      {[a.tipo, a.marca, new Date(a.fecha).toLocaleDateString('es-PE', { day: 'numeric', month: 'short', ...(a.tipo === 'Cierre estimado' ? { timeZone: 'UTC' } : {}) })].join(' · ')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Card>
  );
}
