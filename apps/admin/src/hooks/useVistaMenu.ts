'use client';
/*
 * FPTecnologi-HUB — la vista en la que está el usuario (Administración o una marca) tal como la necesitan el
 * menú lateral, la barra del celular y el buscador.
 */
import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';

/** Contexto para `visibleEnDashboard`: rol, vista y marca con la que se filtran los módulos. */
export function useVistaMenu() {
  const { marcas, activeMarcaId, adminMode, esSuperAdmin } = useAuth();
  return useMemo(() => {
    const activa = adminMode ? undefined : marcas.find((m) => m.marcaId === activeMarcaId);
    const roleName = esSuperAdmin && adminMode ? 'admin' : adminMode ? (marcas[0]?.rol.nombre ?? null) : (activa?.rol.nombre ?? null);
    return { roleName, adminMode, marcaNombre: activa?.marca.nombre ?? null };
  }, [marcas, activeMarcaId, adminMode, esSuperAdmin]);
}

/** Antes de abrir un aviso: pasa a la marca a la que pertenece, para que el módulo muestre sus datos. */
export function useMarcaDelAviso() {
  const { marcas, activeMarcaId, setActiveMarcaId } = useAuth();
  return (marcaId: string | null | undefined) => {
    if (marcaId && marcaId !== activeMarcaId && marcas.some((m) => m.marcaId === marcaId)) setActiveMarcaId(marcaId);
  };
}
