'use client';
/* Botón «Ver en CRM» de las bandejas (Leads, Cotizaciones, Contactos, Presupuestos): abre la oportunidad que esta
   solicitud creó o alimentó. Solo para admin y comercial (los roles del CRM). */
import { useState } from 'react';
import { enlaceOportunidad } from '../../../lib/crm';
import { api } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';

export function VerEnCrm({ origen, id }: { origen: 'COTIZADOR' | 'COTIZACION' | 'CONTACTO_WEB' | 'PRESUPUESTO'; id: string }) {
  const { marcas, activeMarcaId } = useAuth();
  const rol = marcas.find((m) => m.marcaId === activeMarcaId)?.rol.nombre;
  const [aviso, setAviso] = useState('');
  if (rol !== 'admin' && rol !== 'jefe_comercial' && rol !== 'comercial') return null;

  async function ir() {
    setAviso('');
    try {
      const o = await api.get<{ id: string }>(`/crm/por-origen?origen=${origen}&id=${encodeURIComponent(id)}`);
      window.open(enlaceOportunidad(o.id, activeMarcaId), '_blank', 'noopener');
    } catch {
      setAviso('No hay una oportunidad tuya para esta solicitud (llegó antes del CRM o la lleva otro comercial).');
    }
  }
  return (
    <span className="ax-cluster" style={{ gap: 'var(--ax-space-2)' }}>
      {aviso && <span role="status" style={{ fontSize: 'var(--ax-text-xs)', color: 'var(--ax-text-subtle)' }}>{aviso}</span>}
      <button type="button" className="ax-btn ax-btn--secondary ax-btn--sm" onClick={ir}><span className="ax-btn__label">Ver en CRM</span></button>
    </span>
  );
}
