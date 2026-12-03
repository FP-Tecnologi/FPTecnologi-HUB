'use client';
/*
 * FPTecnologi CRM — Comerciales para el jefe comercial o admin de una marca (API `/equipo-comercial`). Trabaja con la
 * marca de la pantalla. La API decide qué cuentas puede tocar (`gestionable`); a las demás solo se les quita de la marca.
 */
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { PageHead } from '@/components/shell/PageHead';
import { Modal } from '@/components/ui/Modal';
import { confirmar } from '@/components/ui/Dialogos';
import { api, ApiError } from '@/lib/api';
import { useMarcaPantalla } from '@/lib/marcaPantalla';

interface Persona { id: string; email: string; nombre: string | null; cargo: string | null; telefono: string | null; dni: string | null; activo: boolean; gestionable: boolean }
interface Equipo { personas: Persona[]; invitaciones: { id: string; email: string; expiresAt: string }[] }
const CAMPOS = [['nombre', 'Nombre completo'], ['cargo', 'Cargo'], ['telefono', 'Celular'], ['dni', 'DNI']] as const;
type Datos = Record<(typeof CAMPOS)[number][0], string>;

export function ComercialesMarca() {
  const { marcaId } = useMarcaPantalla();
  const [equipo, setEquipo] = useState<Equipo | null>(null);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [invitar, setInvitar] = useState<{ email: string; nombre: string } | null>(null);
  const [edit, setEdit] = useState<{ id: string; f: Datos } | null>(null);

  const cargar = useCallback(async () => {
    if (!marcaId) return;
    try { setEquipo(await api.get<Equipo>('/equipo-comercial', { marcaId })); }
    catch (e) { setEquipo(null); setAviso({ ok: false, texto: e instanceof ApiError ? e.message : 'No se pudo cargar el equipo.' }); }
  }, [marcaId]);
  useEffect(() => { setEquipo(null); setAviso(null); setInvitar(null); setEdit(null); void cargar(); }, [cargar]);

  async function hacer(accion: () => Promise<unknown>, ok: string) {
    setBusy(true); setAviso(null);
    try { await accion(); setAviso({ ok: true, texto: ok }); await cargar(); return true; }
    catch (e) { setAviso({ ok: false, texto: e instanceof ApiError ? e.message : 'No se pudo completar.' }); return false; }
    finally { setBusy(false); }
  }
  const preguntar = async (texto: string, accion: () => Promise<unknown>, ok: string) => { if (await confirmar(texto)) await hacer(accion, ok); };
  const op = { marcaId };

  const alerta = aviso && (
    <div role={aviso.ok ? 'status' : 'alert'} className={`ax-alert ${aviso.ok ? 'ax-alert--success' : 'ax-alert--danger'}`}>
      <div className="ax-alert__content"><p className="ax-alert__message">{aviso.texto}</p></div>
    </div>
  );

  return (
    <>
      <PageHead title="Comerciales" subtitle="El equipo comercial de la marca elegida."
        actions={<button type="button" className="ax-btn ax-btn--primary" disabled={!equipo} onClick={() => { setAviso(null); setInvitar({ email: '', nombre: '' }); }}>Nuevo comercial</button>} />
      {!invitar && !edit && alerta}

      <section className="ax-card" aria-label="Equipo comercial">
        <div className="ax-table-wrap">
          <table className="ax-table ax-table--hover">
            <thead className="ax-table__head"><tr>{['Nombre', 'Estado', 'Acciones'].map((h) => <th key={h} className="ax-table__th" scope="col">{h}</th>)}</tr></thead>
            <tbody>
              {!equipo?.personas.length && <tr><td className="ax-table__td" colSpan={3}>{equipo ? 'Esta marca todavía no tiene comerciales.' : aviso ? '—' : 'Cargando…'}</td></tr>}
              {equipo?.personas.map((p) => {
                const quien = p.nombre || p.email;
                return (
                  <tr key={p.id} className="ax-table__row">
                    <td className="ax-table__td"><b>{p.nombre || 'Sin nombre'}</b><div className="text-sm text-suave">{p.email}{p.telefono ? ` · ${p.telefono}` : ''}</div>
                      {!p.gestionable && <div className="text-sm text-suave">Tiene otros roles o marcas: su cuenta la gestiona el administrador.</div>}</td>
                    <td className="ax-table__td"><span className={`ax-badge ax-badge--soft ax-badge--sm ${p.activo ? 'ax-badge--success' : 'ax-badge--neutral'}`}>{p.activo ? 'Activo' : 'Desactivado'}</span></td>
                    <td className="ax-table__td">
                      <div className="flex flex-wrap gap-2">
                        {p.gestionable && (<>
                          <button type="button" className="ax-btn ax-btn--secondary ax-btn--sm" disabled={busy} onClick={() => { setAviso(null); setEdit({ id: p.id, f: { nombre: p.nombre ?? '', cargo: p.cargo ?? '', telefono: p.telefono ?? '', dni: p.dni ?? '' } }); }}>Editar</button>
                          <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" disabled={busy} onClick={() => (p.activo
                            ? preguntar(`¿Desactivar la cuenta de ${quien}? No podrá entrar.`, () => api.patch(`/equipo-comercial/${p.id}/activo`, { activo: false }, op), `Cuenta de ${quien} desactivada.`)
                            : hacer(() => api.patch(`/equipo-comercial/${p.id}/activo`, { activo: true }, op), `Cuenta de ${quien} activada.`))}>{p.activo ? 'Desactivar' : 'Activar'}</button>
                          <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" disabled={busy || !p.activo} onClick={() => preguntar(`¿Enviar a ${p.email} un código para restablecer su contraseña?`, () => api.post(`/equipo-comercial/${p.id}/reset-password`, {}, op), `Correo enviado a ${p.email}.`)}>Restablecer contraseña</button>
                        </>)}
                        <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" disabled={busy} style={{ color: 'var(--ax-danger-500)' }} onClick={() => preguntar(`¿Quitar a ${quien} del equipo de esta marca? Su cuenta no se borra.`, () => api.delete(`/equipo-comercial/${p.id}`, op), `${quien} ya no está en el equipo de esta marca.`)}>Quitar de la marca</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {!!equipo?.invitaciones.length && (
        <section className="ax-card" aria-label="Invitaciones pendientes">
          <div className="ax-card__body flex flex-col gap-3">
            <h2 className="text-lg! font-semibold">Invitaciones pendientes</h2>
            {equipo.invitaciones.map((i) => (
              <div key={i.id} className="flex flex-wrap items-center justify-between gap-2">
                <span><b>{i.email}</b> <span className="text-sm text-suave">vence el {new Date(i.expiresAt).toLocaleDateString('es-PE')}</span></span>
                <span className="flex gap-2">
                  <button type="button" className="ax-btn ax-btn--secondary ax-btn--sm" disabled={busy} onClick={() => hacer(() => api.post(`/equipo-comercial/invitaciones/${i.id}/reenviar`, {}, op), `Invitación reenviada a ${i.email}.`)}>Reenviar</button>
                  <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" disabled={busy} onClick={() => preguntar(`¿Anular la invitación de ${i.email}?`, () => api.delete(`/equipo-comercial/invitaciones/${i.id}`, op), 'Invitación anulada.')}>Anular</button>
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {invitar && (
        <Modal titulo="Nuevo comercial" onCerrar={() => setInvitar(null)}>
          <form className="flex flex-col gap-3" onSubmit={async (e: FormEvent) => { e.preventDefault(); if (await hacer(() => api.post('/equipo-comercial/invitar', invitar, op), `Invitación enviada a ${invitar.email}.`)) setInvitar(null); }}>
            {alerta}
            <div className="ax-field"><label className="ax-label" htmlFor="inv-email">Correo</label><input id="inv-email" type="email" required className="ax-input" value={invitar.email} onChange={(e) => setInvitar({ ...invitar, email: e.target.value })} /></div>
            <div className="ax-field"><label className="ax-label" htmlFor="inv-nombre">Nombre completo</label><input id="inv-nombre" className="ax-input" maxLength={120} value={invitar.nombre} onChange={(e) => setInvitar({ ...invitar, nombre: e.target.value })} /></div>
            <p className="text-sm text-suave">Le llega un correo para crear su contraseña y entrar como comercial de esta marca.</p>
            <div className="flex justify-end gap-2"><button type="button" className="ax-btn ax-btn--ghost" onClick={() => setInvitar(null)}>Cancelar</button><button type="submit" className="ax-btn ax-btn--primary" disabled={busy}>Enviar invitación</button></div>
          </form>
        </Modal>
      )}

      {edit && (
        <Modal titulo="Editar comercial" onCerrar={() => setEdit(null)}>
          <form className="flex flex-col gap-3" onSubmit={async (e: FormEvent) => { e.preventDefault(); if (await hacer(() => api.patch(`/equipo-comercial/${edit.id}`, edit.f, op), 'Datos guardados.')) setEdit(null); }}>
            {alerta}
            {CAMPOS.map(([k, etiqueta]) => (
              <div className="ax-field" key={k}><label className="ax-label" htmlFor={`ed-${k}`}>{etiqueta}</label><input id={`ed-${k}`} className="ax-input" value={edit.f[k]} onChange={(e) => setEdit({ ...edit, f: { ...edit.f, [k]: e.target.value } })} /></div>
            ))}
            <div className="flex justify-end gap-2"><button type="button" className="ax-btn ax-btn--ghost" onClick={() => setEdit(null)}>Cancelar</button><button type="submit" className="ax-btn ax-btn--primary" disabled={busy}>Guardar cambios</button></div>
          </form>
        </Modal>
      )}
    </>
  );
}
