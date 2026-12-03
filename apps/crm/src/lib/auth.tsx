'use client';
/*
 * FPTecnologi CRM — sesión. Mismo flujo que el dashboard (login → código por correo o app → tokens), contra la misma API.
 * El CRM trabaja con TODAS las marcas donde el usuario tiene un rol comercial, sin selector de marca.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ApiError, api, EVENTO_SESION_CERRADA, tokenStore } from './api';
import { borrarCopias } from './offline';

export { ApiError } from './api';

export interface MarcaAsignada {
  marcaId: string;
  marca: { id: string; nombre: string; dominioPrincipal?: string | null; colorPrimario?: string | null; logo?: string | null };
  rol: { id: string; nombre: string };
}
export interface Usuario {
  id: string;
  email: string;
  nombre: string;
  avatarUrl?: string | null;
  cargo?: string | null;
}
interface Tokens { accessToken: string; refreshToken: string; usuario: Usuario }
export type ResultadoLogin =
  | { requiresOtp: true; requiresTotp?: false; email: string }
  | { requiresTotp: true; requiresOtp?: false; email: string }
  | (Tokens & { requiresOtp?: false; requiresTotp?: false });

/** Roles que entran al CRM. Los demás (marketing, ventas de tienda, soporte…) siguen en el dashboard. */
export const ROLES_CRM = ['comercial', 'jefe_comercial', 'direccion', 'admin'];

interface AuthValue {
  usuario: Usuario | null;
  /** Marcas con las que trabaja en el CRM (rol comercial, o todas si es super administrador). */
  marcas: MarcaAsignada[];
  cargando: boolean;
  /** Ya se sabe qué marcas tiene (antes de esto no se puede decidir si tiene acceso). */
  marcasListas: boolean;
  /** No se pudieron pedir las marcas por red o por la API: no significa que no tenga acceso. */
  sinConexion: boolean;
  superAdmin: boolean;
  /** Tras editar el perfil: refresca nombre y foto de la sesión. */
  actualizarUsuario: (u: Usuario) => void;
  reintentar: () => Promise<void>;
  // Mismos nombres que el AuthContext del dashboard: las pantallas de ingreso son copia de las suyas.
  login: (email: string, password: string) => Promise<ResultadoLogin>;
  verifyOtp: (email: string, codigo: string, trustDevice?: boolean) => Promise<void>;
  verifyTotp: (email: string, code: string, trustDevice?: boolean) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ sent: true }>;
  confirmPasswordReset: (email: string, codigo: string, newPassword: string) => Promise<void>;
  salir: () => Promise<void>;
}

const Ctx = createContext<AuthValue | null>(null);
const USER_KEY = 'crm:auth:user';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [marcas, setMarcas] = useState<MarcaAsignada[]>([]);
  const [marcasListas, setMarcasListas] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [sinConexion, setSinConexion] = useState(false);
  const [superAdmin, setSuperAdmin] = useState(false);

  const limpiar = useCallback(() => {
    tokenStore.clear();
    void borrarCopias();
    try { window.localStorage.removeItem(USER_KEY); } catch { /* sin almacenamiento */ }
    setUsuario(null);
    setMarcas([]);
    setMarcasListas(false);
    setSinConexion(false);
    setSuperAdmin(false);
  }, []);

  const cargarMarcas = useCallback(async () => {
    try {
      const [lista, seg] = await Promise.all([
        api.get<MarcaAsignada[]>('/usuarios/me/marcas'),
        api.get<{ superAdmin?: boolean }>('/usuarios/me/seguridad').catch(() => ({ superAdmin: false })),
      ]);
      setMarcas(seg.superAdmin ? lista : lista.filter((m) => ROLES_CRM.includes(m.rol.nombre.toLowerCase())));
      setSuperAdmin(!!seg.superAdmin);
      setSinConexion(false);
    } catch (e) {
      setMarcas([]);
      // 401 y 403 son una respuesta sobre la cuenta; lo demás (sin red, 429, 5xx) es un fallo pasajero.
      setSinConexion(!(e instanceof ApiError && (e.statusCode === 401 || e.statusCode === 403)));
    } finally {
      setMarcasListas(true);
    }
  }, []);

  useEffect(() => {
    if (tokenStore.access()) {
      try {
        const guardado = window.localStorage.getItem(USER_KEY);
        if (guardado) setUsuario(JSON.parse(guardado) as Usuario);
      } catch { /* se pide de nuevo al ingresar */ }
      void cargarMarcas();
    } else {
      setMarcasListas(true);
    }
    setCargando(false);
    const cerrada = () => limpiar();
    window.addEventListener(EVENTO_SESION_CERRADA, cerrada);
    return () => window.removeEventListener(EVENTO_SESION_CERRADA, cerrada);
  }, [cargarMarcas, limpiar]);

  const completar = useCallback(async (t: Tokens) => {
    await borrarCopias(); // otra persona pudo usar este equipo
    tokenStore.set(t.accessToken, t.refreshToken);
    window.localStorage.setItem(USER_KEY, JSON.stringify(t.usuario));
    setUsuario(t.usuario);
    setMarcasListas(false);
    await cargarMarcas();
  }, [cargarMarcas]);

  const login = useCallback(async (email: string, password: string) => {
    const r = await api.post<ResultadoLogin>('/auth/login', { email, password }, { auth: false });
    if (!r.requiresOtp && !r.requiresTotp) await completar(r);
    return r;
  }, [completar]);

  const verifyOtp = useCallback(async (email: string, codigo: string, trustDevice?: boolean) => {
    await completar(await api.post<Tokens>('/auth/otp/verify', { email, codigo, trustDevice }, { auth: false }));
  }, [completar]);

  const verifyTotp = useCallback(async (email: string, code: string, trustDevice?: boolean) => {
    await completar(await api.post<Tokens>('/auth/totp/verify-login', { email, code, trustDevice }, { auth: false }));
  }, [completar]);

  const requestPasswordReset = useCallback(
    (email: string) => api.post<{ sent: true }>('/auth/password-reset/request', { email }, { auth: false }),
    [],
  );

  const confirmPasswordReset = useCallback(async (email: string, codigo: string, newPassword: string) => {
    await api.post<void>('/auth/password-reset/confirm', { email, codigo, newPassword }, { auth: false });
  }, []);

  const salir = useCallback(async () => {
    const refreshToken = tokenStore.refresh();
    try { if (refreshToken) await api.post('/auth/logout', { refreshToken }); } catch { /* se cierra igual en este equipo */ }
    limpiar();
  }, [limpiar]);

  const reintentar = useCallback(async () => {
    setMarcasListas(false);
    await cargarMarcas();
  }, [cargarMarcas]);

  const actualizarUsuario = useCallback((u: Usuario) => {
    try { window.localStorage.setItem(USER_KEY, JSON.stringify(u)); } catch { /* sin almacenamiento */ }
    setUsuario(u);
  }, []);

  const value = useMemo<AuthValue>(
    () => ({ usuario, marcas, cargando, marcasListas, sinConexion, superAdmin, actualizarUsuario, reintentar, login, verifyOtp, verifyTotp, requestPasswordReset, confirmPasswordReset, salir }),
    [usuario, marcas, cargando, marcasListas, sinConexion, superAdmin, actualizarUsuario, reintentar, login, verifyOtp, verifyTotp, requestPasswordReset, confirmPasswordReset, salir],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth fuera de <AuthProvider>');
  return v;
}
