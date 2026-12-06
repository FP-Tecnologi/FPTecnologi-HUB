'use client';
/*
 * Tutorial guiado: resalta partes de la pantalla y las explica paso a paso (textos en ./pasos.ts). Se abre solo la
 * primera vez que se entra a cada módulo (se recuerda en el equipo) y se repite con el botón de la cabecera.
 * La primera vez en el CRM, Inicio abre antes una bienvenida con el nombre del usuario.
 * Interactivo: tocar lo resaltado, las flechas del teclado o los puntos de avance mueven el recorrido.
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { usePathname } from 'next/navigation';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { useAuth } from '@/lib/auth';
import { Icon } from '@/components/Icon';
import { TUTORIALES, type Paso } from './pasos';

const EVENTO = 'crm:tutorial';
const EVENTO_VIDEO = 'crm:video';
const BIENVENIDA = 'crm:bienvenida';
const clave = (ruta: string) => `crm:tutorial:${ruta}`;

const leer = (k: string) => { try { return window.localStorage.getItem(k) === '1'; } catch { return true; /* sin almacenamiento: no se abre solo */ } };
const marcar = (k: string) => { try { window.localStorage.setItem(k, '1'); } catch { /* sin almacenamiento */ } };

export function BotonTutorial() {
  const ruta = (usePathname() || '').replace(/\/$/, '');
  if (!TUTORIALES[ruta]) return null;
  return (
    <button type="button" data-tutorial="abrir" className="ax-btn ax-btn--secondary ax-btn--sm" onClick={() => window.dispatchEvent(new Event(EVENTO))}>
      Tutorial
    </button>
  );
}

/** Video tutorial (unos 6 min en 3 partes, voz y subtítulos; fuente en video/tutorial-crm) en un <dialog> nativo; también lo abre la bienvenida. */
export function BotonVideo() {
  const dialogo = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const abrir = () => { dialogo.current?.showModal(); void video.current?.play().catch(() => {}); };
    window.addEventListener(EVENTO_VIDEO, abrir);
    return () => window.removeEventListener(EVENTO_VIDEO, abrir);
  }, []);
  return (
    <>
      <button type="button" className="ax-btn ax-btn--secondary ax-btn--sm" onClick={() => window.dispatchEvent(new Event(EVENTO_VIDEO))}>
        Video
      </button>
      <dialog ref={dialogo} className="crm-video" aria-label="Video tutorial del CRM" onClose={() => video.current?.pause()}
        onClick={(e) => { if (e.target === e.currentTarget) dialogo.current?.close(); }}
        style={{ width: 'min(960px, 94vw)', padding: 0, border: 0, borderRadius: 'var(--ax-radius-xl)', background: '#000', overflow: 'hidden' }}>
        <video ref={video} src="/tutorial/tutorial-crm.mp4" poster="/tutorial/tutorial-crm.jpg" controls playsInline preload="none" style={{ display: 'block', width: '100%' }} />
        <form method="dialog" style={{ position: 'absolute', top: 8, right: 8 }}>
          <button className="ax-btn ax-btn--secondary ax-btn--sm" aria-label="Cerrar video">Cerrar</button>
        </form>
      </dialog>
    </>
  );
}

function buscar(p: Paso): HTMLElement | null {
  const visible = (e: HTMLElement) => e.getClientRects().length > 0 && e.getBoundingClientRect().right > 0;
  if (p.sel) return [...document.querySelectorAll<HTMLElement>(p.sel)].find(visible) ?? null;
  if (p.boton) return [...document.querySelectorAll<HTMLElement>('main button, main a')].find((e) => e.textContent?.includes(p.boton!) && visible(e)) ?? null;
  return null;
}

const AREAS = [
  { icono: 'diamond', titulo: 'Ventas', texto: 'Embudo y oportunidades: cada cliente con su etapa y su próxima acción.' },
  { icono: 'book', titulo: 'Agenda', texto: 'Llamadas, reuniones y tareas, con avisos para que nada se pase.' },
  { icono: 'world', titulo: 'Campañas', texto: 'Landing pages y correos listos para tus clientes.' },
  { icono: 'folders', titulo: 'Material', texto: 'Presentaciones, folletos y tu tarjeta digital.' },
];

/** Primera vez en el CRM: saludo con el nombre y qué hay en cada parte, antes del recorrido. */
function Bienvenida({ nombre, onEmpezar, onCerrar }: { nombre: string; onEmpezar: () => void; onCerrar: () => void }) {
  const caja = useRef<HTMLDivElement>(null);
  useFocusTrap(caja, true, 'button');
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') onCerrar(); };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  }, [onCerrar]);

  return (
    <div className="crm-tour-fondo" style={{ position: 'fixed', inset: 0, zIndex: 2000, background: 'rgb(0 0 0 / .6)', display: 'grid', placeItems: 'center', padding: 16, overflowY: 'auto' }}>
      <div ref={caja} role="dialog" aria-modal="true" aria-labelledby="bienvenida-titulo" className="ax-card crm-tour-entra" style={{ width: '100%', maxWidth: 560, borderRadius: 'var(--ax-radius-xl)', overflow: 'hidden' }}>
        <div style={{ background: 'linear-gradient(135deg, var(--ax-accent) 0%, var(--ax-accent-hover) 100%)', color: '#fff', padding: '28px 28px 24px' }}>
          <p style={{ fontSize: 'var(--ax-text-sm)', opacity: 0.9, fontWeight: 600, letterSpacing: '.02em' }}>CRM comercial · FPTecnologi</p>
          <h2 id="bienvenida-titulo" style={{ fontFamily: 'var(--ax-font-display)', fontSize: 'clamp(1.6rem, 4vw, 2.1rem)', fontWeight: 700, lineHeight: 1.15, marginTop: 6 }}>
            ¡Hola, {nombre}! <span aria-hidden="true" className="crm-tour-saludo">👋</span>
          </h2>
          <p style={{ marginTop: 8, fontSize: 'var(--ax-text-md, 1rem)', lineHeight: 1.5, opacity: 0.95 }}>
            Te damos la bienvenida. Aquí llevas tus ventas de principio a fin. Esto es lo que vas a encontrar:
          </p>
        </div>
        <div className="ax-card__body flex flex-col gap-5" style={{ padding: 24 }}>
          <ul style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, listStyle: 'none', padding: 0 }}>
            {AREAS.map((a, n) => (
              <li key={a.titulo} className="crm-tour-entra" style={{ animationDelay: `${120 + n * 80}ms`, display: 'flex', gap: 12, alignItems: 'flex-start', padding: 12, borderRadius: 12, background: 'var(--ax-accent-wash, var(--ax-surface-subtle))' }}>
                <span style={{ flex: 'none', display: 'grid', placeItems: 'center', width: 36, height: 36, borderRadius: 10, background: 'var(--ax-accent)', color: '#fff' }}>
                  <Icon name={a.icono} width={20} height={20} />
                </span>
                <span>
                  <b style={{ display: 'block', color: 'var(--ax-text-strong)' }}>{a.titulo}</b>
                  <span style={{ fontSize: 'var(--ax-text-sm)', color: 'var(--ax-text-muted)', lineHeight: 1.45 }}>{a.texto}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button type="button" className="ax-btn ax-btn--ghost" onClick={onCerrar}>Ahora no</button>
            <span className="flex flex-wrap gap-2">
              <button type="button" className="ax-btn ax-btn--secondary ax-btn--lg" onClick={() => { onCerrar(); window.dispatchEvent(new Event(EVENTO_VIDEO)); }}>Ver el video</button>
              <button type="button" className="ax-btn ax-btn--primary ax-btn--lg" onClick={onEmpezar}>Hacer el recorrido (1 min)</button>
            </span>
          </div>
          <p style={{ fontSize: 'var(--ax-text-xs)', color: 'var(--ax-text-subtle)' }}>
            Puedes repetirlo cuando quieras con los botones «Tutorial» y «Video» de arriba. Cada módulo tiene el suyo.
          </p>
        </div>
      </div>
    </div>
  );
}

export function Tutorial() {
  const ruta = (usePathname() || '').replace(/\/$/, '');
  const { usuario } = useAuth();
  const nombre = (usuario?.nombre || '').trim().split(/\s+/)[0] || 'equipo';
  const pasos = TUTORIALES[ruta];
  const [i, setI] = useState<number | null>(null);
  const [hola, setHola] = useState(false);
  const [caja, setCaja] = useState<DOMRect | null>(null);
  const tarjeta = useRef<HTMLDivElement>(null);
  const abierto = i !== null && !!pasos?.[i];
  useFocusTrap(tarjeta, abierto, 'button');

  // Primera visita (tras un momento, para que la pantalla ya haya cargado) y botón «Tutorial».
  useEffect(() => {
    setI(null);
    setHola(false);
    if (!pasos) return;
    const primera = ruta === '/inicio' && !leer(BIENVENIDA);
    const t = leer(clave(ruta)) && !primera ? undefined : window.setTimeout(() => (primera ? setHola(true) : setI(0)), 900);
    const abrir = () => { setHola(false); setI(0); };
    window.addEventListener(EVENTO, abrir);
    return () => { window.clearTimeout(t); window.removeEventListener(EVENTO, abrir); };
  }, [ruta, pasos]);

  const cerrar = () => {
    marcar(clave(ruta));
    setI(null);
  };
  const ir = (n: number) => (pasos && n >= pasos.length ? cerrar() : setI(Math.max(0, n)));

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
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cerrar();
      else if (e.key === 'ArrowRight') ir(i! + 1);
      else if (e.key === 'ArrowLeft' && i! > 0) ir(i! - 1);
    };
    document.addEventListener('keydown', tecla);
    return () => document.removeEventListener('keydown', tecla);
  });

  if (hola) {
    return (
      <Bienvenida
        nombre={nombre}
        onEmpezar={() => { marcar(BIENVENIDA); setHola(false); setI(0); }}
        onCerrar={() => { marcar(BIENVENIDA); marcar(clave(ruta)); setHola(false); }}
      />
    );
  }
  if (!abierto) return null;

  const paso = pasos[i];
  const ultimo = i === pasos.length - 1;
  const conNombre = (t: string) => t.replaceAll('{nombre}', nombre);

  // La explicación va junto a lo resaltado: debajo si cabe, si no encima; sin resaltar, al centro.
  const ancho = Math.min(400, window.innerWidth - 32);
  let pos: CSSProperties = { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };
  if (caja) {
    const left = Math.min(Math.max(16, caja.left + caja.width / 2 - ancho / 2), window.innerWidth - ancho - 16);
    const abajo = window.innerHeight - caja.bottom;
    pos = abajo > 260 || abajo > caja.top
      ? { top: Math.min(caja.bottom + 14, window.innerHeight - 240), left }
      : { bottom: Math.min(window.innerHeight - caja.top + 14, window.innerHeight - 240), left };
  }

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2000, background: caja ? 'transparent' : 'rgb(0 0 0 / .6)' }}>
      {caja && (
        <button type="button" aria-label="Siguiente paso" onClick={() => ir(i + 1)} className="crm-tour-foco"
          style={{ position: 'fixed', top: caja.top - 6, left: caja.left - 6, width: caja.width + 12, height: caja.height + 12, borderRadius: 12, border: '2px solid var(--ax-accent)', background: 'transparent', cursor: 'pointer', boxShadow: '0 0 0 100vmax rgb(0 0 0 / .6)' }} />
      )}
      <div ref={tarjeta} key={i} role="dialog" aria-modal="true" aria-labelledby="tutorial-titulo" aria-describedby="tutorial-texto"
        className="ax-card crm-tour-entra" style={{ position: 'fixed', width: ancho, borderRadius: 'var(--ax-radius-xl)', ...pos }}>
        <div style={{ height: 4, background: 'var(--ax-border)', borderRadius: '999px 999px 0 0', overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${((i + 1) / pasos.length) * 100}%`, background: 'var(--ax-accent)', transition: 'width .3s ease' }} />
        </div>
        <div className="ax-card__body flex flex-col gap-3" style={{ padding: 20 }}>
          <p className="text-sm text-suave" aria-live="polite">Paso {i + 1} de {pasos.length}</p>
          <h2 id="tutorial-titulo" className="text-xl! font-semibold" style={{ color: 'var(--ax-text-strong)', lineHeight: 1.25 }}>{conNombre(paso.titulo)}</h2>
          <p id="tutorial-texto" style={{ fontSize: '1rem', lineHeight: 1.55 }}>{conNombre(paso.texto)}</p>
          {caja && !ultimo && <p className="text-sm text-suave">Toca lo resaltado o usa las flechas ← → para avanzar.</p>}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1" role="group" aria-label="Ir a un paso">
              {pasos.map((_, n) => (
                <button key={n} type="button" onClick={() => ir(n)} aria-label={`Paso ${n + 1}`} aria-current={n === i ? 'step' : undefined}
                  style={{ width: n === i ? 22 : 10, height: 10, borderRadius: 999, border: 0, padding: 0, cursor: 'pointer', background: n <= i ? 'var(--ax-accent)' : 'var(--ax-border)', transition: 'width .2s ease' }} />
              ))}
            </div>
            <div className="flex gap-2">
              <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" onClick={cerrar}>Salir</button>
              {i > 0 && <button type="button" className="ax-btn ax-btn--secondary ax-btn--sm" onClick={() => ir(i - 1)}>Anterior</button>}
              <button type="button" className="ax-btn ax-btn--primary ax-btn--sm" onClick={() => ir(i + 1)}>{ultimo ? '¡Listo!' : 'Siguiente'}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
