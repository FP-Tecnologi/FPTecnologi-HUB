'use client';
/*
 * Pide lo mismo a cada marca asignada (con su `x-marca-id`) y junta las respuestas: así el CRM muestra todas las marcas
 * a la vez usando los endpoints que ya tiene la API. Si una marca falla (rol sin permiso, error), las demás se muestran.
 */
import { useEffect, useState } from 'react';
import type { MarcaAsignada } from './auth';

export interface PorMarca<T> {
  datos: { marca: MarcaAsignada; valor: T }[];
  fallidas: MarcaAsignada[];
  cargando: boolean;
}

export function usePorMarca<T>(marcas: MarcaAsignada[], pedir: (marcaId: string) => Promise<T>): PorMarca<T> {
  const [estado, setEstado] = useState<PorMarca<T>>({ datos: [], fallidas: [], cargando: true });
  const clave = marcas.map((m) => m.marcaId).join(',');

  useEffect(() => {
    let vigente = true;
    setEstado((e) => ({ ...e, cargando: true }));
    void Promise.allSettled(marcas.map((m) => pedir(m.marcaId))).then((res) => {
      if (!vigente) return;
      const datos: PorMarca<T>['datos'] = [];
      const fallidas: MarcaAsignada[] = [];
      res.forEach((r, i) => (r.status === 'fulfilled' ? datos.push({ marca: marcas[i], valor: r.value }) : fallidas.push(marcas[i])));
      setEstado({ datos, fallidas, cargando: false });
    });
    return () => { vigente = false; };
    // `pedir` es una función nueva en cada render: la clave de marcas basta para saber cuándo volver a pedir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  return estado;
}

/** Copia al portapapeles; devuelve si pudo. */
export async function copiar(texto: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(texto); return true; } catch { return false; }
}

export const urlWeb = (dominio?: string | null) => (dominio ? (/^https?:\/\//.test(dominio) ? dominio : `https://${dominio}`) : null);
