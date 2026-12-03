'use client';
/* Registra el service worker (solo en producción) y avisa cuando no hay internet o se está viendo una copia guardada. */
import { useEffect, useState } from 'react';
import { EVENTO_COPIA } from '@/lib/offline';

export function EstadoConexion() {
  const [sinRed, setSinRed] = useState(false);
  const [guardado, setGuardado] = useState<number | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
    const estado = () => { setSinRed(!navigator.onLine); if (navigator.onLine) setGuardado(null); };
    const copia = (e: Event) => setGuardado((e as CustomEvent<number | null>).detail);
    estado();
    window.addEventListener('online', estado);
    window.addEventListener('offline', estado);
    window.addEventListener(EVENTO_COPIA, copia);
    return () => { window.removeEventListener('online', estado); window.removeEventListener('offline', estado); window.removeEventListener(EVENTO_COPIA, copia); };
  }, []);

  if (!sinRed && !guardado) return null;
  return (
    <div role="status" style={{ position: 'fixed', insetInline: 16, insetBlockEnd: 16, zIndex: 1000, marginInline: 'auto', maxInlineSize: 520, padding: '10px 16px', borderRadius: 12, textAlign: 'center', fontSize: 'var(--ax-text-sm)', background: '#5c4300', color: '#fff3cc' }}>
      Sin conexión{guardado ? ` · ves datos guardados (${new Date(guardado).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' })})` : ''} — Los cambios necesitan internet.
    </div>
  );
}
