'use client';
/*
 * Puente para las pantallas copiadas del dashboard: exponen `useAuth()` con los nombres del dashboard (user, marcas,
 * activeMarcaId…). Aquí `activeMarcaId` es la marca de la pantalla (<BarraMarca>), no una marca activa global.
 * Así se copian casi sin tocar. Código nuevo del CRM: usar `@/lib/auth` y `@/lib/marcaPantalla`.
 */
import { useAuth as useSesion } from '@/lib/auth';
import { useMarcaPantalla } from '@/lib/marcaPantalla';

export { ApiError } from '@/lib/api';
export type { MarcaAsignada } from '@/lib/auth';

export function useAuth() {
  const s = useSesion();
  const p = useMarcaPantalla();
  return {
    user: s.usuario,
    marcas: s.marcas,
    activeMarcaId: p.marcaId,
    /** El segundo argumento (opciones del dashboard) no aplica en el CRM. */
    setActiveMarcaId: (id: string, _opts?: unknown) => p.elegir(id),
    /** El CRM siempre es la vista comercial. */
    comercialMode: true,
    esComercial: true,
    adminMode: false,
    logout: s.salir,
  };
}
