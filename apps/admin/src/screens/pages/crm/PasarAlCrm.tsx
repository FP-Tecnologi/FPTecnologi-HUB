'use client';
/* Leads del cotizador y consultas web: quien gestiona la bandeja (admin o jefe comercial) las pasa al CRM como oportunidad
   y elige el responsable. Si ya está en el CRM muestra quién la lleva; si no tiene responsable, deja asignarlo. */
import { useEffect, useState } from 'react';
import { enlaceOportunidad } from '../../../lib/crm';
import { api } from '../../../lib/api';
import { useAuth, ApiError } from '../../../context/AuthContext';

interface Persona { id: string; nombre: string | null; email: string }
interface Opp { id: string; numero: string; asignado: Persona | null }

export function PasarAlCrm({ origen, id }: { origen: 'COTIZADOR' | 'CONTACTO_WEB'; id: string }) {
  const { marcas, activeMarcaId } = useAuth();
  const rol = marcas.find((m) => m.marcaId === activeMarcaId)?.rol.nombre;
  const puede = rol === 'admin' || rol === 'jefe_comercial';
  const [opp, setOpp] = useState<Opp | null | undefined>(undefined);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [elegido, setElegido] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!puede) return;
    let vigente = true;
    setOpp(undefined); setElegido(''); setError('');
    api.get<Opp>(`/crm/por-origen?origen=${origen}&id=${encodeURIComponent(id)}`)
      .then((o) => vigente && setOpp(o))
      .catch((e) => { if (!vigente) return; setOpp(null); if (!(e instanceof ApiError && e.statusCode === 404)) setError('No se pudo consultar el CRM.'); });
    api.get<Persona[]>('/crm/asignables').then((p) => vigente && setPersonas(p)).catch(() => vigente && setError('No se pudo cargar el equipo.'));
    return () => { vigente = false; };
  }, [origen, id, puede, activeMarcaId]);

  if (!puede || opp === undefined) return null;

  async function pasar() {
    setBusy(true); setError('');
    try { setOpp(await api.post<Opp>('/crm/pasar', { origen, id, asignadoId: elegido })); }
    catch (e) { setError(e instanceof ApiError ? e.message : 'No se pudo pasar al CRM.'); }
    finally { setBusy(false); }
  }

  return (
    <span className="ax-cluster" style={{ gap: 'var(--ax-space-2)' }}>
      {error && <span role="alert" style={{ fontSize: 'var(--ax-text-xs)', color: 'var(--ax-danger-500)' }}>{error}</span>}
      {opp && <a href={enlaceOportunidad(opp.id, activeMarcaId)} target="_blank" rel="noopener noreferrer" style={{ fontSize: 'var(--ax-text-sm)' }}>{opp.numero}{opp.asignado ? ` · ${opp.asignado.nombre || opp.asignado.email}` : ' · sin responsable'}</a>}
      {!opp?.asignado && (<>
        <select className="ax-select ax-select--sm" aria-label="Responsable" value={elegido} onChange={(e) => setElegido(e.target.value)} style={{ width: 'auto' }}>
          <option value="">Elige responsable…</option>
          {personas.map((p) => <option key={p.id} value={p.id}>{p.nombre || p.email}</option>)}
        </select>
        <button type="button" className="ax-btn ax-btn--primary ax-btn--sm" disabled={busy || !elegido} onClick={pasar}><span className="ax-btn__label">{opp ? 'Asignar' : 'Pasar al CRM'}</span></button>
      </>)}
    </span>
  );
}
