'use client';
/*
 * «Ver en mi calendario»: suscribe la agenda propia (reuniones, tareas y próximas acciones de lo que tengo asignado) en
 * Google Calendar, Outlook o el calendario del celular. El enlace es privado (GET /crm/global/calendario da el token).
 */
import { useEffect, useState } from 'react';
import { api, API_URL } from '@/lib/api';
import { Dropdown } from '@/components/Dropdown';
import { BotonCopiar } from '@/components/ui';

export function SuscribirCalendario() {
  const [url, setUrl] = useState('');
  useEffect(() => {
    api.get<{ token: string }>('/crm/global/calendario', { marcaId: null })
      .then((d) => setUrl(`${API_URL}/public/crm/calendario/${d.token}.ics`))
      .catch(() => setUrl(''));
  }, []);
  if (!url) return null;

  const webcal = url.replace(/^https?:/, 'webcal:');
  const opciones = [
    { texto: 'Google Calendar', href: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}` },
    { texto: 'Outlook', href: `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(url)}&name=${encodeURIComponent('CRM FPTecnologi')}` },
    { texto: 'iPhone, Mac o Android', href: webcal },
  ];

  return (
    <Dropdown
      className="ax-dropdown"
      panelClassName="ax-menu"
      panelRole="dialog"
      panelAriaLabel="Ver la agenda en mi calendario"
      trigger={({ open, triggerProps }) => (
        <button type="button" className="ax-btn ax-btn--secondary" {...triggerProps} aria-expanded={open}>
          <span className="ax-btn__label">Ver en mi calendario</span>
        </button>
      )}
    >
      <div className="flex flex-col gap-3" style={{ padding: 'var(--ax-space-4)', width: 'min(320px, calc(100vw - 32px))' }}>
        <p className="text-sm">Tus reuniones, tareas y próximas acciones aparecen solas en tu calendario y se actualizan cada hora.</p>
        <div className="flex flex-col gap-2">
          {opciones.map((o) => (
            <a key={o.texto} className="ax-btn ax-btn--secondary ax-btn--block" href={o.href} target="_blank" rel="noopener noreferrer">{o.texto}</a>
          ))}
          <BotonCopiar texto={url} etiqueta="Copiar enlace del calendario" />
        </div>
        <p className="text-xs text-suave">El enlace es personal: no lo compartas. Si se filtra, cambia tu contraseña y el enlace anterior deja de funcionar.</p>
      </div>
    </Dropdown>
  );
}
