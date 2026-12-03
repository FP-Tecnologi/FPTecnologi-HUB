'use client';
/*
 * FPTecnologi CRM — Comerciales, vista del super administrador: lista del equipo comercial, alta por invitación o con
 * contraseña, edición de datos y roles por marca, activar/desactivar y envío de código para restablecer la contraseña.
 * Usa la API global de usuarios (`/usuarios/global`), la misma de Administración en el dashboard. Los super
 * administradores no aparecen: sus cambios piden verificación y se hacen en el dashboard.
 */
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { PageHead } from '@/components/shell/PageHead';
import { Modal } from '@/components/ui/Modal';
import { confirmar } from '@/components/ui/Dialogos';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ComercialesMarca } from './ComercialesMarca';

const ROLES: Record<string, string> = { comercial: 'Comercial', jefe_comercial: 'Jefe comercial' };
interface Asignacion { marcaId: string; rolId: string; marca: { nombre: string }; rol: { nombre: string } }
interface Persona { id: string; email: string; nombre: string | null; cargo: string | null; telefono: string | null; dni: string | null; activo: boolean; superAdmin: boolean; marcas: Asignacion[] }
interface Datos { usuarios: Persona[]; marcas: { id: string; nombre: string }[]; roles: { id: string; nombre: string }[] }
interface Invitacion { id: string; email: string; marcaId: string; rol: { nombre: string }; expiresAt: string }

const sin = { marcaId: null };
const error = (e: unknown, fb: string) => (e instanceof ApiError ? e.message : fb);
const NUEVO = { email: '', nombre: '', cargo: '', telefono: '', dni: '', rolId: '', marcaIds: [] as string[], acceso: 'invitacion' as 'invitacion' | 'password', password: '' };
const CAMPOS = [['nombre', 'Nombre completo', 'text'], ['email', 'Correo', 'email'], ['cargo', 'Cargo', 'text'], ['telefono', 'Celular', 'tel'], ['dni', 'DNI', 'text']] as const;

/** El super administrador ve todo el equipo; el jefe comercial y el admin de una marca, el de sus marcas. */
export function Comerciales() {
  const { superAdmin } = useAuth();
  return superAdmin ? <ComercialesGlobal /> : <ComercialesMarca />;
}

function ComercialesGlobal() {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [invitaciones, setInvitaciones] = useState<Invitacion[]>([]);
  const [q, setQ] = useState('');
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [nuevo, setNuevo] = useState<typeof NUEVO | null>(null);
  const [edit, setEdit] = useState<{ p: Persona; f: Record<string, string>; roles: Record<string, string> } | null>(null);

  const cargar = useCallback(async () => {
    try {
      const d = await api.get<Datos>('/usuarios/global', sin);
      setDatos(d);
      // Las invitaciones se piden marca por marca; si una falla, se muestran las demás.
      const res = await Promise.allSettled(d.marcas.map(async (m) => (await api.get<Invitacion[]>('/invitaciones', { marcaId: m.id })).map((i) => ({ ...i, marcaId: m.id }))));
      setInvitaciones(res.flatMap((r) => (r.status === 'fulfilled' ? r.value : [])).filter((i) => ROLES[i.rol.nombre]));
    } catch (e) { setAviso({ ok: false, texto: error(e, 'No se pudo cargar la lista.') }); }
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);

  async function hacer(accion: () => Promise<unknown>, ok: string) {
    setBusy(true); setAviso(null);
    try { await accion(); setAviso({ ok: true, texto: ok }); await cargar(); return true; }
    catch (e) { setAviso({ ok: false, texto: error(e, 'No se pudo completar.') }); await cargar(); return false; }
    finally { setBusy(false); }
  }

  const alerta = aviso && (
    <div role={aviso.ok ? 'status' : 'alert'} className={`ax-alert ${aviso.ok ? 'ax-alert--success' : 'ax-alert--danger'}`}>
      <div className="ax-alert__content"><p className="ax-alert__message">{aviso.texto}</p></div>
    </div>
  );

  const rolesDeVenta = (datos?.roles ?? []).filter((r) => ROLES[r.nombre]);
  const t = q.trim().toLowerCase();
  const lista = (datos?.usuarios ?? []).filter((p) => !p.superAdmin && p.marcas.some((m) => ROLES[m.rol.nombre]) && (!t || `${p.nombre ?? ''} ${p.email} ${p.telefono ?? ''}`.toLowerCase().includes(t)));
  const nombreMarca = (id: string) => datos?.marcas.find((m) => m.id === id)?.nombre ?? '';

  async function crear(e: FormEvent) {
    e.preventDefault();
    if (!nuevo) return;
    const rolId = nuevo.rolId || rolesDeVenta.find((r) => r.nombre === 'comercial')?.id;
    if (!nuevo.marcaIds.length) return setAviso({ ok: false, texto: 'Elige al menos una marca.' });
    const { password, ...resto } = nuevo;
    if (await hacer(() => api.post('/usuarios/global', { ...resto, rolId, ...(nuevo.acceso === 'password' ? { password, enviarCambio: true } : {}) }, sin),
      nuevo.acceso === 'invitacion' ? `Invitación enviada a ${nuevo.email}.` : `Cuenta creada para ${nuevo.email}.`)) setNuevo(null);
  }

  function abrir(p: Persona) {
    setAviso(null);
    setEdit({ p, f: { nombre: p.nombre ?? '', email: p.email, cargo: p.cargo ?? '', telefono: p.telefono ?? '', dni: p.dni ?? '' }, roles: Object.fromEntries(p.marcas.filter((m) => ROLES[m.rol.nombre]).map((m) => [m.marcaId, m.rolId])) });
  }

  async function guardar(e: FormEvent) {
    e.preventDefault();
    if (!edit) return;
    const { p, f, roles } = edit;
    const ok = await hacer(async () => {
      await api.patch(`/usuarios/global/${p.id}`, f, sin);
      for (const m of datos!.marcas) {
        const antes = p.marcas.filter((a) => a.marcaId === m.id && ROLES[a.rol.nombre]).map((a) => a.rolId);
        const ahora = roles[m.id];
        // Primero se agrega y luego se quita: si algo falla a medias, no queda sin acceso.
        if (ahora && !antes.includes(ahora)) await api.post(`/usuarios/global/${p.id}/asignaciones`, { marcaId: m.id, rolId: ahora }, sin);
        for (const viejo of antes.filter((r) => r !== ahora)) await api.delete(`/usuarios/global/${p.id}/asignaciones/${m.id}/${viejo}`, sin);
      }
    }, 'Cuenta actualizada.');
    if (ok) setEdit(null);
  }

  async function activar(p: Persona) {
    const quien = p.nombre || p.email;
    if (p.activo && !await confirmar(`¿Desactivar la cuenta de ${quien}? No podrá entrar al CRM ni al dashboard, en ninguna marca.`)) return;
    await hacer(() => api.patch(`/usuarios/global/${p.id}/activo`, { activo: !p.activo }, sin), p.activo ? `Cuenta de ${quien} desactivada.` : `Cuenta de ${quien} activada.`);
  }

  return (
    <>
      <PageHead title="Comerciales" subtitle="Tu equipo comercial: crea o invita cuentas, edita sus datos y roles, y actívalas o desactívalas." sinMarca
        actions={<button type="button" className="ax-btn ax-btn--primary" disabled={!datos} onClick={() => { setAviso(null); setNuevo(NUEVO); }}>Nuevo comercial</button>} />
      {!nuevo && !edit && alerta}

      <section className="ax-card" aria-label="Equipo comercial">
        <div className="ax-card__body">
          <input type="search" className="ax-input" aria-label="Buscar comerciales" placeholder="Buscar por nombre, correo o celular…" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 340 }} />
        </div>
        <div className="ax-table-wrap">
          <table className="ax-table ax-table--hover">
            <thead className="ax-table__head"><tr>{['Nombre', 'Marcas y rol', 'Estado', 'Acciones'].map((h) => <th key={h} className="ax-table__th" scope="col">{h}</th>)}</tr></thead>
            <tbody>
              {lista.length === 0 && <tr><td className="ax-table__td" colSpan={4}>{datos ? 'No hay comerciales que mostrar.' : 'Cargando…'}</td></tr>}
              {lista.map((p) => (
                <tr key={p.id} className="ax-table__row">
                  <td className="ax-table__td"><b>{p.nombre || 'Sin nombre'}</b><div className="text-sm text-suave">{p.email}{p.telefono ? ` · ${p.telefono}` : ''}</div></td>
                  <td className="ax-table__td text-sm">{p.marcas.map((m) => `${m.marca.nombre}: ${ROLES[m.rol.nombre] ?? m.rol.nombre}`).join(', ')}</td>
                  <td className="ax-table__td"><span className={`ax-badge ax-badge--soft ax-badge--sm ${p.activo ? 'ax-badge--success' : 'ax-badge--neutral'}`}>{p.activo ? 'Activo' : 'Desactivado'}</span></td>
                  <td className="ax-table__td">
                    <div className="flex flex-wrap gap-2">
                      <button type="button" className="ax-btn ax-btn--secondary ax-btn--sm" disabled={busy} onClick={() => abrir(p)}>Editar</button>
                      <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" disabled={busy} onClick={() => activar(p)}>{p.activo ? 'Desactivar' : 'Activar'}</button>
                      <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" disabled={busy || !p.activo} onClick={async () => { if (await confirmar(`¿Enviar a ${p.email} un código para restablecer su contraseña?`)) await hacer(() => api.post(`/usuarios/global/${p.id}/reset-password`, {}, sin), `Correo enviado a ${p.email}.`); }}>Restablecer contraseña</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {invitaciones.length > 0 && (
        <section className="ax-card" aria-label="Invitaciones pendientes">
          <div className="ax-card__body flex flex-col gap-3">
            <h2 className="text-lg! font-semibold">Invitaciones pendientes</h2>
            {invitaciones.map((i) => (
              <div key={i.id} className="flex flex-wrap items-center justify-between gap-2">
                <span><b>{i.email}</b> <span className="text-sm text-suave">{nombreMarca(i.marcaId)} · {ROLES[i.rol.nombre]} · vence el {new Date(i.expiresAt).toLocaleDateString('es-PE')}</span></span>
                <span className="flex gap-2">
                  <button type="button" className="ax-btn ax-btn--secondary ax-btn--sm" disabled={busy} onClick={() => hacer(() => api.post(`/invitaciones/${i.id}/reenviar`, {}, { marcaId: i.marcaId }), `Invitación reenviada a ${i.email}.`)}>Reenviar</button>
                  <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" disabled={busy} onClick={async () => { if (await confirmar(`¿Anular la invitación de ${i.email}?`)) await hacer(() => api.delete(`/invitaciones/${i.id}`, { marcaId: i.marcaId }), 'Invitación anulada.'); }}>Anular</button>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {nuevo && datos && (
        <Modal titulo="Nuevo comercial" onCerrar={() => setNuevo(null)}>
          <form className="flex flex-col gap-3" onSubmit={crear}>
            {alerta}
            {CAMPOS.map(([k, etiqueta, tipo]) => (
              <div className="ax-field" key={k}><label className="ax-label" htmlFor={`nc-${k}`}>{etiqueta}</label>
                <input id={`nc-${k}`} type={tipo} className="ax-input" required={k === 'email'} value={nuevo[k]} onChange={(e) => setNuevo({ ...nuevo, [k]: e.target.value })} /></div>
            ))}
            <div className="ax-field"><label className="ax-label" htmlFor="nc-rol">Rol</label>
              <select id="nc-rol" className="ax-select" value={nuevo.rolId || rolesDeVenta.find((r) => r.nombre === 'comercial')?.id || ''} onChange={(e) => setNuevo({ ...nuevo, rolId: e.target.value })}>
                {rolesDeVenta.map((r) => <option key={r.id} value={r.id}>{ROLES[r.nombre]}</option>)}
              </select></div>
            <fieldset className="flex flex-wrap gap-3"><legend className="ax-label">Marcas</legend>
              {datos.marcas.map((m) => (
                <label key={m.id} className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={nuevo.marcaIds.includes(m.id)} onChange={(e) => setNuevo({ ...nuevo, marcaIds: e.target.checked ? [...nuevo.marcaIds, m.id] : nuevo.marcaIds.filter((x) => x !== m.id) })} /> {m.nombre}</label>
              ))}
            </fieldset>
            <div className="ax-field"><label className="ax-label" htmlFor="nc-acceso">Acceso</label>
              <select id="nc-acceso" className="ax-select" value={nuevo.acceso} onChange={(e) => setNuevo({ ...nuevo, acceso: e.target.value as 'invitacion' | 'password', password: '' })}>
                <option value="invitacion">Enviar invitación por correo (crea su contraseña)</option>
                <option value="password">Crear con contraseña temporal</option>
              </select></div>
            {nuevo.acceso === 'password' && (
              <div className="ax-field"><label className="ax-label" htmlFor="nc-pass">Contraseña temporal (mínimo 8)</label>
                <input id="nc-pass" type="password" autoComplete="new-password" minLength={8} required className="ax-input" value={nuevo.password} onChange={(e) => setNuevo({ ...nuevo, password: e.target.value })} />
                <p className="text-sm text-suave">Además le llega un código para que la cambie.</p></div>
            )}
            <div className="flex justify-end gap-2">
              <button type="button" className="ax-btn ax-btn--ghost" onClick={() => setNuevo(null)}>Cancelar</button>
              <button type="submit" className="ax-btn ax-btn--primary" disabled={busy}>{nuevo.acceso === 'invitacion' ? 'Enviar invitación' : 'Crear cuenta'}</button>
            </div>
          </form>
        </Modal>
      )}

      {edit && datos && (
        <Modal titulo={`Editar: ${edit.p.nombre || edit.p.email}`} onCerrar={() => setEdit(null)}>
          <form className="flex flex-col gap-3" onSubmit={guardar}>
            {alerta}
            {CAMPOS.map(([k, etiqueta, tipo]) => (
              <div className="ax-field" key={k}><label className="ax-label" htmlFor={`ec-${k}`}>{etiqueta}</label>
                <input id={`ec-${k}`} type={tipo} className="ax-input" required={k === 'email'} value={edit.f[k]} onChange={(e) => setEdit({ ...edit, f: { ...edit.f, [k]: e.target.value } })} /></div>
            ))}
            <h3 className="font-semibold">Rol comercial en cada marca</h3>
            {datos.marcas.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-3">
                <label htmlFor={`ec-m-${m.id}`} className="text-sm">{m.nombre}</label>
                <select id={`ec-m-${m.id}`} className="ax-select" style={{ width: 'auto' }} value={edit.roles[m.id] ?? ''} onChange={(e) => setEdit({ ...edit, roles: { ...edit.roles, [m.id]: e.target.value } })}>
                  <option value="">Sin rol comercial</option>
                  {rolesDeVenta.map((r) => <option key={r.id} value={r.id}>{ROLES[r.nombre]}</option>)}
                </select>
              </div>
            ))}
            <div className="flex justify-end gap-2">
              <button type="button" className="ax-btn ax-btn--ghost" onClick={() => setEdit(null)}>Cancelar</button>
              <button type="submit" className="ax-btn ax-btn--primary" disabled={busy}>Guardar cambios</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

export default Comerciales;
