'use client';
/*
 * FPTecnologi-HUB — Todos los usuarios (Administración, solo super admin = admin de todas las marcas).
 * GET /usuarios/global: cuentas de todas las marcas con sus roles por marca; activar/desactivar la cuenta,
 * agregar o quitar un rol en una marca. La gestión fina de una marca (invitaciones, 2FA) sigue en «Usuarios y equipo».
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { PageHead } from '../../components/shell/PageHead';
import { useFocusTrap } from '../../hooks/useFocusTrap';
import { VerificacionModal } from '../../components/ui/VerificacionModal';
import { useAuth, ApiError } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { Select } from '../../components/ui/Select';
import { confirmar } from '../../components/ui/Dialogos';

interface Asig { marcaId: string; rolId: string; marca: { nombre: string }; rol: { nombre: string } }
interface Usuario { id: string; email: string; nombre: string | null; cargo: string | null; telefono?: string | null; dni?: string | null; activo: boolean; totpEnabled: boolean; superAdmin: boolean; createdAt: string; marcas: Asig[] }
interface Respuesta { usuarios: Usuario[]; marcas: { id: string; nombre: string }[]; roles: { id: string; nombre: string }[] }

const msg = (e: unknown, d: string) => (e instanceof ApiError ? e.message : d);

export function UsuariosGlobal() {
  const { user } = useAuth();
  const [data, setData] = useState<Respuesta | null>(null);
  const [q, setQ] = useState('');
  const [marcaF, setMarcaF] = useState('');
  const [rolF, setRolF] = useState('');
  const [error, setError] = useState('');
  const [agregando, setAgregando] = useState<string | null>(null);
  const [nuevaMarca, setNuevaMarca] = useState('');
  const [nuevoRol, setNuevoRol] = useState('');

  const reintento = useRef(false);
  const cargar = useCallback(async () => {
    const p = new URLSearchParams();
    if (q.trim()) p.set('q', q.trim());
    if (marcaF) p.set('marcaId', marcaF);
    if (rolF) p.set('rolId', rolF);
    try { setData(await api.get<Respuesta>(`/usuarios/global?${p}`)); setError(''); reintento.current = false; }
    catch (e) {
      if (!reintento.current) { reintento.current = true; setTimeout(() => void cargar(), 2500); return; }
      setError(msg(e, 'No se pudieron cargar los usuarios.'));
    }
  }, [q, marcaF, rolF]);

  useEffect(() => { const t = setTimeout(cargar, 250); return () => clearTimeout(t); }, [cargar]);

  async function accion(fn: () => Promise<unknown>, d: string) {
    try { await fn(); setError(''); await cargar(); } catch (e) { setError(msg(e, d)); }
  }

  // Crear usuario con todos sus datos: persona (nombre, correo, cargo, teléfono, DNI), acceso (empresa y rol) y contraseña
  // (invitación por correo para que la cree él mismo, o definida ahora por el administrador).
  const CREAR_VACIO = { nombre: '', email: '', telefono: '', dni: '', superAdmin: false, marcaIds: [] as string[], rolId: '', acceso: 'invitacion' as 'invitacion' | 'password', password: '', enviarCambio: true };
  const [crear, setCrear] = useState(false);
  const [cf, setCf] = useState(CREAR_VACIO);
  const [verPw, setVerPw] = useState(false);
  const [cBusy, setCBusy] = useState(false);
  const [cErr, setCErr] = useState('');
  const [ok, setOk] = useState('');
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, crear);
  useEffect(() => {
    if (!crear) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setCrear(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [crear]);

  /** Contraseña temporal de 14 caracteres (letras, números y símbolos) con el generador seguro del navegador. */
  function generarPw() {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%&*';
    const r = crypto.getRandomValues(new Uint32Array(14));
    setCf((f) => ({ ...f, password: Array.from(r, (n) => abc[n % abc.length]).join('') }));
    setVerPw(true);
  }

  const cfValido = !!cf.nombre.trim() && !!cf.email.trim() && (cf.superAdmin || (cf.marcaIds.length > 0 && !!cf.rolId)) && (cf.acceso === 'invitacion' || cf.password.length >= 8);
  async function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    if (!cfValido || cBusy) return;
    const cuerpo = {
      email: cf.email.trim(), nombre: cf.nombre.trim(), telefono: cf.telefono.trim(), dni: cf.dni.trim(), acceso: cf.acceso,
      ...(cf.superAdmin ? { superAdmin: true } : { marcaIds: cf.marcaIds, rolId: cf.rolId }),
      ...(cf.acceso === 'password' ? { password: cf.password, enviarCambio: cf.enviarCambio } : {}),
    };
    // Un super administrador pide el código de verificación antes de crearse.
    if (cf.superAdmin) {
      setCrear(false);
      conVerificacion('Crear un super administrador', `${cf.email.trim()} tendrá acceso a toda la plataforma y será admin de todas las empresas.`, cf.acceso === 'invitacion' ? `Invitación enviada a ${cf.email.trim()}: será super administrador al crear su contraseña.` : `Super administrador ${cf.email.trim()} creado.`, async (codigo) => { await api.post('/usuarios/global', { ...cuerpo, codigo }); setCf(CREAR_VACIO); });
      return;
    }
    setCBusy(true); setCErr('');
    try {
      await api.post('/usuarios/global', cuerpo);
      setCrear(false);
      setOk(cf.acceso === 'invitacion' ? `Invitación enviada a ${cf.email.trim()}: creará su propia contraseña.` : `Usuario ${cf.email.trim()} creado${cf.enviarCambio ? ' y se le envió un código para que cambie su contraseña' : ''}.`);
      setCf(CREAR_VACIO);
      await cargar();
    } catch (e) { setCErr(msg(e, 'No se pudo crear el usuario.')); }
    finally { setCBusy(false); }
  }

  // Seguridad de la cuenta: correo de restablecimiento, contraseña nueva, 2FA y sesiones.
  const [pwU, setPwU] = useState<Usuario | null>(null);
  const [pw, setPw] = useState('');
  const [pwErr, setPwErr] = useState('');
  async function seguridad(fn: () => Promise<unknown>, okTexto: string, d: string) {
    try { await fn(); setError(''); setOk(okTexto); await cargar(); } catch (e) { setOk(''); setError(msg(e, d)); }
  }
  // Editar usuario: nombre, correo, cargo, teléfono y DNI (sobre un super administrador pide verificación).
  const [edU, setEdU] = useState<Usuario | null>(null);
  const [ed, setEd] = useState({ nombre: '', email: '', cargo: '', telefono: '', dni: '' });
  const [edErr, setEdErr] = useState('');
  function abrirEditar(u: Usuario) { setEd({ nombre: u.nombre ?? '', email: u.email, cargo: u.cargo ?? '', telefono: u.telefono ?? '', dni: u.dni ?? '' }); setEdErr(''); setEdU(u); }
  async function guardarEdicion(ev: React.FormEvent) {
    ev.preventDefault();
    if (!edU) return;
    const objetivo = edU;
    if (objetivo.superAdmin) {
      setEdU(null);
      conVerificacion('Verifica que eres tú', `Vas a editar los datos de ${objetivo.email}, que es super administrador.`, 'Usuario actualizado.', (codigo) => api.patch(`/usuarios/global/${objetivo.id}`, { ...ed, codigo }));
      return;
    }
    try { await api.patch(`/usuarios/global/${objetivo.id}`, ed); setOk('Usuario actualizado.'); setError(''); setEdU(null); await cargar(); }
    catch (e) { setEdErr(msg(e, 'No se pudo guardar.')); }
  }

  // Acciones sobre un super administrador (o dar/quitar el rol): piden el código de verificación de quien actúa.
  const [verif, setVerif] = useState<{ titulo: string; detalle: string; ejecutar: (codigo: string) => Promise<unknown>; okTexto: string } | null>(null);
  const conVerificacion = (titulo: string, detalle: string, okTexto: string, ejecutar: (codigo: string) => Promise<unknown>) => setVerif({ titulo, detalle, okTexto, ejecutar });

  async function guardarPw(ev: React.FormEvent) {
    ev.preventDefault();
    if (!pwU) return;
    if (pwU.superAdmin) {
      const objetivo = pwU; const nueva = pw;
      setPwU(null); setPw(''); setPwErr('');
      conVerificacion('Verifica que eres tú', `Vas a cambiar la contraseña de ${objetivo.email}, que es super administrador.`, `Contraseña de ${objetivo.email} cambiada; sus sesiones se cerraron.`, (codigo) => api.post(`/usuarios/global/${objetivo.id}/password`, { password: nueva, codigo }));
      return;
    }
    try {
      await api.post(`/usuarios/global/${pwU.id}/password`, { password: pw });
      setOk(`Contraseña de ${pwU.email} cambiada; sus sesiones se cerraron.`); setPwU(null); setPw(''); setPwErr('');
    } catch (e) { setPwErr(msg(e, 'No se pudo cambiar la contraseña.')); }
  }
  const cerrarMenu = (el: HTMLElement) => el.closest('details')?.removeAttribute('open');

  return (
    <>
      <PageHead
        title="Todos los usuarios"
        subtitle="Cuentas de todas las marcas y sus roles. Solo el super administrador (admin de todas las marcas)."
        actions={<button type="button" className="ax-btn ax-btn--primary" onClick={() => { setCf(CREAR_VACIO); setVerPw(false); setCrear(true); setCErr(''); setOk(''); void cargar(); }}><span className="ax-btn__label">Crear usuario</span></button>}
      />
      {ok && (
        <div role="status" className="ax-alert ax-alert--success" style={{ marginBlockEnd: 'var(--ax-space-4)', padding: 'var(--ax-space-3) var(--ax-space-4)' }}>
          <div className="ax-alert__content"><p className="ax-alert__message">{ok}</p></div>
        </div>
      )}
      {error && (
        <div role="alert" className="ax-alert ax-alert--danger" style={{ marginBlockEnd: 'var(--ax-space-4)', padding: 'var(--ax-space-3) var(--ax-space-4)' }}>
          <div className="ax-alert__content"><p className="ax-alert__message" style={{ color: 'var(--ax-danger-500)' }}>{error}</p></div>
        </div>
      )}

      <section className="ax-card" style={{ padding: 'var(--ax-space-4)' }}>
        <div className="ax-cluster" style={{ gap: 'var(--ax-space-2)', marginBlockEnd: 'var(--ax-space-3)', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <input type="search" className="ax-input" style={{ width: 240 }} placeholder="Buscar por nombre o correo" aria-label="Buscar usuario" value={q} onChange={(e) => setQ(e.target.value)} />
          <Select className="ax-select" style={{ width: "auto" }} aria-label="Filtrar por marca" value={marcaF} onChange={(e) => setMarcaF(e.target.value)}>
            <option value="">Todas las empresas</option>
            {data?.marcas.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}
          </Select>
          <Select className="ax-select" style={{ width: "auto" }} aria-label="Filtrar por rol" value={rolF} onChange={(e) => setRolF(e.target.value)}>
            <option value="">Todos los roles</option>
            {data?.roles.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
          </Select>
        </div>

        <div className="ax-table-wrap">
          <table className="ax-table ax-table--hover">
            <thead className="ax-table__head"><tr>
              <th className="ax-table__th" scope="col">Usuario</th>
              <th className="ax-table__th" scope="col">Marcas y roles</th>
              <th className="ax-table__th" scope="col">2FA</th>
              <th className="ax-table__th" scope="col">Activo</th>
              <th className="ax-table__th" scope="col" style={{ textAlign: 'right' }}>Seguridad</th>
            </tr></thead>
            <tbody>
              {!data && <tr><td className="ax-table__td" colSpan={5}>{error ? 'No se pudo cargar. Vuelve a iniciar sesión o recarga.' : 'Cargando…'}</td></tr>}
              {data?.usuarios.length === 0 && <tr><td className="ax-table__td" colSpan={5} style={{ color: 'var(--ax-text-muted)' }}>Sin resultados.</td></tr>}
              {data?.usuarios.map((u) => (
                <tr key={u.id} className="ax-table__row">
                  <td className="ax-table__td">
                    <div className="ax-cluster" style={{ gap: 'var(--ax-space-3)', flexWrap: 'nowrap' }}>
                      <span className="ax-avatar ax-avatar--sm" style={{ background: 'var(--ax-accent-wash)', color: 'var(--ax-accent)' }}><span className="ax-avatar__initials">{(u.nombre || u.email).split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((x) => x[0]!.toUpperCase()).join('')}</span></span>
                      <div>
                        <div style={{ fontWeight: 'var(--ax-weight-medium)', color: 'var(--ax-text-strong)' }}>{u.nombre || u.email}{u.id === user?.id ? ' (tú)' : ''}</div>
                        <div style={{ fontSize: 'var(--ax-text-xs)', color: 'var(--ax-text-subtle)' }}>{u.email}{u.cargo ? ` · ${u.cargo}` : ''}</div>
                      </div>
                    </div>
                  </td>
                  <td className="ax-table__td">
                    <div className="ax-cluster" style={{ gap: 4, flexWrap: 'wrap' }}>
                      {u.superAdmin && <span className="ax-badge ax-badge--soft ax-badge--accent ax-badge--pill" title="Ve y administra toda la plataforma y es admin de todas las marcas">Super administrador</span>}
                      {u.marcas.filter((a) => !(u.superAdmin && a.rol.nombre === 'admin')).map((a) => (
                        <span key={`${a.marcaId}${a.rolId}`} className="ax-badge ax-badge--soft ax-badge--neutral ax-badge--pill">
                          {a.marca.nombre} · {a.rol.nombre}
                          <button type="button" aria-label={`Quitar ${a.rol.nombre} en ${a.marca.nombre}`} style={{ marginInlineStart: 6, background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}
                            onClick={async () => await confirmar(`¿Quitar el rol ${a.rol.nombre} de ${u.email} en ${a.marca.nombre}?`) && accion(() => api.delete(`/usuarios/global/${u.id}/asignaciones/${a.marcaId}/${a.rolId}`), 'No se pudo quitar el rol.')}>×</button>
                        </span>
                      ))}
                      {agregando === u.id ? (
                        <span className="ax-cluster" style={{ gap: 4 }}>
                          <Select className="ax-select ax-select--sm" aria-label="Marca" value={nuevaMarca} onChange={(e) => setNuevaMarca(e.target.value)}><option value="">Marca…</option>{data.marcas.map((m) => <option key={m.id} value={m.id}>{m.nombre}</option>)}</Select>
                          <Select className="ax-select ax-select--sm" aria-label="Rol" value={nuevoRol} onChange={(e) => setNuevoRol(e.target.value)}><option value="">Rol…</option>{data.roles.map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}</Select>
                          <button type="button" className="ax-btn ax-btn--primary ax-btn--sm" disabled={!nuevaMarca || !nuevoRol}
                            onClick={() => accion(async () => { await api.post(`/usuarios/global/${u.id}/asignaciones`, { marcaId: nuevaMarca, rolId: nuevoRol }); setAgregando(null); }, 'No se pudo asignar el rol.')}>Agregar</button>
                          <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" onClick={() => setAgregando(null)}>Cancelar</button>
                        </span>
                      ) : (
                        <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" onClick={() => { setAgregando(u.id); setNuevaMarca(''); setNuevoRol(''); }}>+ Rol</button>
                      )}
                    </div>
                  </td>
                  <td className="ax-table__td">{u.totpEnabled ? 'Sí' : 'No'}</td>
                  <td className="ax-table__td">
                    <input type="checkbox" className="ax-switch" checked={u.activo} disabled={u.id === user?.id} aria-label={`Cuenta activa de ${u.email}`} onChange={() => (u.superAdmin && u.activo ? conVerificacion('Desactivar un super administrador', `Vas a desactivar la cuenta de ${u.email}: no podrá entrar a la plataforma.`, `Cuenta de ${u.email} desactivada.`, (codigo) => api.patch(`/usuarios/global/${u.id}/activo`, { activo: false, codigo })) : accion(() => api.patch(`/usuarios/global/${u.id}/activo`, { activo: !u.activo }), 'No se pudo actualizar.'))} />
                  </td>
                  <td className="ax-table__td" style={{ textAlign: 'right' }}>
                    <details style={{ position: 'relative', display: 'inline-block' }}>
                      <summary className="ax-btn ax-btn--ghost ax-btn--sm" style={{ listStyle: 'none', cursor: 'pointer' }}>Acciones ▾</summary>
                      <div className="ax-card" style={{ position: 'absolute', right: 0, zIndex: 20, minWidth: 230, padding: 'var(--ax-space-1)', textAlign: 'left' }}>
                        <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm ax-btn--block" style={{ justifyContent: 'flex-start' }}
                          onClick={(e) => { cerrarMenu(e.currentTarget); abrirEditar(u); }}>Editar usuario</button>
                        <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm ax-btn--block" style={{ justifyContent: 'flex-start' }} disabled={u.id === user?.id && u.superAdmin}
                          onClick={(e) => { cerrarMenu(e.currentTarget); conVerificacion(u.superAdmin ? 'Quitar super administrador' : 'Hacer super administrador', u.superAdmin ? `${u.email} dejará de ver Administración (seguirá como admin de sus marcas).` : `${u.email} verá y podrá usar toda la Administración y será admin de todas las marcas.`, u.superAdmin ? 'Ya no es super administrador.' : `${u.email} ahora es super administrador.`, (codigo) => api.patch(`/usuarios/global/${u.id}/super-admin`, { superAdmin: !u.superAdmin, codigo })); }}>{u.superAdmin ? 'Quitar super administrador' : 'Hacer super administrador'}</button>
                        <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm ax-btn--block" style={{ justifyContent: 'flex-start' }}
                          onClick={(e) => { cerrarMenu(e.currentTarget); void seguridad(() => api.post(`/usuarios/global/${u.id}/reset-password`), `Correo de restablecimiento enviado a ${u.email}.`, 'No se pudo enviar el correo.'); }}>Enviar correo para restablecer contraseña</button>
                        <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm ax-btn--block" style={{ justifyContent: 'flex-start' }}
                          onClick={(e) => { cerrarMenu(e.currentTarget); setPwU(u); setPw(''); setPwErr(''); }}>Cambiar contraseña…</button>
                        <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm ax-btn--block" style={{ justifyContent: 'flex-start' }} disabled={!u.totpEnabled}
                          onClick={async (e) => { cerrarMenu(e.currentTarget); if (u.superAdmin) conVerificacion('Restablecer el 2FA de un super administrador', `Vas a quitar el 2FA por app de ${u.email}.`, `2FA restablecido para ${u.email}.`, (codigo) => api.post(`/usuarios/global/${u.id}/2fa/reset`, { codigo })); else if (await confirmar(`¿Restablecer el 2FA de ${u.email}? Podrá volver a activarlo desde su Configuración.`)) void seguridad(() => api.post(`/usuarios/global/${u.id}/2fa/reset`, {}), `2FA restablecido para ${u.email}.`, 'No se pudo restablecer el 2FA.'); }}>Restablecer 2FA{u.totpEnabled ? '' : ' (no activo)'}</button>
                        <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm ax-btn--block" style={{ justifyContent: 'flex-start' }}
                          onClick={async (e) => { cerrarMenu(e.currentTarget); await confirmar(`¿Cerrar todas las sesiones de ${u.email}?`) && void seguridad(() => api.post(`/usuarios/global/${u.id}/sesiones/cerrar`), 'Sesiones cerradas.', 'No se pudieron cerrar las sesiones.'); }}>Cerrar todas sus sesiones</button>
                        <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm ax-btn--block" style={{ justifyContent: 'flex-start', color: 'var(--ax-danger-500)' }} disabled={u.id === user?.id || u.superAdmin} title={u.superAdmin ? 'Quítale primero el rol de super administrador' : undefined}
                          onClick={(e) => { cerrarMenu(e.currentTarget); conVerificacion('Eliminar usuario', `Vas a eliminar a ${u.email} con sus accesos y tarjetas. No se puede deshacer. Si tiene pedidos o chats, mejor desactívalo.`, `${u.email} eliminado.`, (codigo) => api.post(`/usuarios/global/${u.id}/eliminar`, { codigo })); }}>Eliminar usuario</button>
                      </div>
                    </details>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {crear && (
        <div className="ax-grid" style={{ position: 'fixed', inset: 0, zIndex: 'var(--ax-z-modal)' as unknown as number, placeItems: 'center', padding: 'var(--ax-space-4)' }}>
          <div onClick={() => setCrear(false)} style={{ position: 'absolute', inset: 0, background: 'rgba(8,10,16,.55)', backdropFilter: 'blur(2px)' }} />
          <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="cu-title" className="ax-card" style={{ position: 'relative', maxWidth: 640, width: '100%', maxHeight: '92vh', overflowY: 'auto' }}>
            <div className="ax-card__header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--ax-space-3)' }}>
              <div className="ax-card__titles"><h2 className="ax-card__title" id="cu-title">Crear usuario</h2><p className="ax-card__subtitle">Completa sus datos, elige las empresas y el rol, y cómo obtendrá su contraseña. Solo verá las empresas que le asignes.</p></div>
              <button type="button" className="ax-btn ax-btn--ghost" aria-label="Cerrar" title="Cerrar" onClick={() => setCrear(false)} style={{ flexShrink: 0, fontSize: 22, lineHeight: 1, padding: '4px 10px' }}>×</button>
            </div>
            <form className="ax-card__body" style={{ paddingTop: 0, display: 'flex', flexDirection: 'column', gap: 'var(--ax-space-5)' }} onSubmit={enviar}>
              {cErr && <div role="alert" className="ax-alert ax-alert--danger"><div className="ax-alert__content"><p className="ax-alert__message">{cErr}</p></div></div>}
              {!data && error && <div role="alert" className="ax-alert ax-alert--danger"><div className="ax-alert__content"><p className="ax-alert__message">No se pudieron cargar las empresas y los roles. <button type="button" className="ax-btn ax-btn--link" onClick={() => void cargar()}>Reintentar</button></p></div></div>}

              <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 'var(--ax-space-3)' }}>
                <legend className="ax-label" style={{ fontWeight: 600, marginBlockEnd: 'var(--ax-space-2)' }}>Datos de la persona</legend>
                <div style={{ display: 'grid', gap: 'var(--ax-space-3)', gridTemplateColumns: 'repeat(auto-fit, minmax(14rem, 1fr))' }}>
                <div className="ax-field"><label className="ax-label" htmlFor="cu-nombre">Nombre completo *</label><input id="cu-nombre" type="text" className="ax-input" placeholder="Ana Pérez" required value={cf.nombre} onChange={(e) => setCf({ ...cf, nombre: e.target.value })} /></div>
                <div className="ax-field"><label className="ax-label" htmlFor="cu-email">Correo electrónico *</label><input id="cu-email" type="email" className="ax-input" placeholder="nombre@empresa.com" required value={cf.email} onChange={(e) => setCf({ ...cf, email: e.target.value })} /></div>
                <div className="ax-field"><label className="ax-label" htmlFor="cu-telefono">Teléfono</label><input id="cu-telefono" type="tel" className="ax-input" placeholder="+51 999 999 999" value={cf.telefono} onChange={(e) => setCf({ ...cf, telefono: e.target.value })} /></div>
                <div className="ax-field"><label className="ax-label" htmlFor="cu-dni">DNI</label><input id="cu-dni" type="text" className="ax-input" placeholder="" value={cf.dni} onChange={(e) => setCf({ ...cf, dni: e.target.value })} /></div>
                </div>
              </fieldset>

              <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 'var(--ax-space-3)' }}>
                <legend className="ax-label" style={{ fontWeight: 600, marginBlockEnd: 'var(--ax-space-2)' }}>Acceso</legend>
                <label className="ax-cluster" style={{ gap: 'var(--ax-space-2)', flexWrap: 'nowrap', fontSize: 'var(--ax-text-sm)' }}>
                  <input type="checkbox" className="ax-switch" checked={cf.superAdmin} onChange={(e) => setCf({ ...cf, superAdmin: e.target.checked, ...(e.target.checked ? { marcaIds: [], rolId: '' } : {}) })} />
                  <span><strong>Super administrador</strong> <span style={{ color: 'var(--ax-text-subtle)' }}>· accede a toda la plataforma y a todas las empresas</span></span>
                </label>
                <div role="group" aria-labelledby="cu-marcas" style={{ display: 'grid', gap: 'var(--ax-space-2)' }}>
                  <span className="ax-label" id="cu-marcas">Empresas{cf.superAdmin ? '' : ' *'}</span>
                  {!data ? (
                    <span style={{ fontSize: 'var(--ax-text-sm)', color: 'var(--ax-text-subtle)' }}>{error ? 'No se pudo cargar: reintenta' : 'Cargando empresas…'}</span>
                  ) : (
                    <div className="ax-cluster" style={{ gap: 'var(--ax-space-3)', flexWrap: 'wrap', fontSize: 'var(--ax-text-sm)' }}>
                      <label className="ax-cluster" style={{ gap: 6, flexWrap: 'nowrap', fontWeight: 600 }}>
                        <input type="checkbox" disabled={cf.superAdmin} checked={cf.superAdmin || (data.marcas.length > 0 && cf.marcaIds.length === data.marcas.length)}
                          onChange={(e) => setCf({ ...cf, marcaIds: e.target.checked ? data.marcas.map((m) => m.id) : [] })} />
                        Todas
                      </label>
                      {data.marcas.map((m) => (
                        <label key={m.id} className="ax-cluster" style={{ gap: 6, flexWrap: 'nowrap' }}>
                          <input type="checkbox" disabled={cf.superAdmin} checked={cf.superAdmin || cf.marcaIds.includes(m.id)}
                            onChange={(e) => setCf({ ...cf, marcaIds: e.target.checked ? [...cf.marcaIds, m.id] : cf.marcaIds.filter((x) => x !== m.id) })} />
                          {m.nombre}
                        </label>
                      ))}
                    </div>
                  )}
                </div>
                  <div className="ax-field"><label className="ax-label" htmlFor="cu-rol">Rol{cf.superAdmin ? '' : ' *'}</label>
                    <Select id="cu-rol" className="ax-select" required={!cf.superAdmin} disabled={!data || cf.superAdmin} value={cf.rolId} onChange={(e) => setCf({ ...cf, rolId: e.target.value })}>
                      <option value="">{cf.superAdmin ? 'Super administrador' : data ? 'Elegir rol…' : error ? 'No se pudo cargar: reintenta' : 'Cargando roles…'}</option>
                      {data?.roles.filter((r) => r.nombre !== 'cliente').map((r) => <option key={r.id} value={r.id}>{r.nombre}</option>)}
                    </Select>
                  </div>
              </fieldset>

              <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 'var(--ax-space-3)' }}>
                <legend className="ax-label" style={{ fontWeight: 600, marginBlockEnd: 'var(--ax-space-2)' }}>Contraseña</legend>
                <div style={{ display: 'grid', gap: 'var(--ax-space-3)', gridTemplateColumns: 'repeat(auto-fit, minmax(16rem, 1fr))' }}>
                  {([['invitacion', 'Que la cree la persona (recomendado)', 'Le llega un correo con un enlace (vence en 7 días) para crear su propia contraseña. Sus datos ya quedan cargados.'], ['password', 'Definirla yo ahora', 'La cuenta queda activa de inmediato con la contraseña que escribas o generes.']] as const).map(([id, titulo, detalle]) => (
                    <label key={id} style={{ display: 'flex', gap: 'var(--ax-space-3)', padding: 'var(--ax-space-3)', borderRadius: 'var(--ax-radius-md)', cursor: 'pointer', border: cf.acceso === id ? '2px solid var(--ax-primary-500, #2898ee)' : '2px solid var(--ax-border)' }}>
                      <input type="radio" name="cu-acceso" checked={cf.acceso === id} onChange={() => setCf({ ...cf, acceso: id })} style={{ marginBlockStart: 4 }} />
                      <span><strong style={{ display: 'block', fontSize: 'var(--ax-text-sm)' }}>{titulo}</strong><span style={{ fontSize: 'var(--ax-text-xs)', color: 'var(--ax-text-subtle)' }}>{detalle}</span></span>
                    </label>
                  ))}
                </div>
                {cf.acceso === 'password' && (
                  <div style={{ display: 'grid', gap: 'var(--ax-space-3)' }}>
                    <div className="ax-field"><label className="ax-label" htmlFor="cu-pw">Contraseña (mínimo 8 caracteres) *</label>
                      <div className="ax-cluster" style={{ gap: 'var(--ax-space-2)', flexWrap: 'nowrap' }}>
                        <input id="cu-pw" type={verPw ? 'text' : 'password'} autoComplete="new-password" className="ax-input" minLength={8} value={cf.password} onChange={(e) => setCf({ ...cf, password: e.target.value })} />
                        <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" onClick={() => setVerPw((v) => !v)}>{verPw ? 'Ocultar' : 'Ver'}</button>
                        <button type="button" className="ax-btn ax-btn--secondary ax-btn--sm" onClick={generarPw}>Generar</button>
                      </div>
                    </div>
                    <label className="ax-cluster" style={{ gap: 'var(--ax-space-2)', flexWrap: 'nowrap', fontSize: 'var(--ax-text-sm)' }}>
                      <input type="checkbox" className="ax-switch" checked={cf.enviarCambio} onChange={(e) => setCf({ ...cf, enviarCambio: e.target.checked })} />
                      Enviarle un código por correo para que cambie su contraseña (por seguridad, la contraseña no se envía)
                    </label>
                  </div>
                )}
              </fieldset>

              <div className="ax-cluster" style={{ gap: 'var(--ax-space-2)', justifyContent: 'flex-end' }}>
                <button type="button" className="ax-btn ax-btn--ghost" onClick={() => setCrear(false)}>Cancelar</button>
                <button type="submit" className="ax-btn ax-btn--primary" disabled={cBusy || !cfValido}>{cBusy ? 'Creando…' : cf.acceso === 'invitacion' ? 'Crear y enviar invitación' : 'Crear usuario'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {edU && (
        <div className="ax-grid" style={{ position: 'fixed', inset: 0, zIndex: 'var(--ax-z-modal)' as unknown as number, placeItems: 'center', padding: 'var(--ax-space-4)' }}>
          <div onClick={() => setEdU(null)} style={{ position: 'absolute', inset: 0, background: 'rgba(8,10,16,.55)', backdropFilter: 'blur(2px)' }} />
          <div role="dialog" aria-modal="true" aria-labelledby="eu-title" className="ax-card" style={{ position: 'relative', maxWidth: 460, width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="ax-card__header"><div className="ax-card__titles"><h2 className="ax-card__title" id="eu-title">Editar usuario</h2><p className="ax-card__subtitle">{edU.email}. Si cambias el correo se cierran sus sesiones.</p></div></div>
            <form className="ax-card__body" style={{ paddingTop: 0, display: 'flex', flexDirection: 'column', gap: 'var(--ax-space-3)' }} onSubmit={guardarEdicion}>
              {edErr && <div role="alert" className="ax-alert ax-alert--danger"><div className="ax-alert__content"><p className="ax-alert__message">{edErr}</p></div></div>}
              {([['nombre', 'Nombre', 'text'], ['email', 'Correo', 'email'], ['cargo', 'Cargo', 'text'], ['telefono', 'Teléfono', 'tel'], ['dni', 'DNI', 'text']] as const).map(([k, label, tipo]) => (
                <div className="ax-field" key={k}><label className="ax-label" htmlFor={`eu-${k}`}>{label}</label>
                  <input id={`eu-${k}`} type={tipo} className="ax-input" required={k === 'email'} value={ed[k]} onChange={(e) => setEd({ ...ed, [k]: e.target.value })} /></div>
              ))}
              <div style={{ borderTop: '1px solid var(--ax-border)', paddingBlockStart: 'var(--ax-space-3)', display: 'grid', gap: 'var(--ax-space-2)' }}>
                <strong style={{ fontSize: 'var(--ax-text-sm)' }}>Contraseña</strong>
                <div className="ax-cluster" style={{ gap: 'var(--ax-space-2)', flexWrap: 'wrap' }}>
                  <button type="button" className="ax-btn ax-btn--secondary ax-btn--sm" onClick={() => { const u = edU; setEdU(null); setPwU(u); setPw(''); setPwErr(''); }}>Cambiar contraseña…</button>
                  <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" onClick={() => { const u = edU; setEdU(null); void seguridad(() => api.post(`/usuarios/global/${u.id}/reset-password`), `Correo de restablecimiento enviado a ${u.email}.`, 'No se pudo enviar el correo.'); }}>Enviar correo para que la cambie</button>
                </div>
              </div>
              <div className="ax-cluster" style={{ gap: 'var(--ax-space-2)', justifyContent: 'flex-end' }}>
                <button type="button" className="ax-btn ax-btn--ghost" onClick={() => setEdU(null)}>Cancelar</button>
                <button type="submit" className="ax-btn ax-btn--primary" disabled={!ed.email.trim()}>Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {verif && (
        <VerificacionModal
          titulo={verif.titulo}
          detalle={verif.detalle}
          onCerrar={() => setVerif(null)}
          onConfirmar={async (codigo) => { await verif.ejecutar(codigo); setError(''); setOk(verif.okTexto); await cargar(); }}
        />
      )}

      {pwU && (
        <div className="ax-grid" style={{ position: 'fixed', inset: 0, zIndex: 'var(--ax-z-modal)' as unknown as number, placeItems: 'center', padding: 'var(--ax-space-4)' }}>
          <div onClick={() => setPwU(null)} style={{ position: 'absolute', inset: 0, background: 'rgba(8,10,16,.55)', backdropFilter: 'blur(2px)' }} />
          <div role="dialog" aria-modal="true" aria-labelledby="pw-title" className="ax-card" style={{ position: 'relative', maxWidth: 420, width: '100%' }}>
            <div className="ax-card__header">
              <div className="ax-card__titles"><h2 className="ax-card__title" id="pw-title">Cambiar contraseña</h2><p className="ax-card__subtitle">{pwU.email}. Se cerrarán sus sesiones y recibirá un aviso por correo.</p></div>
            </div>
            <form className="ax-card__body" style={{ paddingTop: 0, display: 'flex', flexDirection: 'column', gap: 'var(--ax-space-4)' }} onSubmit={guardarPw}>
              {pwErr && <div role="alert" className="ax-alert ax-alert--danger"><div className="ax-alert__content"><p className="ax-alert__message">{pwErr}</p></div></div>}
              <div className="ax-field"><label className="ax-label" htmlFor="pw-new">Nueva contraseña (mín. 8 caracteres)</label><input id="pw-new" type="password" autoComplete="new-password" className="ax-input" minLength={8} required value={pw} onChange={(e) => setPw(e.target.value)} /></div>
              <div className="ax-cluster" style={{ gap: 'var(--ax-space-2)', justifyContent: 'flex-end' }}>
                <button type="button" className="ax-btn ax-btn--ghost" onClick={() => setPwU(null)}>Cancelar</button>
                <button type="submit" className="ax-btn ax-btn--primary" disabled={pw.length < 8}>Guardar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default UsuariosGlobal;
