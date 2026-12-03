/*
 * Alertas de seguimiento (GET /crm/global/alertas): reuniones, tareas y próximas acciones vencidas o de hoy, oportunidades
 * sin movimiento y cierres cercanos de todas las marcas asignadas. Las usan la campana del encabezado y el Inicio.
 */
import { api } from './api';

export interface Alerta { clave: string; tipo: string; texto: string; fecha: string; oportunidadId: string; oportunidad: string; marcaId: string; marca: string }
export type GrupoAlerta = 'vencidas' | 'hoy' | 'sinMovimiento' | 'cierres';
export type Alertas = Record<GrupoAlerta, { total: number; items: Alerta[] }>;

export const GRUPOS: { clave: GrupoAlerta; titulo: string; tono: string }[] = [
  { clave: 'vencidas', titulo: 'Vencidas', tono: 'var(--ax-danger-500)' },
  { clave: 'hoy', titulo: 'Para hoy', tono: 'var(--ax-accent)' },
  { clave: 'sinMovimiento', titulo: 'Sin movimiento hace 7 días o más', tono: 'var(--ax-warning-500)' },
  { clave: 'cierres', titulo: 'Cierres en 7 días o atrasados', tono: 'var(--ax-warning-500)' },
];

export const leerAlertas = () => api.get<Alertas>('/crm/global/alertas', { marcaId: null });
export const enlaceOportunidad = (a: Alerta) => `/oportunidades/?id=${a.oportunidadId}&marca=${a.marcaId}`;

/** El cierre estimado es una fecha sin hora (UTC); el resto lleva hora local. */
export const cuando = (a: Alerta) =>
  new Date(a.fecha).toLocaleDateString('es-PE', { day: 'numeric', month: 'short', ...(a.tipo === 'Cierre estimado' ? { timeZone: 'UTC' } : {}) });
