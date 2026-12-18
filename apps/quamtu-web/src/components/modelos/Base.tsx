/*
 * Propuestas de portada en blanco (/modelos) para elegir diseño. No indexan ni salen en el menú.
 * Cuando se elija una, pasa a src/app/page.tsx y esta carpeta se borra.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ClipboardList, MessageCircle } from 'lucide-react';
import { waUrl } from '@/lib/contacto';
import { EQUIPOS, type Equipo } from '@/lib/equipos';

export const MODELOS = [
  { id: 'a', nombre: 'Corporativo', nota: 'Sobrio e institucional: pensado para quien compra con factura.' },
  { id: 'b', nombre: 'Catálogo', nota: 'Los equipos primero: se ve qué hay y se cotiza al toque.' },
  { id: 'c', nombre: 'Ficha técnica', nota: 'Tipografía grande y tablas: decide con datos.' },
];

export const uno = (m: string): Equipo => EQUIPOS.find((e) => e.modelo.includes(m)) ?? EQUIPOS[0];
export const DESTACADOS = ['Turing5 2° Gen Ultra', 'Turing7 14° Gen', 'Turing7 WS Ultra', 'Turing9 WS Ultra'].map(uno);
export const cotizar = (e: Equipo) => `/cotizar?equipo=${encodeURIComponent(e.codigo)}`;

export const azul = 'inline-flex min-h-12 items-center justify-center gap-2 bg-[#1b79ab] px-6 font-display text-sm font-bold text-[#fff] transition-colors hover:bg-[#385cad]';
export const contorno = 'inline-flex min-h-12 items-center justify-center gap-2 border border-[#385cad] px-6 font-display text-sm font-bold text-[#385cad] transition-colors hover:bg-[#f2f6fa]';

export function Botones({ redondo = '' }: { redondo?: string }) {
  return (
    <div className="flex flex-wrap gap-3">
      <Link href="/cotizar" className={`${azul} ${redondo}`}><ClipboardList size={18} aria-hidden /> Solicitar cotización</Link>
      <a href={waUrl('Hola Quamtu, quiero una cotización.')} target="_blank" rel="noreferrer" className={`${contorno} ${redondo}`}><MessageCircle size={18} aria-hidden /> WhatsApp</a>
    </div>
  );
}

/** Lienzo blanco con su propia cabecera y pie; oculta los de la web actual. */
export function Lienzo({ actual, children }: { actual: string; children: ReactNode }) {
  return (
    <div className="tema-claro modelo-blanco min-h-screen bg-[#fff] text-[#4d463f]">
      <style>{`body:has(.modelo-blanco) > header, body:has(.modelo-blanco) > footer { display: none; } html:has(.modelo-blanco) { background: #fff; }`}</style>
      <nav aria-label="Propuestas de diseño" className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1 border-b border-[#d5e0ea] bg-[#f2f6fa] px-4 py-2 text-sm">
        <span className="mr-2 text-[#5f5850]">Propuesta:</span>
        {MODELOS.map((m) => (
          <Link key={m.id} href={`/modelos/${m.id}`} aria-current={m.id === actual ? 'page' : undefined} className="rounded px-3 py-1.5 font-bold text-[#385cad] aria-[current=page]:bg-[#385cad] aria-[current=page]:text-[#fff]">
            {m.id.toUpperCase()} · {m.nombre}
          </Link>
        ))}
        <Link href="/" className="px-3 py-1.5 underline underline-offset-4">Diseño actual</Link>
      </nav>
      <header className="sticky top-0 z-40 border-b border-[#d5e0ea] bg-[#fff]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-color.png" alt="Quamtu" width={140} height={37} className="h-8 w-auto" />
          <nav aria-label="Principal" className="hidden gap-7 font-display text-sm text-[#4d463f] lg:flex">
            {[['/equipos', 'Equipos'], ['/lineas-turing', 'Líneas Turing'], ['/configuraciones', 'Configuraciones'], ['/empresas', 'Empresas'], ['/blog', 'Blog']].map(([h, t]) => (
              <Link key={h} href={h} className="hover:text-[#1b79ab]">{t}</Link>
            ))}
          </nav>
          <Link href="/cotizar" className={`${azul} !min-h-11 !px-4`}>Cotizar</Link>
        </div>
      </header>
      <main id="contenido">{children}</main>
      <footer className="border-t border-[#d5e0ea] px-5 py-8 text-sm">
        <p className="mx-auto max-w-7xl">Quamtu · Jr. Huaraz 1841, Breña, Lima · www.quamtu.com · <Link href="/libro-de-reclamaciones" className="underline">Libro de reclamaciones</Link></p>
      </footer>
    </div>
  );
}
