'use client';
/*
 * Botón «Buscar en SUNAT» / «Buscar en RENIEC» junto a un RUC o DNI: trae los datos oficiales para no escribirlos a mano
 * (API /crm/global/consulta/*). Con `auto` busca solo al terminar de escribir un número completo (pausa de 0,8 s, una vez
 * por número); el plan del proveedor tiene un tope mensual y la API guarda cada número 30 días.
 */
import { useEffect, useRef, useState } from 'react';
import { api, ApiError } from '@/lib/api';

export interface DatosRuc { ruc: string; razonSocial: string; estado: string; condicion: string; direccion: string | null }
export interface DatosDni { dni: string; nombres: string; apellidos: string; nombreCompleto: string }

export function tipoDocumento(numero: string): 'ruc' | 'dni' | null {
  return /^\d{11}$/.test(numero) ? 'ruc' : /^\d{8}$/.test(numero) ? 'dni' : null;
}

export function BotonConsulta({ numero, onRuc, onDni, auto = false }: { numero: string; onRuc?: (d: DatosRuc) => void; onDni?: (d: DatosDni) => void; auto?: boolean }) {
  const [estado, setEstado] = useState<{ cargando?: boolean; texto?: string; tono?: 'ok' | 'aviso' | 'error' }>({});
  const tipo = tipoDocumento(numero.trim());
  const valido = !!tipo && !(tipo === 'ruc' && !onRuc) && !(tipo === 'dni' && !onDni);
  const buscado = useRef(numero.trim());

  // Al abrir una ficha que ya tiene número no se consulta; solo cuando el comercial escribe uno nuevo.
  useEffect(() => {
    const n = numero.trim();
    if (!auto || !valido || buscado.current === n) { if (!valido) setEstado({}); return; }
    const t = window.setTimeout(() => { buscado.current = n; void buscar(); }, 800);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numero, auto, valido]);

  if (!valido) return null;

  async function buscar() {
    setEstado({ cargando: true });
    try {
      if (tipo === 'ruc') {
        const d = await api.get<DatosRuc>(`/crm/global/consulta/ruc/${numero.trim()}`, { marcaId: null });
        onRuc!(d);
        const alerta = d.estado !== 'ACTIVO' || d.condicion !== 'HABIDO';
        setEstado({ texto: `${d.razonSocial} · ${d.estado || 'sin estado'} · ${d.condicion || 'sin condición'}${alerta ? ' — revisa antes de venderle a crédito' : ''}`, tono: alerta ? 'aviso' : 'ok' });
      } else {
        const d = await api.get<DatosDni>(`/crm/global/consulta/dni/${numero.trim()}`, { marcaId: null });
        onDni!(d);
        setEstado({ texto: d.nombreCompleto, tono: 'ok' });
      }
    } catch (e) {
      setEstado({ texto: e instanceof ApiError ? e.message : 'No se pudo consultar. Completa los datos a mano.', tono: 'error' });
    }
  }

  const color = estado.tono === 'error' ? 'var(--ax-danger-500)' : estado.tono === 'aviso' ? 'var(--ax-warning-600, #b45309)' : 'var(--ax-success-600, #15803d)';
  return (
    <div className="flex flex-wrap items-center gap-2" style={{ gridColumn: '1 / -1' }}>
      <button type="button" className={`ax-btn ax-btn--secondary ax-btn--sm${estado.cargando ? ' is-loading' : ''}`} aria-busy={!!estado.cargando} disabled={estado.cargando} onClick={() => void buscar()}>
        <span className="ax-btn__spinner" aria-hidden="true"></span>
        <span className="ax-btn__label">{auto ? 'Volver a buscar' : tipo === 'ruc' ? 'Buscar en SUNAT' : 'Buscar en RENIEC'}</span>
      </button>
      {estado.texto && <span role="status" className="text-sm" style={{ color }}>{estado.texto}</span>}
    </div>
  );
}
