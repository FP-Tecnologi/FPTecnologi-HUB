'use client';
import { useEffect, useRef, useState } from 'react';
import { Loader2, Search } from './iconosForm';
import Boton from './Boton';

const campo = 'mt-1 block min-h-11 w-full rounded-xl border border-grafito/40 bg-white px-4 py-2.5 text-base text-tinta';
const fecha = (d: string) => new Date(d).toLocaleDateString('es-PE', { timeZone: 'America/Lima', day: 'numeric', month: 'long', year: 'numeric' });
const ESTADOS: Record<string, string> = { RECIBIDO: 'Recibido', EN_PROCESO: 'En proceso', RESPONDIDO: 'Respondido' };
type Hoja = { codigo: string; tipo: string; estado: string; fecha: string; fechaLimite: string; respuesta?: string | null; respondidoAt?: string | null };

export default function ConsultaReclamo() {
  const [codigo, setCodigo] = useState('');
  const [documento, setDocumento] = useState('');
  const [cargando, setCargando] = useState(false);
  const [hoja, setHoja] = useState<Hoja | null>(null);
  const [error, setError] = useState('');
  const [vacio, setVacio] = useState(false);
  const salidaRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (hoja || error) salidaRef.current?.focus(); }, [hoja, error]);

  const consultar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setHoja(null); setError(''); setVacio(false);
    if (!codigo.trim() || !documento.trim()) { setVacio(true); setError('Ingresa el código y el documento.'); return; }
    setCargando(true);
    try {
      const res = await fetch('/api/hub/libro-reclamaciones/consulta', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ codigo: codigo.trim(), documento: documento.trim() }) });
      const j = await res.json().catch(() => ({}));
      if (res.ok) setHoja(j.data ?? j);
      else if (res.status === 404) setError('No encontramos una hoja con esos datos.');
      else if (res.status === 429) setError('Demasiadas consultas seguidas. Intenta de nuevo en unos minutos.');
      else setError('No pudimos consultar ahora. Intenta de nuevo más tarde.');
    } catch {
      setError('No pudimos consultar ahora. Intenta de nuevo más tarde.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="rounded-2xl bg-azul-claro p-5 sm:p-8">
      <form onSubmit={consultar} noValidate className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="c-codigo" className="text-sm font-medium text-tinta">Código de la hoja</label>
          <input id="c-codigo" name="codigo" value={codigo} onChange={(e) => { setCodigo(e.target.value); setVacio(false); }} maxLength={40} aria-invalid={vacio && !codigo.trim() ? true : undefined} aria-describedby={vacio && !codigo.trim() ? 'c-error' : undefined} placeholder="LR-0001-2026" className={campo} />
        </div>
        <div>
          <label htmlFor="c-doc" className="text-sm font-medium text-tinta">N.º de documento</label>
          <input id="c-doc" name="doc" value={documento} onChange={(e) => { setDocumento(e.target.value); setVacio(false); }} maxLength={40} aria-invalid={vacio && !documento.trim() ? true : undefined} aria-describedby={vacio && !documento.trim() ? 'c-error' : undefined} className={campo} />
        </div>
        <div className="sm:col-span-2">
          <Boton type="submit" disabled={cargando} icono={cargando ? Loader2 : Search} cargando={cargando} className="w-full sm:w-auto">
            Consultar estado
          </Boton>
        </div>
      </form>
      <div ref={salidaRef} tabIndex={-1} className="outline-none">
        {error && <p id="c-error" role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
        {hoja && (
          <dl role="status" className="mt-4 grid gap-1 text-tinta">
            <div><dt className="inline font-medium">Hoja: </dt><dd className="inline">{hoja.codigo} ({hoja.tipo === 'QUEJA' ? 'Queja' : 'Reclamo'})</dd></div>
            <div><dt className="inline font-medium">Estado: </dt><dd className="inline">{ESTADOS[hoja.estado] ?? hoja.estado}</dd></div>
            <div><dt className="inline font-medium">Registrada: </dt><dd className="inline">{fecha(hoja.fecha)}</dd></div>
            <div><dt className="inline font-medium">Fecha límite de respuesta: </dt><dd className="inline">{fecha(hoja.fechaLimite)}</dd></div>
            {hoja.respuesta && <div className="mt-2"><dt className="font-medium">Respuesta{hoja.respondidoAt ? ` (${fecha(hoja.respondidoAt)})` : ''}</dt><dd className="whitespace-pre-line break-words">{hoja.respuesta}</dd></div>}
          </dl>
        )}
      </div>
    </div>
  );
}
