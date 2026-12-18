'use client';
/*
 * FPTecnologi-HUB — Garantías (GET /garantias). El comercial registra cada venta; la garantía corre desde la fecha de
 * venta y el cliente la consulta en la web. El estado y los días restantes vienen de la API.
 */
import { useCallback, useEffect, useState } from 'react';
import { PageHead } from '../../components/shell/PageHead';
import { confirmar } from '../../components/ui/Dialogos';
import { useAuth, ApiError } from '../../context/AuthContext';
import { api } from '../../lib/api';

type Estado = 'VIGENTE' | 'POR_VENCER' | 'VENCIDA';
interface Venta {
  id: string; numeroParte: string; numeroSerie: string; cliente: string; tipoDocumento: string; nroDocumento: string;
  email: string; comprobante: string | null; fechaVenta: string; meses: number; fechaFin: string;
  correoEnviadoAt: string | null; estado: Estado; diasRestantes: number; correoEnviado?: boolean;
}

const ESTADOS: Record<Estado, { texto: string; badge: string }> = {
  VIGENTE: { texto: 'Vigente', badge: 'ax-badge--success' },
  POR_VENCER: { texto: 'Por vencer', badge: 'ax-badge--warning' },
  VENCIDA: { texto: 'Vencida', badge: 'ax-badge--danger' },
};
const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-PE', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Lima' });
const vacio = () => ({ numeroParte: '', numeroSerie: '', cliente: '', tipoDocumento: 'RUC', nroDocumento: '', email: '', comprobante: '', fechaVenta: hoy(), meses: '12' });
type Form = ReturnType<typeof vacio>;

export function Garantias() {
  const { activeMarcaId } = useAuth();
  const [lista, setLista] = useState<Venta[]>([]);
  const [estado, setEstado] = useState<'' | Estado>('');
  const [q, setQ] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [form, setForm] = useState<Form | null>(null);
  const [editando, setEditando] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const falla = (e: unknown, t: string) => setError(e instanceof ApiError ? e.message : t);

  const cargar = useCallback(async () => {
    try {
      const p = new URLSearchParams();
      if (estado) p.set('estado', estado);
      if (q.trim()) p.set('q', q.trim());
      setLista(await api.get<Venta[]>(`/garantias?${p}`));
      setError('');
    } catch (e) {
      setLista([]);
      falla(e, 'No se pudieron cargar las ventas.');
    } finally {
      setCargando(false);
    }
  }, [estado, q, activeMarcaId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const t = setTimeout(() => void cargar(), 300);
    return () => clearTimeout(t);
  }, [cargar]);
  useEffect(() => { setForm(null); setEditando(null); setAviso(''); }, [activeMarcaId]);

  const correo = (v: Venta) => (v.correoEnviado ? `Correo enviado a ${v.email}.` : `La venta quedó guardada, pero el correo a ${v.email} no salió. Usa «Enviar correo» para reintentar.`);

  async function guardar(ev: React.FormEvent) {
    ev.preventDefault();
    if (!form) return;
    setGuardando(true);
    setError('');
    setAviso('');
    try {
      const cuerpo = { ...form, comprobante: form.comprobante || undefined, meses: Number(form.meses) };
      if (editando) {
        await api.patch(`/garantias/${editando}`, cuerpo);
        setAviso('Venta corregida. El correo no se reenvía solo.');
      } else {
        setAviso(correo(await api.post<Venta>('/garantias', cuerpo)));
      }
      setForm(null);
      setEditando(null);
      await cargar();
    } catch (e) {
      falla(e, 'No se pudo guardar la venta.');
    } finally {
      setGuardando(false);
    }
  }

  async function reenviar(v: Venta) {
    if (!await confirmar(`¿Enviar la constancia de garantía a ${v.email}?`)) return;
    try {
      setAviso(correo(await api.post<Venta>(`/garantias/${v.id}/correo`)));
      await cargar();
    } catch (e) {
      falla(e, 'No se pudo enviar el correo.');
    }
  }

  async function eliminar(v: Venta) {
    if (!await confirmar(`¿Eliminar la venta ${v.numeroSerie} de ${v.cliente}? El cliente dejará de ver su garantía.`)) return;
    try {
      await api.delete(`/garantias/${v.id}`);
      await cargar();
    } catch (e) {
      falla(e, 'No se pudo eliminar (solo un administrador puede).');
    }
  }

  function editar(v: Venta) {
    setEditando(v.id);
    setForm({ numeroParte: v.numeroParte, numeroSerie: v.numeroSerie, cliente: v.cliente, tipoDocumento: v.tipoDocumento, nroDocumento: v.nroDocumento, email: v.email, comprobante: v.comprobante ?? '', fechaVenta: v.fechaVenta.slice(0, 10), meses: String(v.meses) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const campo = (k: keyof Form, etiqueta: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="ax-field">
      <span className="ax-label">{etiqueta}</span>
      <input className="ax-input" required={k !== 'comprobante'} value={form?.[k] ?? ''} onChange={(e) => setForm((f) => f && { ...f, [k]: e.target.value })} {...extra} />
    </label>
  );

  return (
    <>
      <PageHead
        title="Garantías"
        subtitle="Registra cada venta: la garantía corre desde la fecha de venta y el cliente la consulta en la web."
        actions={<button type="button" className="ax-btn ax-btn--primary" onClick={() => { setEditando(null); setForm(vacio()); }}>Registrar venta</button>}
      />
      {error && <div className="ax-alert ax-alert--danger" role="alert">{error}</div>}
      {aviso && <div className="ax-alert ax-alert--info" role="status">{aviso}</div>}

      {form && (
        <form className="ax-card" onSubmit={guardar}>
          <div className="ax-card__body" style={{ display: 'grid', gap: 'var(--ax-space-3)', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            {campo('numeroParte', 'Número de parte', { minLength: 5, maxLength: 60 })}
            {campo('numeroSerie', 'Número de serie', { minLength: 4, maxLength: 60 })}
            {campo('cliente', 'Cliente o razón social', { maxLength: 160 })}
            <label className="ax-field">
              <span className="ax-label">Tipo de documento</span>
              <select className="ax-input" value={form.tipoDocumento} onChange={(e) => setForm({ ...form, tipoDocumento: e.target.value })}>
                <option>RUC</option><option>DNI</option><option>CE</option>
              </select>
            </label>
            {campo('nroDocumento', 'Número de documento', { minLength: 8, maxLength: 12 })}
            {campo('email', 'Correo del cliente', { type: 'email' })}
            {campo('comprobante', 'Comprobante (opcional)', { maxLength: 40 })}
            {campo('fechaVenta', 'Fecha de venta', { type: 'date', max: hoy() })}
            {campo('meses', 'Meses de garantía', { type: 'number', min: 1, max: 120 })}
            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 'var(--ax-space-2)' }}>
              <button type="submit" className="ax-btn ax-btn--primary" disabled={guardando}>{guardando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Registrar y enviar correo'}</button>
              <button type="button" className="ax-btn ax-btn--secondary" onClick={() => setForm(null)}>Cancelar</button>
            </div>
          </div>
        </form>
      )}

      <div className="ax-card">
        <div className="ax-card__body" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--ax-space-2)' }}>
          <input className="ax-input" style={{ maxWidth: 360 }} aria-label="Buscar venta" placeholder="Cliente, documento, serie, parte o comprobante" value={q} maxLength={60} onChange={(e) => setQ(e.target.value)} />
          <select className="ax-input" style={{ maxWidth: 200 }} aria-label="Estado" value={estado} onChange={(e) => setEstado(e.target.value as '' | Estado)}>
            <option value="">Todos los estados</option>
            <option value="VIGENTE">Vigentes</option>
            <option value="POR_VENCER">Por vencer (30 días)</option>
            <option value="VENCIDA">Vencidas</option>
          </select>
        </div>
        <div className="ax-table-wrap" style={{ overflowX: 'auto' }}>
          <table className="ax-table">
            <thead><tr><th>Cliente</th><th>Equipo</th><th>Venta</th><th>Fin</th><th>Estado</th><th>Acciones</th></tr></thead>
            <tbody>
              {lista.map((v) => (
                <tr key={v.id}>
                  <td>{v.cliente}<br /><small>{v.tipoDocumento} {v.nroDocumento}</small></td>
                  <td>{v.numeroSerie}<br /><small>{v.numeroParte}</small></td>
                  <td>{fecha(v.fechaVenta)}</td>
                  <td>{fecha(v.fechaFin)}</td>
                  <td><span className={`ax-badge ${ESTADOS[v.estado].badge}`}>{ESTADOS[v.estado].texto}</span>{v.estado !== 'VENCIDA' && <><br /><small>{v.diasRestantes} días</small></>}</td>
                  <td>
                    <button type="button" className="ax-btn ax-btn--secondary" onClick={() => editar(v)}>Editar</button>{' '}
                    <button type="button" className="ax-btn ax-btn--secondary" onClick={() => void reenviar(v)}>{v.correoEnviadoAt ? 'Reenviar correo' : 'Enviar correo'}</button>{' '}
                    <button type="button" className="ax-btn ax-btn--secondary" onClick={() => void eliminar(v)}>Eliminar</button>
                  </td>
                </tr>
              ))}
              {!cargando && !lista.length && <tr><td colSpan={6}>No hay ventas registradas con ese criterio.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
