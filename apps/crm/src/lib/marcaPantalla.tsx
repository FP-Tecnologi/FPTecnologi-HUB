'use client';
/*
 * Marca de la pantalla. El CRM no tiene marca activa global: las listas propias juntan todas las marcas, pero las pantallas
 * copiadas del dashboard (recursos, folletos, tarjetas, CRM, landings, mailing) trabajan sobre una marca a la vez.
 * <BarraMarca> la elige arriba de esas pantallas (con su color) y la API la usa cuando una llamada no dice su marca.
 * Se recuerda en este equipo (crm:marca) para no elegirla cada vez.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { setMarcaPantalla } from './api';
import { useAuth, type MarcaAsignada } from './auth';

const KEY = 'crm:marca';

interface Valor {
  marcaId: string | null;
  marca: MarcaAsignada | null;
  elegir: (id: string) => void;
}
const Ctx = createContext<Valor | null>(null);

export function MarcaPantallaProvider({ children }: { children: ReactNode }) {
  const { marcas } = useAuth();
  const [elegida, setElegida] = useState<string | null>(null);

  useEffect(() => {
    try { setElegida(window.localStorage.getItem(KEY)); } catch { /* sin almacenamiento */ }
  }, []);

  // Si la guardada ya no está asignada, la primera.
  const marca = marcas.find((m) => m.marcaId === elegida) ?? marcas[0] ?? null;
  const marcaId = marca?.marcaId ?? null;
  // Se fija en el render (no en un efecto): los efectos de las pantallas hijas corren antes que los del padre.
  setMarcaPantalla(marcaId);

  const elegir = useCallback((id: string) => {
    setMarcaPantalla(id);
    setElegida(id);
    try { window.localStorage.setItem(KEY, id); } catch { /* sin almacenamiento */ }
  }, []);

  const valor = useMemo(() => ({ marcaId, marca, elegir }), [marcaId, marca, elegir]);
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useMarcaPantalla() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useMarcaPantalla fuera de <MarcaPantallaProvider>');
  return v;
}

/** Color de la marca; si no tiene, el acento del sistema. */
export const colorMarca = (m?: MarcaAsignada | null) => m?.marca.colorPrimario || 'var(--ax-accent)';
