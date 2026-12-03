'use client';
/*
 * FPTecnologi-HUB — CRM → Reportes: pipeline abierto (total y ponderado por probabilidad), ganado por mes, embudo por
 * etapa, desempeño por comercial y por origen (qué canal de la web trae ventas), conversión y ciclo de venta.
 * Montos separados por moneda (S/ y US$). Datos de GET /crm/reportes.
 */
import { useCallback, useEffect, useState } from 'react';
import { PageHead } from '../../../components/shell/PageHead';
import { ApexChart } from '../../../components/charts/ApexChart';
import { Card, Kpi, Vacio, viz } from '../../../components/dashboard/piezas';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import { Alerta, EtiquetaMarca, ORIGENES, SelectorAlcance, TIPOS_PROCESO, dinero, etapa, montos, msg, nombreDe, useAlcanceMarcas, useAsignables, useConfirmar, useVeTodoCrm, type Usuario, type Etapa, type MarcaRef, type Origen, type TipoProceso } from './comun';

interface Reporte {
  meses: number;
  totales: { abiertas: number; pipeline: Record<string, number>; ponderado: Record<string, number>; ganadas: number; perdidas: number; montoGanado: Record<string, number>; conversion: number | null; cicloDias: number | null };
  embudo: { etapa: Etapa; cantidad: number; montos: Record<string, number> }[];
  porMes: { mes: string; ganadas: number; perdidas: number; montos: Record<string, number> }[];
  porComercial: { asignadoId: string | null; nombre: string; abiertas: number; ganadas: number; perdidas: number; montos: Record<string, number>; conversion: number | null }[];
  porOrigen: { origen: Origen; creadas: number; ganadas: number; montos: Record<string, number> }[];
  porProceso?: { tipoProceso: TipoProceso | null; creadas: number; ganadas: number; montos: Record<string, number> }[];
  motivosPerdida?: { motivo: string; cantidad: number; montos: Record<string, number> }[];
}
const MES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const RANGOS = [3, 6, 12] as const;

export function CrmReportes({ propio = false }: { propio?: boolean }) {
  const { activeMarcaId } = useAuth();
  const [meses, setMeses] = useState<(typeof RANGOS)[number]>(12);
  const [r, setR] = useState<Reporte | null>(null);
  const [error, setError] = useState('');
  const alcance = useAlcanceMarcas();

  const cargar = useCallback(async () => {
    if (!activeMarcaId || alcance.todas) return;
    try { setR(await api.get<Reporte>(`/crm/reportes?meses=${meses}${propio ? '&mias=1' : ''}`)); setError(''); } catch (e) { setError(msg(e, 'No se pudieron cargar los reportes.')); }
  }, [activeMarcaId, meses, propio, alcance.todas]);
  useEffect(() => { cargar(); }, [cargar]);

  const monedas = r ? [...new Set(r.porMes.flatMap((m) => Object.keys(m.montos)))].sort() : [];
  const etiquetas = r?.porMes.map((m) => MES[Number(m.mes.slice(5)) - 1]!) ?? [];
  const t = r?.totales;

  if (alcance.todas) return <ReporteMarcas alcance={alcance} meses={meses} setMeses={setMeses} propio={propio} />;

  return (
    <>
      <PageHead sinMarca={alcance.todas} title={propio ? 'Mi reporte de ventas' : 'Reportes comerciales'} subtitle={propio ? 'Tus ventas ganadas, tu embudo y tu conversión.' : 'Ventas ganadas, embudo y desempeño del equipo comercial de la marca.'} actions={
        <div className="ax-cluster" style={{ gap: 'var(--ax-space-3)' }}>
          <SelectorAlcance alcance={alcance} />
          <div className="ax-segment" role="group" aria-label="Periodo">
            {RANGOS.map((n) => <button key={n} type="button" className="ax-segment__option" aria-pressed={meses === n} onClick={() => setMeses(n)}>{n} meses</button>)}
          </div>
        </div>
      } />
      {error && <div style={{ marginBlockEnd: 'var(--ax-space-4)' }}><Alerta>{error}</Alerta></div>}

      <div className="ax-dash-grid">
        <section className="ax-card ax-card--flat ax-col--12" aria-label="Resumen" aria-busy={!r}>
          <div className="ax-card__body"><div className="ax-statgroup">
            <Kpi icon="shopping-bag" tono="c2" label={`Ganado (${meses} meses)`} valor={t ? montos(t.montoGanado) : '—'} />
            <Kpi icon="briefcase-2" tono="c4" label="Pipeline abierto" valor={t ? montos(t.pipeline) : '—'} />
            <Kpi icon="sparkles" tono="c5" label="Pipeline ponderado" valor={t ? montos(t.ponderado) : '—'} />
            <Kpi icon="article" tono="c3" label="Oportunidades abiertas" valor={t ? String(t.abiertas) : '—'} />
            <Kpi icon="shield-check" tono="c6" label="Conversión (ganadas / cerradas)" valor={t?.conversion == null ? '—' : `${t.conversion}%`} />
            <Kpi icon="bell" tono="c2" label="Ciclo de venta promedio" valor={t?.cicloDias == null ? '—' : `${t.cicloDias} días`} />
          </div></div>
        </section>

        <MetasMes propio={propio} />

        <Card titulo="Ventas ganadas por mes" sub="Monto de las oportunidades ganadas, por mes de cierre" cols={8}>
          {r && r.porMes.some((m) => m.ganadas) ? (
            <ApexChart type="bar" height={300} legend={monedas.length > 1 ? 'bottom' : 'none'} ariaLabel="Ventas ganadas por mes"
              series={monedas.map((mon) => ({ name: mon === 'USD' ? 'US$' : 'S/', data: r.porMes.map((m) => Math.round((m.montos[mon] ?? 0) * 100) / 100) }))}
              apex={{ colors: viz(), plotOptions: { bar: { borderRadius: 4, columnWidth: '55%' } }, xaxis: { categories: etiquetas } }} />
          ) : <Vacio texto="Aún no hay oportunidades ganadas en este periodo." />}
        </Card>
        <Card titulo="Embudo actual" sub="Oportunidades abiertas por etapa" cols={4}>
          {r && r.embudo.some((e) => e.cantidad) ? (
            <ApexChart type="bar" height={300} legend="none" ariaLabel="Oportunidades abiertas por etapa"
              series={[{ name: 'Oportunidades', data: r.embudo.map((e) => e.cantidad) }]}
              apex={{ colors: viz(), plotOptions: { bar: { horizontal: true, borderRadius: 4, distributed: true, barHeight: '60%' } }, xaxis: { categories: r.embudo.map((e) => etapa(e.etapa).label), labels: { show: false } }, dataLabels: { enabled: true } }} />
          ) : <Vacio texto="No hay oportunidades abiertas." />}
        </Card>

        {!propio && (
        <Card titulo="Por comercial" sub="Abiertas hoy; ganadas y perdidas en el periodo" cols={8}>
          {r && r.porComercial.length ? (
            <div className="ax-table-wrap"><table className="ax-table">
              <thead className="ax-table__head"><tr>
                <th className="ax-table__th" scope="col">Comercial</th><th className="ax-table__th" scope="col">Abiertas</th><th className="ax-table__th" scope="col">Ganadas</th>
                <th className="ax-table__th" scope="col">Perdidas</th><th className="ax-table__th" scope="col">Conversión</th><th className="ax-table__th" scope="col">Monto ganado</th>
              </tr></thead>
              <tbody>{r.porComercial.map((c) => (
                <tr key={c.asignadoId ?? 'sin'} className="ax-table__row">
                  <td className="ax-table__td" style={{ color: c.asignadoId ? undefined : 'var(--ax-text-subtle)' }}>{c.nombre}</td>
                  <td className="ax-table__td ax-num">{c.abiertas}</td><td className="ax-table__td ax-num">{c.ganadas}</td><td className="ax-table__td ax-num">{c.perdidas}</td>
                  <td className="ax-table__td ax-num">{c.conversion == null ? '—' : `${c.conversion}%`}</td><td className="ax-table__td ax-num">{montos(c.montos)}</td>
                </tr>
              ))}</tbody>
            </table></div>
          ) : <Vacio />}
        </Card>
        )}
        <Card titulo="Por origen" sub="Qué canal trae oportunidades y cuáles se ganan" cols={propio ? 12 : 4}>
          {r && r.porOrigen.length ? (
            <ol className="ax-ranklist">
              {r.porOrigen.map((o, i) => {
                const max = Math.max(...r.porOrigen.map((x) => x.creadas), 1);
                return (
                  <li key={o.origen} className="ax-ranklist__item" title={`Ganado: ${montos(o.montos)}`}>
                    <span className="ax-ranklist__rank">{i + 1}</span>
                    <span className="ax-ranklist__label">{ORIGENES[o.origen]}</span>
                    <span className="ax-ranklist__value">{o.creadas} · {o.ganadas} gan.</span>
                    <span className="ax-ranklist__bar"><i style={{ width: `${(o.creadas / max) * 100}%` }} /></span>
                  </li>
                );
              })}
            </ol>
          ) : <Vacio />}
        </Card>

        <Card titulo="Por tipo de proceso" sub="Creadas y ganadas en el periodo" cols={6}>
          {r?.porProceso?.length ? (
            <div className="ax-table-wrap"><table className="ax-table">
              <thead className="ax-table__head"><tr>
                <th className="ax-table__th" scope="col">Proceso</th><th className="ax-table__th" scope="col">Creadas</th><th className="ax-table__th" scope="col">Ganadas</th><th className="ax-table__th" scope="col">Monto ganado</th>
              </tr></thead>
              <tbody>{r.porProceso.map((p) => (
                <tr key={p.tipoProceso ?? 'sin'} className="ax-table__row">
                  <td className="ax-table__td">{p.tipoProceso ? TIPOS_PROCESO[p.tipoProceso] : 'Sin definir'}</td>
                  <td className="ax-table__td ax-num">{p.creadas}</td><td className="ax-table__td ax-num">{p.ganadas}</td><td className="ax-table__td ax-num">{montos(p.montos)}</td>
                </tr>
              ))}</tbody>
            </table></div>
          ) : <Vacio />}
        </Card>
        <Card titulo="Motivos de pérdida" sub="Por qué se perdieron oportunidades en el periodo" cols={6}>
          {r?.motivosPerdida?.length ? (
            <ol className="ax-ranklist">
              {r.motivosPerdida.map((m, i) => (
                <li key={m.motivo} className="ax-ranklist__item" title={`Monto perdido: ${montos(m.montos)}`}>
                  <span className="ax-ranklist__rank">{i + 1}</span>
                  <span className="ax-ranklist__label">{m.motivo}</span>
                  <span className="ax-ranklist__value">{m.cantidad} · {montos(m.montos)}</span>
                  <span className="ax-ranklist__bar"><i style={{ width: `${(m.cantidad / r.motivosPerdida![0]!.cantidad) * 100}%` }} /></span>
                </li>
              ))}
            </ol>
          ) : <Vacio texto="No hay oportunidades perdidas en este periodo." />}
        </Card>
      </div>
    </>
  );
}

export default CrmReportes;

interface Resumen { abiertas: number; pipeline: Record<string, number>; ponderado: Record<string, number>; ganadas: number; perdidas: number; montoGanado: Record<string, number>; conversion: number | null }
interface ReporteGlobal { meses: number; totales: Resumen; porMarca: (Resumen & { marca: MarcaRef; rol: string })[] }

/** Reporte de la vista Comercial con «Todas mis marcas»: el resumen de ventas de cada marca y el total, sin mezclar monedas. */
function ReporteMarcas({ alcance, meses, setMeses, propio }: { alcance: ReturnType<typeof useAlcanceMarcas>; meses: number; setMeses: (n: (typeof RANGOS)[number]) => void; propio: boolean }) {
  const [r, setR] = useState<ReporteGlobal | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    setR(null);
    api.get<ReporteGlobal>(`/crm/global/reportes?meses=${meses}${propio ? '&mias=1' : ''}`).then((d) => { setR(d); setError(''); }).catch((e) => setError(msg(e, 'No se pudieron cargar los reportes.')));
  }, [meses, propio]);
  const t = r?.totales;
  return (
    <>
      <PageHead sinMarca={alcance.todas} title={propio ? 'Mi reporte de ventas' : 'Reportes comerciales'} subtitle="Ventas y embudo de todas tus marcas, marca por marca. Cambia a «Esta marca» para ver el detalle completo de una." actions={
        <div className="ax-cluster" style={{ gap: 'var(--ax-space-3)' }}>
          <SelectorAlcance alcance={alcance} />
          <div className="ax-segment" role="group" aria-label="Periodo">
            {RANGOS.map((n) => <button key={n} type="button" className="ax-segment__option" aria-pressed={meses === n} onClick={() => setMeses(n)}>{n} meses</button>)}
          </div>
        </div>
      } />
      {error && <div style={{ marginBlockEnd: 'var(--ax-space-4)' }}><Alerta>{error}</Alerta></div>}
      <div className="ax-dash-grid">
        <section className="ax-card ax-card--flat ax-col--12" aria-label="Resumen de todas las marcas" aria-busy={!r}>
          <div className="ax-card__body"><div className="ax-statgroup">
            <Kpi icon="shopping-bag" tono="c2" label={`Ganado (${meses} meses)`} valor={t ? montos(t.montoGanado) : '—'} />
            <Kpi icon="briefcase-2" tono="c4" label="Pipeline abierto" valor={t ? montos(t.pipeline) : '—'} />
            <Kpi icon="sparkles" tono="c5" label="Pipeline ponderado" valor={t ? montos(t.ponderado) : '—'} />
            <Kpi icon="article" tono="c3" label="Oportunidades abiertas" valor={t ? String(t.abiertas) : '—'} />
            <Kpi icon="shield-check" tono="c6" label="Conversión" valor={t?.conversion == null ? '—' : `${t.conversion}%`} />
          </div></div>
        </section>
        <Card titulo="Por marca" sub="Abiertas hoy; ganadas y perdidas en el periodo" cols={12}>
          {r && r.porMarca.length ? (
            <div className="ax-table-wrap"><table className="ax-table">
              <thead className="ax-table__head"><tr>
                <th className="ax-table__th" scope="col">Marca</th><th className="ax-table__th" scope="col">Abiertas</th><th className="ax-table__th" scope="col">Pipeline</th>
                <th className="ax-table__th" scope="col">Ganadas</th><th className="ax-table__th" scope="col">Perdidas</th><th className="ax-table__th" scope="col">Conversión</th><th className="ax-table__th" scope="col">Monto ganado</th>
              </tr></thead>
              <tbody>{r.porMarca.map((m) => (
                <tr key={m.marca.id} className="ax-table__row">
                  <td className="ax-table__td"><EtiquetaMarca m={m.marca} /></td>
                  <td className="ax-table__td ax-num">{m.abiertas}</td><td className="ax-table__td ax-num">{montos(m.pipeline)}</td>
                  <td className="ax-table__td ax-num">{m.ganadas}</td><td className="ax-table__td ax-num">{m.perdidas}</td>
                  <td className="ax-table__td ax-num">{m.conversion == null ? '—' : `${m.conversion}%`}</td><td className="ax-table__td ax-num">{montos(m.montoGanado)}</td>
                </tr>
              ))}</tbody>
            </table></div>
          ) : <Vacio texto={r ? 'Aún no hay oportunidades en tus marcas.' : 'Cargando…'} />}
        </Card>
      </div>
    </>
  );
}

interface MetaFila { id: string; usuarioId: string | null; usuario: Usuario | null; periodo: string; moneda: string; monto: number; ganado: number; avance: number | null }
const mesActual = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };

/** Metas de ventas del mes con su avance. Admin y jefe comercial las fijan (por comercial o para toda la marca); cada comercial ve la suya. */
function MetasMes({ propio }: { propio: boolean }) {
  const { activeMarcaId } = useAuth();
  const { puedeAsignar } = useVeTodoCrm();
  const asignables = useAsignables();
  const { confirmar, dialogo } = useConfirmar();
  const editable = puedeAsignar && !propio;
  const [periodo, setPeriodo] = useState(mesActual);
  const [metas, setMetas] = useState<MetaFila[] | null>(null);
  const [error, setError] = useState('');
  const [f, setF] = useState({ usuarioId: '', monto: '', moneda: 'PEN' });
  const [busy, setBusy] = useState(false);

  const cargar = useCallback(async () => {
    if (!activeMarcaId) return;
    try { setMetas((await api.get<{ metas: MetaFila[] }>(`/crm/metas?periodo=${periodo}`)).metas); setError(''); } catch (e) { setError(msg(e, 'No se pudieron cargar las metas.')); }
  }, [activeMarcaId, periodo]);
  useEffect(() => { cargar(); }, [cargar]);

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    const monto = Number(f.monto);
    if (!(monto >= 0) || f.monto === '') return setError('Escribe el monto de la meta.');
    setBusy(true);
    try { await api.put('/crm/metas', { periodo, usuarioId: f.usuarioId || undefined, monto, moneda: f.moneda }); setF({ ...f, monto: '' }); setError(''); await cargar(); }
    catch (err) { setError(msg(err, 'No se pudo guardar la meta.')); } finally { setBusy(false); }
  }
  async function quitar(m: MetaFila) {
    if (!(await confirmar('Quitar meta', `¿Quitar la meta de ${m.usuario ? nombreDe(m.usuario) : 'la marca'}?`))) return;
    try { await api.delete(`/crm/metas/${m.id}`); await cargar(); } catch (err) { setError(msg(err, 'No se pudo quitar la meta.')); }
  }

  return (
    <Card titulo="Metas del mes" sub="Lo ganado en el mes frente a la meta de cada comercial y de la marca" cols={12} accion={
      <input type="month" className="ax-input" aria-label="Mes de las metas" value={periodo} onChange={(e) => e.target.value && setPeriodo(e.target.value)} style={{ width: 'auto' }} />
    }>
      {error && <div style={{ marginBlockEnd: 'var(--ax-space-3)' }}><Alerta>{error}</Alerta></div>}
      {metas && metas.length ? (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 'var(--ax-space-3)' }}>
          {metas.map((m) => (
            <li key={m.id}>
              <div className="ax-cluster" style={{ justifyContent: 'space-between', gap: 'var(--ax-space-2)', flexWrap: 'wrap' }}>
                <b>{m.usuario ? nombreDe(m.usuario) : 'Toda la marca'}</b>
                <span className="ax-num" style={{ color: 'var(--ax-text-muted)' }}>{dinero(m.ganado, m.moneda)} de {dinero(m.monto, m.moneda)} · {m.avance == null ? '—' : `${m.avance}%`}
                  {editable && <button type="button" className="ax-btn ax-btn--link ax-btn--sm" onClick={() => quitar(m)} style={{ marginInlineStart: 8 }}>Quitar</button>}
                </span>
              </div>
              <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(m.avance ?? 0, 100)} aria-label={`Avance de la meta de ${m.usuario ? nombreDe(m.usuario) : 'la marca'}`}
                style={{ height: 8, borderRadius: 999, background: 'var(--ax-surface-subtle)', overflow: 'hidden', marginBlockStart: 6 }}>
                <div style={{ width: `${Math.min(m.avance ?? 0, 100)}%`, height: '100%', background: (m.avance ?? 0) >= 100 ? 'var(--ax-success-500)' : 'var(--ax-accent)', transition: 'width .4s' }} />
              </div>
            </li>
          ))}
        </ul>
      ) : <Vacio texto={metas ? (editable ? 'Aún no hay metas para este mes. Agrega la primera abajo.' : 'No tienes una meta fijada para este mes.') : 'Cargando…'} />}
      {editable && (
        <form onSubmit={guardar} className="ax-cluster" style={{ gap: 'var(--ax-space-3)', alignItems: 'flex-end', flexWrap: 'wrap', marginBlockStart: 'var(--ax-space-4)' }}>
          <div className="ax-field"><label className="ax-label" htmlFor="mt-u">Para</label>
            <select id="mt-u" className="ax-select" value={f.usuarioId} onChange={(e) => setF({ ...f, usuarioId: e.target.value })}>
              <option value="">Toda la marca</option>
              {asignables.map((u) => <option key={u.id} value={u.id}>{nombreDe(u)}</option>)}
            </select></div>
          <div className="ax-field"><label className="ax-label" htmlFor="mt-m">Meta</label><input id="mt-m" className="ax-input" type="number" inputMode="decimal" min={0} step="0.01" value={f.monto} onChange={(e) => setF({ ...f, monto: e.target.value })} placeholder="0.00" /></div>
          <div className="ax-field"><label className="ax-label" htmlFor="mt-c">Moneda</label>
            <select id="mt-c" className="ax-select" value={f.moneda} onChange={(e) => setF({ ...f, moneda: e.target.value })}><option value="PEN">S/</option><option value="USD">US$</option></select></div>
          <button type="submit" className="ax-btn ax-btn--primary ax-btn--sm" disabled={busy}>Guardar meta</button>
        </form>
      )}
      {dialogo}
    </Card>
  );
}
