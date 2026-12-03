'use client';
/*
 * Tutorial guiado: resalta partes de la pantalla y las explica paso a paso (textos en ./pasos.ts). Se abre solo la
 * primera vez que se entra a cada módulo (se recuerda en el equipo) y se repite con el botón de la cabecera.
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { TUTORIALES, type Paso } from './pasos';

const EVENTO = 'crm:tutorial';
const clave = (ruta: string) => `crm:tutorial:${ruta}`;

export function BotonTutorial() {
  const ruta = (usePathname() || '').replace(/\/$/, '');
  if (!TUTORIALES[ruta]) return null;
  return (
    <button type="button" data-tutorial="abrir" className="ax-btn ax-btn--secondary ax-btn--sm" onClick={() => window.dispatchEvent(new Event(EVENTO))}>
      Tutorial
    </button>
  );
}

function buscar(p: Paso): HTMLElement | null {
  const visible = (e: HTMLElement) => e.getClientRects().length > 0 && e.getBoundingClientRect().right > 0;
  if (p.sel) return [...document.querySelectorAll<HTMLElement>(p.sel)].find(visible) ?? null;
  if (p.boton) return [...document.querySelectorAll<HTMLElement>('main button, main a')].find((e) => e.textContent?.includes(p.boton!) && visible(e)) ?? null;
  return null;
}

export function Tutorial() {
  const ruta = (usePathname() || '').replace(/\/$/, '');
  const pasos = TUTORIALES[ruta];
  const [i, setI] = useState<number | null>(null);
  const [caja, setCaja] = useState<DOMRect | null>(null);
  const tarjeta = useRef<HTMLDivElement>(null);
  const abierto = i !== null && !!pasos?.[i];
  useFocusTrap(tarjeta, abierto, 'button');

  // Primera visita (tras un momento, para que la pantalla ya haya cargado) y botón «Tutorial».
  useEffect(() => {
    setI(null);
    if (!pasos) return;
    let visto = true;
    try { visto = window.localStorage.getItem(clave(ruta)) === '1'; } catch { /* sin almacenamiento: no se abre solo */ }
    const t = visto ? undefined : window.setTimeout(() => setI(0), 1200);
    const abrir = () => setI(0);
    window.addEventListener(EVENTO, abrir);
    return () => { window.clearTimeout(t); window.removeEventListener(EVENTO, abrir); };
  }, [ruta, pasos]);

  const cerrar = () => {
    try { window.localStorage.setItem(clave(ruta), '1'); } catch { /* sin almacenamiento */ }
    setI(null);
  };

  useLayoutEffect(() => {
    const paso = i === null ? undefined : pasos?.[i];
    if (!paso) return setCaja(null);
    const el = buscar(paso);
    el?.scrollIntoView({ block: 'center', inline: 'nearest' });
    const medir = () => setCaja(el ? el.getBoundingClientRect() : null);
    medir();
    window.addEventListener('resize', medir);
    window.addEventListener('scroll', medir, true);
    return () => { window.removeEventListener('resize', medir); window.removeEventListener('scroll', medir, true); };
  }, [i, pasos]);

  useEffect(() => {
    if (!abierto) return;
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrar(); };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  });

  if (!abierto) return null;
  const paso = pasos[i];
  const ultimo = i === pasos.length - 1;
  // La explicación va abajo, salvo que lo resaltado esté en la parte baja de la pantalla.
  const arriba = !!caja && caja.top + caja.height / 2 > window.innerHeight * 0.6;

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2000, background: caja ? 'transparent' : 'rgb(0 0 0 / .6)' }}>
      {caja && (
        <div aria-hidden="true" style={{ position: 'fixed', top: caja.top - 6, left: caja.left - 6, width: caja.width + 12, height: caja.height + 12, borderRadius: 12, border: '2px solid var(--ax-accent)', boxShadow: '0 0 0 100vmax rgb(0 0 0 / .6)' }} />
      )}
      <div ref={tarjeta} role="dialog" aria-modal="true" aria-labelledby="tutorial-titulo" aria-describedby="tutorial-texto"
        className="ax-card" style={{ position: 'fixed', left: 16, right: 16, marginInline: 'auto', maxWidth: 440, ...(arriba ? { top: 16 } : { bottom: 16 }) }}>
        <div className="ax-card__body flex flex-col gap-3">
          <p className="text-sm text-suave" aria-live="polite">Paso {i + 1} de {pasos.length}</p>
          <h2 id="tutorial-titulo" className="text-lg! font-semibold">{paso.titulo}</h2>
          <p id="tutorial-texto">{paso.texto}</p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" onClick={cerrar}>Salir</button>
            <div className="flex gap-2">
              {i > 0 && <button type="button" className="ax-btn ax-btn--secondary ax-btn--sm" onClick={() => setI(i - 1)}>Anterior</button>}
              <button type="button" className="ax-btn ax-btn--primary ax-btn--sm" onClick={() => (ultimo ? cerrar() : setI(i + 1))}>{ultimo ? 'Terminar' : 'Siguiente'}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
