'use client';
/*
 * Campana del encabezado: resumen de seguimiento (vencidas y para hoy) y las últimas notificaciones (GET /notificaciones,
 * las mismas del dashboard). Consulta cada minuto. Usa las clases ax-notif* del sistema de diseño.
 */
import { useCallback, useEffect, useState } from 'react';
import { Dropdown } from '@/components/Dropdown';
import { Icon } from '@/components/Icon';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { leerAlertas, type Alertas } from '@/lib/alertas';

interface Notificacion { id: string; titulo: string; mensaje: string; leida: boolean; createdAt: string; enlace?: string | null }

const hace = (iso: string) => {
  const min = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (min < 1) return 'ahora';
  if (min < 60) return `hace ${min} min`;
  if (min < 1440) return `hace ${Math.round(min / 60)} h`;
  return new Date(iso).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' });
};
/** Los recordatorios traen su enlace; en los demás avisos el destino se deduce del título con que los crea la API. */
const destino = (n: Notificacion) => n.enlace?.startsWith('/') && !n.enlace.startsWith('//') ? n.enlace : (/oportunidad/i.test(n.titulo) ? '/oportunidades/' : /landing/i.test(n.titulo) ? '/landings/' : '/inicio/');

export function Campana() {
  const { marcas } = useAuth();
  const [items, setItems] = useState<Notificacion[]>([]);
  const [alertas, setAlertas] = useState<Alertas | null>(null);

  const cargar = useCallback(() => {
    api.get<Notificacion[]>('/notificaciones?limite=8', { marcaId: null }).then((d) => Array.isArray(d) && setItems(d)).catch(() => {});
    leerAlertas().then(setAlertas).catch(() => {});
  }, []);

  useEffect(() => {
    if (!marcas.length) return;
    cargar();
    const t = setInterval(() => { if (!document.hidden) cargar(); }, 60_000);
    return () => clearInterval(t);
  }, [marcas.length, cargar]);

  const sinLeer = items.filter((n) => !n.leida).length;
  const vencidas = alertas?.vencidas.total ?? 0;
  const hoy = alertas?.hoy.total ?? 0;
  const total = sinLeer + vencidas + hoy;
  const marcar = (id: string) => api.patch(`/notificaciones/${id}/leida`, {}, { marcaId: null }).then(cargar).catch(() => {});
  const marcarTodas = () => api.patch('/notificaciones/leidas/todas', {}, { marcaId: null }).then(cargar).catch(() => {});

  return (
    <Dropdown
      className="ax-notif"
      panelClassName="ax-dropdown ax-notif__menu"
      panelRole="dialog"
      panelAriaLabel="Notificaciones"
      trigger={({ open, triggerProps }) => (
        <button type="button" className="ax-icon-btn ax-notif__trigger" style={{ position: 'relative' }} aria-label={total ? `Notificaciones (${total} pendientes)` : 'Notificaciones'} {...triggerProps} aria-expanded={open}>
          <Icon name="bell" />
          {total > 0 && (
            <span aria-hidden="true" style={{ position: 'absolute', top: 2, insetInlineEnd: 0, minWidth: 16, height: 16, padding: '0 4px', borderRadius: 8, background: 'var(--ax-danger-500)', color: '#fff', fontSize: 10, fontWeight: 700, lineHeight: '16px', textAlign: 'center' }}>
              {total > 9 ? '9+' : total}
            </span>
          )}
        </button>
      )}
    >
      {({ close }) => (
        <>
          <div className="ax-dropdown__head">
            <span>Notificaciones</span>
            {sinLeer > 0 && <button type="button" className="ax-notif__mark-all" onClick={marcarTodas}>Marcar leídas</button>}
          </div>
          {(vencidas > 0 || hoy > 0) && (
            <a className="ax-dropdown__item" href="/inicio/#seguimiento" onClick={close}>
              Seguimiento: {[vencidas && `${vencidas} vencidas`, hoy && `${hoy} para hoy`].filter(Boolean).join(' · ')}
            </a>
          )}
          {items.length === 0 ? (
            <p className="ax-notif__empty">No tienes notificaciones.</p>
          ) : (
            <ul className="ax-notif__list">
              {items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    className={`ax-notif__row${n.leida ? '' : ' is-unread'}`}
                    style={{ inlineSize: '100%', textAlign: 'start', border: 0, cursor: 'pointer' }}
                    onClick={() => { close(); void marcar(n.id).then(() => window.location.assign(destino(n))); }}
                  >
                    <span className="ax-notif__chip"><Icon name="bell" /></span>
                    <span className="ax-notif__body">
                      <span className="ax-notif__title">{n.titulo}</span>
                      <span className="ax-notif__text">{n.mensaje}</span>
                      <span className="ax-notif__time">{hace(n.createdAt)}</span>
                    </span>
                    {!n.leida && <span className="ax-notif__dot" aria-hidden="true" />}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Dropdown>
  );
}
