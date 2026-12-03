/*
 * FPTecnologi CRM — cliente HTTP de la API central (apps/api), la misma que usa el dashboard.
 * Pone `Authorization` y `x-marca-id`, renueva el token una vez ante un 401 y desenvuelve { success, data }.
 * A diferencia del dashboard no hay «marca activa»: cada llamada que lo necesita dice de qué marca es.
 */

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/$/, '');

const ACCESS_KEY = 'crm:auth:access';
const REFRESH_KEY = 'crm:auth:refresh';

interface ApiEnvelope<T> {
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

interface Opciones {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  marcaId?: string;
}

function cabeceras(auth: boolean, marcaId?: string, json = true): Record<string, string> {
  const h: Record<string, string> = json ? { 'Content-Type': 'application/json' } : {};
  const token = auth ? tokenStore.access() : null;
  if (token) h.Authorization = `Bearer ${token}`;
  if (marcaId) h['x-marca-id'] = marcaId;
  return h;
}

async function request<T>(path: string, opts: Opciones = {}, reintento = false): Promise<T> {
  const { method = 'GET', body, auth = true, marcaId } = opts;
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: cabeceras(auth, marcaId),
    body: body === undefined ? undefined : JSON.stringify(body),
    // La cookie httpOnly de «dispositivo confiable» vive en el dominio de la API.
    credentials: 'include',
  });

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
  return json?.data as T;
}

/** Descarga un archivo privado (recursos del equipo) con la sesión y lo abre o lo guarda. */
export async function abrirArchivoPrivado(path: string, nombre?: string, reintento = false): Promise<void> {
  const res = await fetch(`${API_URL}${path}`, { headers: cabeceras(true, undefined, false), credentials: 'include' });
  if (res.status === 401 && !reintento && (await renovarToken())) return abrirArchivoPrivado(path, nombre, true);
  if (!res.ok) throw new ApiError('No se pudo abrir el archivo.', res.status);
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement('a');
  a.href = url;
  if (nombre) a.download = nombre; else { a.target = '_blank'; a.rel = 'noopener'; }
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export const api = {
  get: <T>(path: string, opts?: Omit<Opciones, 'method' | 'body'>) => request<T>(path, { ...opts, method: 'GET' }),
  post: <T>(path: string, body?: unknown, opts?: Omit<Opciones, 'method' | 'body'>) => request<T>(path, { ...opts, method: 'POST', body }),
};
