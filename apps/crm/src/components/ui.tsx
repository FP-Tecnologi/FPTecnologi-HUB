'use client';
import { useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';
import { copiar } from '@/lib/porMarca';

export function Encabezado({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <header className="flex flex-col gap-1">
      <h1 className="text-2xl! font-semibold tracking-tight">{titulo}</h1>
      {children && <p className="max-w-2xl text-suave">{children}</p>}
    </header>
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

export function EtiquetaMarca({ nombre }: { nombre: string }) {
  return <span className="inline-block rounded-md bg-brand/10 px-2 py-0.5 text-xs font-medium text-brand-dark">{nombre}</span>;
}

export function Aviso({ children }: { children: ReactNode }) {
  return <div role="status" className="ax-alert ax-alert--warning"><div className="ax-alert__content"><p className="ax-alert__message">{children}</p></div></div>;
}

export function Vacio({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-linea bg-surface px-6 py-10 text-center text-suave">{children}</p>;
}

export const tarjeta = 'rounded-2xl border border-linea bg-surface p-5 shadow-sm';
