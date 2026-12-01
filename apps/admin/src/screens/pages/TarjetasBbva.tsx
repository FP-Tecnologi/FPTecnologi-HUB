'use client';
/*
 * FPTecnologi-HUB — BBVA Partner → Consultas de tarjetas. Leads de la landing
 * /tarjetas-bbva: cada consulta de ofertas (ContactoWeb tipo TARJETA_BBVA, vía
 * GET /contacto-web) con DNI, celular, correo, ofertas que mostró BBVA y la
 * tarjeta elegida. Filtro por estado y por «solicitó / sin ofertas», búsqueda,
 * detalle con WhatsApp/correo, estado, notas internas y CSV.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { PageHead } from '../../components/shell/PageHead';
import { useAuth, ApiError } from '../../context/AuthContext';
import { api } from '../../lib/api';
import { teclaFila } from '../../lib/teclado';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Select';
import { confirmar } from '../../components/ui/Dialogos';

type Estado = 'NUEVO' | 'CONTACTADO' | 'RESUELTO' | 'DESCARTADO';
type Vista = '' | 'solicito' | 'ofertas' | 'sin-ofertas';

interface Contacto {
  id: string;
  tipo: 'CONTACTO' | 'RECLAMO' | 'TARJETA_BBVA';
  nombre: string;
  email: string;
  celular: string | null;
  mensaje: string;
  origen: string | null;
  estado: Estado;
  notas: string | null;
  atendidoPor: string | null;
  createdAt: string;
}

interface Consulta extends Contacto {
  /** Marca (web) de donde llegó la consulta: FP Tecnologi, Fimav… */
  marcaId: string;
  marca: string;
  dni: string;
  ofertas: string[];
  solicito: string | null;
}

const ESTADOS: { v: Estado; label: string; badge: string }[] = [
  { v: 'NUEVO', label: 'Nuevo', badge: 'ax-badge--info' },
  { v: 'CONTACTADO', label: 'Contactado', badge: 'ax-badge--warning' },
  { v: 'RESUELTO', label: 'Resuelto', badge: 'ax-badge--success' },
  { v: 'DESCARTADO', label: 'Descartado', badge: 'ax-badge--neutral' },
];
const VISTAS: { v: Vista; label: string }[] = [
  { v: '', label: 'Todas' },
  { v: 'solicito', label: 'Eligieron tarjeta' },
  { v: 'ofertas', label: 'Con ofertas' },
  { v: 'sin-ofertas', label: 'Sin ofertas' },
];
const ROLES = ['admin', 'comercial', 'jefe_comercial'];
/** Color estable por marca para distinguirlas de un vistazo (Fimav verde, el resto azul). */
const badgeMarca = (m: string) => (/fimav/i.test(m) ? 'ax-badge--success' : /fp/i.test(m) ? 'ax-badge--info' : 'ax-badge--neutral');
const meta = (e: Estado) => ESTADOS.find((x) => x.v === e)!;

const fecha = (iso: string) => new Date(iso).toLocaleString('es-PE', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** Lee el texto que arma la API: «DNI: …», líneas «• Tarjeta: línea … · TEA …» y «Solicitó: …». */
function leer(c: Contacto, marcaId: string, marca: string): Consulta {
  const dni = /DNI:\s*(\d{8})/.exec(c.mensaje)?.[1] ?? '';
  const ofertas = c.mensaje.split('\n').filter((l) => l.startsWith('• ')).map((l) => l.slice(2));
  const solicito = /Solicitó:\s*(.+)$/m.exec(c.mensaje)?.[1]?.trim() ?? null;
  return { ...c, marcaId, marca, dni, ofertas, solicito };
}

function csv(filas: Consulta[]) {
  const cab = ['Fecha', 'Marca', 'Nombre', 'DNI', 'Correo', 'Celular', 'Estado', 'Ofertas', 'Eligió', 'Página'];
  const esc = (v: string) => `"${v.replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`;
  const datos = filas.map((c) => [fecha(c.createdAt), c.marca, c.nombre, c.dni, c.email, c.celular ?? '', meta(c.estado).label, c.ofertas.join(' | '), c.solicito ?? '', c.origen ?? '']);
  const blob = new Blob(['﻿' + [cab, ...datos].map((f) => f.map(esc).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `tarjetas-bbva-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** Excel: tabla HTML guardada como .xls (Excel la abre directo; DNI y celular como texto para no perder ceros). */
function excel(filas: Consulta[]) {
  const cab = ['Fecha', 'Marca', 'Nombre', 'DNI', 'Correo', 'Celular', 'Estado', 'Ofertas', 'Eligió', 'Página'];
  const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const texto = new Set([3, 5]);
  const datos = filas.map((c) => [fecha(c.createdAt), c.marca, c.nombre, c.dni, c.email, c.celular ?? '', meta(c.estado).label, c.ofertas.join(' | '), c.solicito ?? '', c.origen ?? '']);
  const fila = (f: string[], th = false) =>
    `<tr>${f.map((v, i) => (th ? `<th>${esc(v)}</th>` : `<td${texto.has(i) ? ' style="mso-number-format:\\@"' : ''}>${esc(v)}</td>`)).join('')}</tr>`;
  const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border="1">${fila(cab, true)}${datos.map((f) => fila(f)).join('')}</table></body></html>`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + html], { type: 'application/vnd.ms-excel;charset=utf-8' }));
  a.download = `tarjetas-bbva-${new Date().toISOString().slice(0, 10)}.xls`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function TarjetasBbva() {
  const { marcas } = useAuth();
  // Todas las marcas donde el rol puede ver la bandeja: una sola lista con etiqueta de marca.
  const visiblesMarcas = useMemo(() => marcas.filter((m) => ROLES.includes(m.rol.nombre.toLowerCase())), [marcas]);
  const [lista, setLista] = useState<Consulta[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [filtro, setFiltro] = useState<'' | Estado>('');
  const [vista, setVista] = useState<Vista>('');
  const [q, setQ] = useState('');
  const [selId, setSelId] = useState<string | null>(null);
  const [notas, setNotas] = useState('');
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    if (!visiblesMarcas.length) return setCargando(false);
    try {
      const res = await Promise.allSettled(
        visiblesMarcas.map(async (m) =>
          (await api.get<Contacto[]>('/contacto-web', { marcaId: m.marcaId })).filter((c) => c.tipo === 'TARJETA_BBVA').map((c) => leer(c, m.marcaId, m.marca.nombre)),
        ),
      );
      const ok = res.flatMap((r) => (r.status === 'fulfilled' ? r.value : []));
      setLista(ok.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      const falla = res.find((r) => r.status === 'rejected') as PromiseRejectedResult | undefined;
      setError(falla ? (falla.reason instanceof ApiError ? falla.reason.message : 'No se pudieron cargar todas las consultas.') : '');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudieron cargar las consultas.');
    } finally {
      setCargando(false);
    }
  }, [visiblesMarcas]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // Abre la consulta de ?id= (viene del aviso por correo/notificación).
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('id');
    if (id) setSelId(id);
  }, []);

  const variasMarcas = new Set(lista.map((c) => c.marcaId)).size > 1;
  const sel = lista.find((c) => c.id === selId) ?? null;
  useEffect(() => {
    setNotas(sel?.notas ?? '');
  }, [sel?.id, sel?.notas]);

  const visibles = useMemo(() => {
    const t = q.trim().toLowerCase();
    return lista.filter(
      (c) =>
        (!filtro || c.estado === filtro) &&
        (vista === '' || (vista === 'solicito' ? !!c.solicito : vista === 'ofertas' ? c.ofertas.length > 0 : c.ofertas.length === 0)) &&
        (!t || `${c.nombre} ${c.marca} ${c.dni} ${c.email} ${c.celular ?? ''}`.toLowerCase().includes(t)),
    );
  }, [lista, filtro, vista, q]);

  const cuenta = (e: '' | Estado) => lista.filter((c) => !e || c.estado === e).length;
  const conOfertas = lista.filter((c) => c.ofertas.length > 0).length;
  const conSolicitud = lista.filter((c) => c.solicito).length;

  async function actualizar(c: Consulta, cambios: { estado?: Estado; notas?: string }) {
    setGuardando(true);
    try {
      const nuevo = await api.patch<Contacto>(`/contacto-web/${c.id}`, cambios, { marcaId: c.marcaId });
      setLista((ls) => ls.map((x) => (x.id === c.id ? leer(nuevo, c.marcaId, c.marca) : x)));
      setError('');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo guardar.');
    } finally {
      setGuardando(false);
    }
  }

  async function eliminar(c: Consulta) {
    if (!await confirmar(`¿Eliminar la consulta de ${c.nombre}? Esta acción no se puede deshacer.`)) return;
    try {
      await api.delete(`/contacto-web/${c.id}`, { marcaId: c.marcaId });
      setSelId(null);
      await cargar();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo eliminar.');
    }
  }

  return (
    <>
      <PageHead
        title="Tarjetas BBVA"
        subtitle="Consultas de la landing /tarjetas-bbva: quién consultó, qué ofertas le salieron y qué tarjeta eligió. La contratación se completa en BBVA."
        actions={
          <div className="ax-cluster" style={{ gap: 'var(--ax-space-2)' }}>
            <button type="button" className="ax-btn ax-btn--secondary" disabled={visibles.length === 0} onClick={() => csv(visibles)}>
              <span className="ax-btn__label">Exportar CSV</span>
            </button>
            <button type="button" className="ax-btn ax-btn--secondary" disabled={visibles.length === 0} onClick={() => excel(visibles)}>
              <span className="ax-btn__label">Exportar Excel</span>
            </button>
          </div>
        }
      />

      {error && (
        <div role="alert" className="ax-alert ax-alert--danger" style={{ marginBlockEnd: 'var(--ax-space-4)', padding: 'var(--ax-space-3) var(--ax-space-4)' }}>
          <div className="ax-alert__content"><p className="ax-alert__message" style={{ color: 'var(--ax-danger-500)' }}>{error}</p></div>
        </div>
      )}

      <div className="ax-cluster" style={{ gap: 'var(--ax-space-4)', flexWrap: 'wrap', marginBlockEnd: 'var(--ax-space-4)' }}>
        {[
          { label: 'Consultas', valor: lista.length },
          { label: 'Con ofertas', valor: conOfertas },
          { label: 'Eligieron tarjeta', valor: conSolicitud },
          { label: 'Por atender', valor: cuenta('NUEVO') },
        ].map((k) => (
          <div key={k.label} className="ax-card" style={{ minWidth: 150, flex: '1 1 150px' }}>
            <div className="ax-card__body">
              <div style={{ fontSize: 'var(--ax-text-sm)', color: 'var(--ax-text-muted)' }}>{k.label}</div>
              <div style={{ fontSize: 'var(--ax-text-2xl, 1.75rem)', fontWeight: 'var(--ax-weight-semibold)', color: 'var(--ax-text-strong)' }}>{k.valor}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="ax-dash-grid">
        <section className="ax-card ax-col--12" role="region" aria-label="Consultas BBVA" style={{ alignSelf: 'start' }}>
          <div className="ax-card__body">
            <div className="ax-cluster" style={{ gap: 'var(--ax-space-3)', justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <div className="ax-cluster" style={{ gap: 'var(--ax-space-3)', flexWrap: 'wrap' }}>
                <div className="ax-btn-group ax-btn-group--segmented" role="radiogroup" aria-label="Filtrar por estado">
                  {([{ v: '' as const, label: 'Todos' }, ...ESTADOS] as { v: '' | Estado; label: string }[]).map((e) => (
                    <button key={e.label} type="button" role="radio" aria-checked={filtro === e.v} className={`ax-btn ax-btn--sm${filtro === e.v ? ' is-selected' : ''}`} onClick={() => setFiltro(e.v)}>
                      {e.label} ({cuenta(e.v)})
                    </button>
                  ))}
                </div>
                <div className="ax-btn-group ax-btn-group--segmented" role="radiogroup" aria-label="Filtrar por resultado">
                  {VISTAS.map((t) => (
                    <button key={t.label} type="button" role="radio" aria-checked={vista === t.v} className={`ax-btn ax-btn--sm${vista === t.v ? ' is-selected' : ''}`} onClick={() => setVista(t.v)}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <input type="search" className="ax-input" placeholder="Buscar nombre, DNI, correo…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar consultas" style={{ maxWidth: 260 }} />
            </div>
          </div>
          <div className="ax-table-wrap">
            <table className="ax-table ax-table--hover">
              <thead className="ax-table__head">
                <tr>
                  <th className="ax-table__th" scope="col">Cliente</th>
                  <th className="ax-table__th" scope="col">Ofertas</th>
                  <th className="ax-table__th" scope="col">Eligió</th>
                  <th className="ax-table__th" scope="col">Estado</th>
                  <th className="ax-table__th" scope="col">Recibido</th>
                  <th className="ax-table__th" scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {cargando ? (
                  <tr><td className="ax-table__td" colSpan={6}>Cargando…</td></tr>
                ) : visibles.length === 0 ? (
                  <tr><td className="ax-table__td" colSpan={6} style={{ color: 'var(--ax-text-muted)' }}>{lista.length === 0 ? 'Todavía no hay consultas. Aparecerán cuando alguien use la landing de tarjetas BBVA.' : 'Ninguna consulta coincide con el filtro.'}</td></tr>
                ) : (
                  visibles.map((c) => (
                    <tr key={c.id} className="ax-table__row" onClick={() => setSelId(c.id)} tabIndex={0} onKeyDown={teclaFila(() => setSelId(c.id))} style={{ cursor: 'pointer', background: c.id === selId ? 'var(--ax-surface-subtle)' : undefined }}>
                      <td className="ax-table__td">
                        <div style={{ fontWeight: 'var(--ax-weight-semibold)', color: 'var(--ax-text-strong)' }}>
                          {c.nombre} {variasMarcas && <span className={`ax-badge ax-badge--soft ax-badge--sm ${badgeMarca(c.marca)}`}>{c.marca}</span>}
                        </div>
                        <div style={{ fontSize: 'var(--ax-text-xs)', color: 'var(--ax-text-subtle)' }}>{c.dni ? `DNI ${c.dni} · ` : ''}{c.celular || c.email}</div>
                      </td>
                      <td className="ax-table__td">
                        {c.ofertas.length > 0 ? <span className="ax-badge ax-badge--soft ax-badge--sm ax-badge--info">{c.ofertas.length} {c.ofertas.length === 1 ? 'oferta' : 'ofertas'}</span> : <span style={{ color: 'var(--ax-text-muted)' }}>Sin ofertas</span>}
                      </td>
                      <td className="ax-table__td">{c.solicito ? <span className="ax-badge ax-badge--soft ax-badge--sm ax-badge--success">{c.solicito}</span> : <span style={{ color: 'var(--ax-text-muted)' }}>—</span>}</td>
                      <td className="ax-table__td"><span className={`ax-badge ax-badge--soft ax-badge--sm ${meta(c.estado).badge}`}>{meta(c.estado).label}</span></td>
                      <td className="ax-table__td" style={{ fontSize: 'var(--ax-text-sm)', color: 'var(--ax-text-muted)' }}>{fecha(c.createdAt)}</td>
                      <td className="ax-table__td" onClick={(e) => e.stopPropagation()}>
                        <div className="ax-cluster" style={{ gap: 'var(--ax-space-2)', flexWrap: 'nowrap' }}>
                          <button type="button" className="ax-btn ax-btn--secondary ax-btn--sm" onClick={() => setSelId(c.id)} aria-label={`Ver y gestionar la consulta de ${c.nombre}`}>Gestionar</button>
                          <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" onClick={() => eliminar(c)} aria-label={`Eliminar la consulta de ${c.nombre}`} style={{ color: 'var(--ax-danger-500)' }}>Eliminar</button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {sel && (
          <Modal titulo={sel.nombre} subtitulo={`Consulta de tarjetas BBVA · ${sel.marca}`} onCerrar={() => setSelId(null)}>
              <dl style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 'var(--ax-space-2) var(--ax-space-4)', fontSize: 'var(--ax-text-sm)', margin: 0 }}>
                {sel.dni && (<><dt style={{ color: 'var(--ax-text-muted)' }}>DNI</dt><dd style={{ margin: 0 }}>{sel.dni}</dd></>)}
                <dt style={{ color: 'var(--ax-text-muted)' }}>Marca</dt>
                <dd style={{ margin: 0 }}>{sel.marca}</dd>
                <dt style={{ color: 'var(--ax-text-muted)' }}>Correo</dt>
                <dd style={{ margin: 0, wordBreak: 'break-all' }}><a href={`mailto:${sel.email}`}>{sel.email}</a></dd>
                {sel.celular && (<><dt style={{ color: 'var(--ax-text-muted)' }}>Celular</dt><dd style={{ margin: 0 }}><a href={`https://wa.me/51${sel.celular}`} target="_blank" rel="noreferrer">{sel.celular} (WhatsApp)</a></dd></>)}
                {sel.origen && (<><dt style={{ color: 'var(--ax-text-muted)' }}>Página</dt><dd style={{ margin: 0 }}>{sel.origen}</dd></>)}
                <dt style={{ color: 'var(--ax-text-muted)' }}>Recibido</dt>
                <dd style={{ margin: 0 }}>{fecha(sel.createdAt)}</dd>
                {sel.atendidoPor && (<><dt style={{ color: 'var(--ax-text-muted)' }}>Gestionó</dt><dd style={{ margin: 0 }}>{sel.atendidoPor}</dd></>)}
              </dl>

              <div className="ax-field">
                <span className="ax-label">Ofertas de BBVA</span>
                {sel.ofertas.length > 0 ? (
                  <ul style={{ margin: 0, paddingInlineStart: 'var(--ax-space-4)', fontSize: 'var(--ax-text-sm)' }}>
                    {sel.ofertas.map((o) => <li key={o}>{o}</li>)}
                  </ul>
                ) : (
                  <p style={{ margin: 0, fontSize: 'var(--ax-text-sm)', color: 'var(--ax-text-muted)' }}>BBVA no devolvió ofertas para este DNI.</p>
                )}
              </div>

              <div className="ax-field">
                <span className="ax-label">Tarjeta elegida</span>
                <p style={{ margin: 0, fontSize: 'var(--ax-text-sm)' }}>{sel.solicito ?? 'Todavía no pasó a solicitarla en BBVA.'}</p>
              </div>

              <div className="ax-field">
                <label className="ax-label" htmlFor="bbva-estado">Estado</label>
                <Select id="bbva-estado" className="ax-select" value={sel.estado} disabled={guardando} onChange={(e) => actualizar(sel, { estado: e.target.value as Estado })}>
                  {ESTADOS.map((e) => <option key={e.v} value={e.v}>{e.label}</option>)}
                </Select>
              </div>

              <div className="ax-field">
                <label className="ax-label" htmlFor="bbva-notas">Notas internas</label>
                <textarea id="bbva-notas" className="ax-textarea" rows={4} maxLength={2000} value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Llamada, acuerdos, próximos pasos…" />
                <div className="ax-cluster" style={{ justifyContent: 'flex-end' }}>
                  <button type="button" className="ax-btn ax-btn--primary ax-btn--sm" disabled={guardando || notas === (sel.notas ?? '')} onClick={() => actualizar(sel, { notas })}>
                    <span className="ax-btn__label">Guardar notas</span>
                  </button>
                </div>
              </div>

              <button type="button" className="ax-btn ax-btn--ghost ax-btn--sm" style={{ alignSelf: 'flex-start' }} onClick={() => eliminar(sel)}>Eliminar consulta</button>
          </Modal>
        )}
      </div>
    </>
  );
}

export default TarjetasBbva;
