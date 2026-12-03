'use client';
/*
 * FPTecnologi CRM — Presentaciones personalizadas (API `/presentaciones`). Las plantillas son .pptx subidos a Recursos como
 * «Plantillas» o «Presentaciones» con marcadores {{nombre}}, {{cargo}}, {{celular}}, {{correo}}, {{cliente}}… y, para la
 * foto, una imagen con texto alternativo {{foto}}.
 */
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { PageHead } from '@/components/shell/PageHead';
import { Modal } from '@/components/ui/Modal';
import { api, API_URL, abrirArchivoPrivado, ApiError } from '@/lib/api';

interface Plantilla { id: string; titulo: string; descripcion: string | null; marcaNombre: string | null }
interface Mia { id: string; titulo: string; createdAt: string; equipo: boolean; enlace: string | null }
interface Campos { titulo: string; campos: { nombre: string; valor: string }[]; pideFoto: boolean; tieneFoto: boolean }

const ETIQUETAS: Record<string, string> = { nombre: 'Nombre', cargo: 'Cargo', correo: 'Correo', celular: 'Celular', dni: 'DNI', marca: 'Marca', fecha: 'Fecha', cliente: 'Cliente', empresa: 'Empresa del cliente' };
const etiqueta = (c: string) => ETIQUETAS[c] ?? c.replace(/_/g, ' ').replace(/^./, (x) => x.toUpperCase());

function bajar(base64: string, nombre: string, mime: string) {
  const url = URL.createObjectURL(new Blob([Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function Presentaciones() {
  const [plantillas, setPlantillas] = useState<Plantilla[] | null>(null);
  const [mias, setMias] = useState<Mia[]>([]);
  const [form, setForm] = useState<{ id: string; datos: Campos; valores: Record<string, string> } | null>(null);
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const fallo = (e: unknown) => setAviso({ ok: false, texto: e instanceof ApiError ? e.message : 'No se pudo completar.' });
  const cargar = useCallback(async () => {
    try {
      const [p, m] = await Promise.all([api.get<Plantilla[]>('/presentaciones/plantillas', { marcaId: null }), api.get<Mia[]>('/presentaciones/mias', { marcaId: null })]);
      setPlantillas(p);
      setMias(m);
    } catch (e) { setPlantillas([]); fallo(e); }
  }, []);
  useEffect(() => { void cargar(); }, [cargar]);

  async function hacer(accion: () => Promise<void>) {
    setBusy(true); setAviso(null);
    try { await accion(); } catch (e) { fallo(e); } finally { setBusy(false); }
  }

  const abrir = (p: Plantilla) => hacer(async () => {
    const datos = await api.get<Campos>(`/presentaciones/plantillas/${p.id}/campos`, { marcaId: null });
    setForm({ id: p.id, datos, valores: Object.fromEntries(datos.campos.map((c) => [c.nombre, c.valor])) });
  });
  const generar = (e: FormEvent) => {
    e.preventDefault();
    void hacer(async () => {
      const r = await api.post<{ nombre: string; mime: string; base64: string }>(`/presentaciones/plantillas/${form!.id}/generar`, { valores: form!.valores }, { marcaId: null });
      bajar(r.base64, r.nombre, r.mime);
      setAviso({ ok: true, texto: 'Presentación descargada.' });
    });
  };
  const guardar = () => hacer(async () => {
    await api.post(`/presentaciones/plantillas/${form!.id}/guardar`, { valores: form!.valores }, { marcaId: null });
    setForm(null);
    setAviso({ ok: true, texto: 'Guardada en Mis presentaciones (y en Recursos, visible solo para ti).' });
    await cargar();
  });
  const cambiar = (m: Mia, cambios: { compartir?: boolean; equipo?: boolean }, texto: string) => hacer(async () => {
    await api.patch(`/presentaciones/${m.id}`, cambios, { marcaId: null });
    setAviso({ ok: true, texto });
    await cargar();
  });
  async function copiar(enlace: string) {
    const url = `${API_URL}${enlace}`;
    try { await navigator.clipboard.writeText(url); setAviso({ ok: true, texto: 'Enlace copiado: tu cliente puede descargar la presentación sin cuenta.' }); }
    catch { setAviso({ ok: true, texto: url }); }
  }

  const alerta = aviso && (
    <div role={aviso.ok ? 'status' : 'alert'} className={`ax-alert ${aviso.ok ? 'ax-alert--success' : 'ax-alert--danger'}`}>
      <div className="ax-alert__content"><p className="ax-alert__message" style={{ overflowWrap: 'anywhere' }}>{aviso.texto}</p></div>
    </div>
  );

  return (
    <>
      <PageHead sinMarca title="Presentaciones" subtitle="Elige una plantilla y descárgala con tus datos. Puedes guardarla y compartirla con tu cliente." />
      {!form && alerta}

      <section aria-label="Plantillas" className="flex flex-col gap-3">
        <h2 className="text-lg! font-semibold">Plantillas</h2>
        {!plantillas ? <p className="text-suave">Cargando…</p> : !plantillas.length ? (
          <div className="ax-card"><div className="ax-card__body flex flex-col gap-2">
            <p>Todavía no hay plantillas.</p>
            <p className="text-sm text-suave">Sube un PowerPoint (.pptx) en <Link href="/recursos/">Recursos</Link> con el tipo «Plantillas» o «Presentaciones». Dentro, escribe {'{{nombre}}'}, {'{{cargo}}'}, {'{{celular}}'}, {'{{correo}}'} o {'{{cliente}}'} donde deban ir los datos.</p>
          </div></div>
        ) : (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 'var(--ax-space-4)' }}>
            {plantillas.map((p) => (
              <li key={p.id} className="ax-card"><div className="ax-card__body flex flex-col gap-2" style={{ height: '100%' }}>
                <b>{p.titulo}</b>
                <span className="text-sm text-suave">{p.marcaNombre ?? 'Todas las marcas'}{p.descripcion ? ` · ${p.descripcion}` : ''}</span>
                <button type="button" className="ax-btn ax-btn--primary ax-btn--sm" style={{ marginBlockStart: 'auto' }} disabled={busy} onClick={() => abrir(p)}>Personalizar</button>
              </div></li>
            ))}
          </ul>
        )}
      </section>

      <section className="ax-card" aria-label="Mis presentaciones">
        <div className="ax-card__body flex flex-col gap-3">
          <h2 className="text-lg! font-semibold">Mis presentaciones</h2>
          {!mias.length && <p className="text-suave">Las que guardes aparecerán aquí.</p>}
          {mias.map((m) => (
            <div key={m.id} className="flex flex-wrap items-center justify-between gap-2">
              <span><b>{m.titulo}</b> <span className="text-sm text-suave">{new Date(m.createdAt).toLocaleDateString('es-PE')}{m.equipo ? ' · visible para el equipo' : ''}{m.enlace ? ' · con enlace' : ''}</span></span>
              <span className="flex flex-wrap gap-2">
                <button type="button" className="ax-btn ax-btn--secondary ax-btn--sm" disabled={busy} onClick={() => hacer(() => abrirArchivoPrivado(`/recursos-equipo/${m.id}/archivo`, `${m.titulo}.pptx`))}>Descargar</button>
                {m.enlace ? (<>
                  <button type="button" className="ax-btn ax-btn--secondary ax-btn--sm" disabled={busy} onClick={() => copiar(m.enlace!)}>Copiar enlace</button>
                  <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" disabled={busy} onClick={() => cambiar(m, { compartir: false }, 'El enlace dejó de funcionar.')}>Quitar enlace</button>
                </>) : <button type="button" className="ax-btn ax-btn--secondary ax-btn--sm" disabled={busy} onClick={() => cambiar(m, { compartir: true }, 'Enlace creado: usa «Copiar enlace».')}>Compartir</button>}
                <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" disabled={busy} onClick={() => cambiar(m, { equipo: !m.equipo }, m.equipo ? 'Ahora solo la ves tú.' : 'Ahora la ve el equipo en Recursos.')}>{m.equipo ? 'Dejar solo para mí' : 'Mostrar al equipo'}</button>
              </span>
            </div>
          ))}
        </div>
      </section>

      {form && (
        <Modal titulo={form.datos.titulo} onCerrar={() => { setForm(null); setAviso(null); }}>
          <form className="flex flex-col gap-3" onSubmit={generar}>
            {alerta}
            {!form.datos.campos.length && !form.datos.pideFoto && <p className="text-sm text-suave">Esta plantilla no tiene marcadores: se descargará tal como está.</p>}
            {form.datos.campos.map((c) => (
              <div className="ax-field" key={c.nombre}>
                <label className="ax-label" htmlFor={`pr-${c.nombre}`}>{etiqueta(c.nombre)}</label>
                <input id={`pr-${c.nombre}`} className="ax-input" maxLength={300} value={form.valores[c.nombre] ?? ''} onChange={(e) => setForm({ ...form, valores: { ...form.valores, [c.nombre]: e.target.value } })} />
              </div>
            ))}
            {form.datos.pideFoto && <p className="text-sm text-suave">{form.datos.tieneFoto ? 'Se usará la foto de tu perfil.' : <>No tienes foto: quedará la de muestra. Súbela en <Link href="/perfil/">Mi perfil</Link>.</>}</p>}
            <p className="text-sm text-suave">Tus datos salen de <Link href="/perfil/">Mi perfil</Link>. Un campo vacío quedará en blanco.</p>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className="ax-btn ax-btn--secondary" disabled={busy} onClick={guardar}>Guardar en Recursos</button>
              <button type="submit" className="ax-btn ax-btn--primary" disabled={busy}>Generar y descargar</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
