'use client';
import { useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import { copiar } from '@/lib/porMarca';
import { useAuth } from '@/lib/auth';
import { colorMarca, useMarcaPantalla } from '@/lib/marcaPantalla';

export function Encabezado({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    // Mismo encabezado de página que el dashboard (PageHead), sin migas: el CRM tiene un solo nivel.
    <div className="ax-page-head">
      <div className="ax-page-head__row">
        <div>
          <h1 className="ax-page-head__title">{titulo}</h1>
          {children && <p className="ax-page-head__subtitle">{children}</p>}
        </div>
      </div>
    </div>
  );
}

/** Botón que copia un enlace y confirma con «Copiado» durante un momento. */
export function BotonCopiar({ texto, etiqueta = 'Copiar enlace' }: { texto: string; etiqueta?: string }) {
  const [hecho, setHecho] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        if (await copiar(texto)) { setHecho(true); setTimeout(() => setHecho(false), 1600); }
      }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-linea bg-surface px-2.5 py-1.5 text-sm font-medium hover:bg-fondo"
    >
      {hecho ? <Check className="size-4 text-emerald-600" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      <span aria-live="polite">{hecho ? 'Copiado' : etiqueta}</span>
    </button>
  );
}

/** Etiqueta de marca: punto (o logo) con el color de la marca + nombre. Va en cada fila que junta varias marcas. */
export function EtiquetaMarca({ nombre, color, logo }: { nombre: string; color?: string | null; logo?: string | null }) {
  const c = color || 'var(--ax-accent)';
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium"
      style={{ background: `color-mix(in srgb, ${c} 12%, transparent)`, color: 'var(--ax-text-strong)' }}
    >
      {logo
        ? <img src={logo} alt="" width={14} height={14} style={{ objectFit: 'contain', borderRadius: 3 }} />
        : <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', background: c }} />}
      {nombre}
    </span>
  );
}

/**
 * Barra «Marca:» arriba de las pantallas que trabajan sobre una marca a la vez (las copiadas del dashboard).
 * Cambiarla recarga la pantalla con esa marca. Con una sola marca solo la muestra.
 */
export function BarraMarca({ texto = 'Trabajando con' }: { texto?: string }) {
  const { marcas } = useAuth();
  const { marcaId, elegir } = useMarcaPantalla();
  if (marcas.length === 0) return null;
  return (
    <div role="group" aria-label="Marca de esta pantalla" className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-suave">{texto}</span>
      {marcas.map((m) => {
        const activa = m.marcaId === marcaId;
        const c = colorMarca(m);
        return (
          <button
            key={m.marcaId}
            type="button"
            aria-pressed={activa}
            disabled={marcas.length === 1}
            onClick={() => elegir(m.marcaId)}
            className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium transition-colors"
            style={{
              borderColor: activa ? c : 'var(--ax-border)',
              background: activa ? `color-mix(in srgb, ${c} 14%, var(--ax-surface))` : 'var(--ax-surface)',
              color: 'var(--ax-text-strong)',
              cursor: marcas.length === 1 ? 'default' : 'pointer',
            }}
          >
            <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', background: c }} />
            {m.marca.nombre}
          </button>
        );
      })}
    </div>
  );
}

export function Aviso({ children }: { children: ReactNode }) {
  return <div role="status" className="ax-alert ax-alert--warning"><div className="ax-alert__content"><p className="ax-alert__message">{children}</p></div></div>;
}

export function Vacio({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-linea bg-surface px-6 py-10 text-center text-suave">{children}</p>;
}

export const tarjeta = 'rounded-2xl border border-linea bg-surface p-5 shadow-sm';
