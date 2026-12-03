/*
 * FPTecnologi CRM — cliente HTTP de la API central (apps/api), la misma que usa el dashboard.
 * Pone `Authorization` y `x-marca-id`, renueva el token una vez ante un 401 y desenvuelve { success, data }.
 * No hay «marca activa» global: cada llamada puede decir su marca (`marcaId`). Las pantallas copiadas del dashboard, que
 * trabajan sobre una marca, usan la «marca de la pantalla» (setMarcaPantalla, la elige <BarraMarca>) cuando no la dicen.
 */

import { EVENTO_COPIA, guardarCopia, leerCopia, sePuedeGuardar } from './offline';

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/$/, '');

const ACCESS_KEY = 'crm:auth:access';
const REFRESH_KEY = 'crm:auth:refresh';

export interface ApiEnvelope<T> {
  success: boolean;
  statusCode: number;
  data?: T;
  message?: string | string[];
}

export class ApiError extends Error {
  constructor(message: string, readonly statusCode: number) {
    super(message);
  }
}

function leer(key: string): string | null {
  try { return typeof window === 'undefined' ? null : window.localStorage.getItem(key); } catch { return null; }
}
function escribir(key: string, value: string | null) {
  try {
    if (typeof window === 'undefined') return;
    if (value === null) window.localStorage.removeItem(key); else window.localStorage.setItem(key, value);
  } catch { /* sin almacenamiento */ }
}

export const tokenStore = {
  access: () => leer(ACCESS_KEY),
  refresh: () => leer(REFRESH_KEY),
  set(access: string, refresh: string) { escribir(ACCESS_KEY, access); escribir(REFRESH_KEY, refresh); },
  clear() { escribir(ACCESS_KEY, null); escribir(REFRESH_KEY, null); },
};

let renovando: Promise<boolean> | null = null;
function renovarToken(): Promise<boolean> {
  const refreshToken = tokenStore.refresh();
  if (!refreshToken) return Promise.resolve(false);
  renovando ??= fetch(`${API_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
    credentials: 'include',
  })
    .then(async (res) => {
      if (!res.ok) return false;
      const json = (await res.json()) as ApiEnvelope<{ accessToken: string; refreshToken: string }>;
      if (!json.success || !json.data) return false;
      tokenStore.set(json.data.accessToken, json.data.refreshToken);
      return true;
    })
    .catch(() => false)
    .finally(() => { renovando = null; });
  return renovando;
}

/** Sesión vencida y sin forma de renovarla: la app escucha este evento y manda a /ingresar. */
export const EVENTO_SESION_CERRADA = 'crm:sesion-cerrada';

export interface Opciones {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  /** Marca de esta llamada. Sin ella se usa la marca de la pantalla; `null` = sin marca. */
  marcaId?: string | null;
  signal?: AbortSignal;
}

/** Marca de la pantalla abierta (la elige <BarraMarca>). Solo la usan las llamadas que no dicen su marca. */
let marcaPantalla: string | null = null;
export const setMarcaPantalla = (id: string | null) => { marcaPantalla = id; };
/**
 * Marca forzada (nombre del dashboard): la ficha de una oportunidad de otra marca la fija mientras está abierta y la suelta
 * con `null`. Manda sobre la marca de la pantalla, sin pisarla.
 */
let marcaForzada: string | null = null;
export const setMarcaForzada = (id: string | null) => { marcaForzada = id; };

function cabeceras(auth: boolean, marcaId?: string | null, json = true): Record<string, string> {
  const h: Record<string, string> = json ? { 'Content-Type': 'application/json' } : {};
  const token = auth ? tokenStore.access() : null;
  if (token) h.Authorization = `Bearer ${token}`;
  const marca = marcaId === undefined ? (marcaForzada ?? marcaPantalla) : marcaId;
  if (marca) h['x-marca-id'] = marca;
  return h;
}

export const esErrorDeRed = (e: unknown) => e instanceof TypeError;

async function request<T>(path: string, opts: Opciones = {}, reintento = false): Promise<T> {
  const { method = 'GET', body, auth = true, marcaId, signal } = opts;
  // Con FormData el navegador arma el Content-Type (multipart + boundary): no se fija a mano.
  const esForm = typeof FormData !== 'undefined' && body instanceof FormData;
  const headers = cabeceras(auth, marcaId, !esForm);
  // Copia local para consultar sin internet: una por consulta y marca (se borra al cerrar sesión).
  const clave = method === 'GET' && auth && sePuedeGuardar(path) ? `${headers['x-marca-id'] ?? ''} ${path}` : null;
  const avisar = (guardado: number | null) => { if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent(EVENTO_COPIA, { detail: guardado })); };
  const desdeCopia = async () => {
    const copia = clave ? await leerCopia<T>(clave) : undefined;
    if (copia) avisar(copia.guardado);
    return copia;
  };
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : esForm ? (body as FormData) : JSON.stringify(body),
    signal,
    // La cookie httpOnly de «dispositivo confiable» vive en el dominio de la API.
    credentials: 'include',
    });
  } catch (e) {
    if (signal?.aborted) throw e;
    const copia = await desdeCopia();
    if (copia) return copia.datos;
    throw new ApiError(method === 'GET' ? 'Sin conexión: esto todavía no estaba guardado en este equipo.' : 'Sin conexión: el cambio no se guardó. Inténtalo cuando vuelva el internet.', 0);
  }
  // Servidor caído o reiniciando: mejor la copia que un error.
  if ([502, 503, 504].includes(res.status)) {
    const copia = await desdeCopia();
    if (copia) return copia.datos;
  }

  if (res.status === 401 && auth && !reintento) {
    if (await renovarToken()) return request<T>(path, opts, true);
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENTO_SESION_CERRADA));
  }

  let json: ApiEnvelope<T> | null = null;
  try { json = (await res.json()) as ApiEnvelope<T>; } catch { /* cuerpo vacío */ }

  if (!res.ok || json?.success === false) {
    const m = json?.message;
    throw new ApiError(m ? (Array.isArray(m) ? m.join(', ') : m) : `Error ${res.status}`, json?.statusCode ?? res.status);
  }
  if (clave) { void guardarCopia(clave, json?.data); avisar(null); }
  return json?.data as T;
}

/** Descarga un archivo privado (recursos del equipo): no tiene URL pública, un enlace directo no llevaría el token. */
export async function obtenerArchivoPrivado(path: string, marcaId?: string | null, reintento = false): Promise<Blob> {
  const res = await fetch(`${API_URL}${path}`, { headers: cabeceras(true, marcaId, false), credentials: 'include' });
  if (res.status === 401 && !reintento && (await renovarToken())) return obtenerArchivoPrivado(path, marcaId, true);
  if (!res.ok) throw new ApiError('No se pudo abrir el archivo.', res.status);
  return res.blob();
}

/** Abre un archivo privado en otra pestaña o, con `nombre`, lo guarda. */
export async function abrirArchivoPrivado(path: string, nombre?: string): Promise<void> {
  const url = URL.createObjectURL(await obtenerArchivoPrivado(path));
  const a = document.createElement('a');
  a.href = url;
  if (nombre) a.download = nombre; else { a.target = '_blank'; a.rel = 'noopener'; }
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

type O = Omit<Opciones, 'method' | 'body'>;
export const api = {
  get: <T>(path: string, opts?: O) => request<T>(path, { ...opts, method: 'GET' }),
  post: <T>(path: string, body?: unknown, opts?: O) => request<T>(path, { ...opts, method: 'POST', body }),
  patch: <T>(path: string, body?: unknown, opts?: O) => request<T>(path, { ...opts, method: 'PATCH', body }),
  put: <T>(path: string, body?: unknown, opts?: O) => request<T>(path, { ...opts, method: 'PUT', body }),
  delete: <T>(path: string, opts?: O) => request<T>(path, { ...opts, method: 'DELETE' }),
};
