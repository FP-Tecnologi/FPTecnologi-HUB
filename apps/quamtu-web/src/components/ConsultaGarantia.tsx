'use client';
// Consulta pública de garantía (API central: /public/garantias/consulta). La vigencia la calcula la API.
import { useState } from 'react';
import { Loader2, ShieldCheck } from 'lucide-react';
import { waUrl } from '@/lib/contacto';
import { hubJson, hubMensaje } from '@/lib/hub';

type Garantia = { numeroParte: string; numeroSerie: string; fechaVenta: string; fechaFin: string; meses: number; estado: 'VIGENTE' | 'POR_VENCER' | 'VENCIDA'; diasRestantes: number };

const campo = 'mt-1 w-full rounded-lg border border-line bg-[#fff] px-4 py-3 text-base outline-none focus:border-cyan';
const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-PE', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' });
const SELLO = {
  VIGENTE: { texto: 'Garantía vigente', clase: 'bg-[#e7f6ec] text-[#176534]' },
  POR_VENCER: { texto: 'Por vencer', clase: 'bg-[#fdf1d8] text-[#7a4d00]' },
  VENCIDA: { texto: 'Garantía vencida', clase: 'bg-[#fdeaea] text-[#a11616]' },
};

export default function ConsultaGarantia() {
  const [serie, setSerie] = useState('');
  const [documento, setDocumento] = useState('');
  const [dato, setDato] = useState<Garantia | null>(null);
  const [error, setError] = useState('');
  const [buscando, setBuscando] = useState(false);

  const consultar = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError('');
    setDato(null);
    setBuscando(true);
    try {
      const res = await hubJson('garantias/consulta', { numeroSerie: serie.trim(), documento: documento.trim() });
      const j = await res.json().catch(() => null);
      if (res.ok) setDato(j.data);
      else setError(hubMensaje(j, 'No pudimos consultar la garantía. Revisa los datos.'));
    } catch {
      setError('No pudimos consultar en este momento. Escríbenos por WhatsApp.');
    } finally {
      setBuscando(false);
    }
  };

  return (
    <>
      <form onSubmit={consultar} className="hud mt-8 grid gap-4 rounded-xl p-6">
        <label className="block text-sm font-bold">Número de serie<input required minLength={4} maxLength={60} value={serie} onChange={(e) => setSerie(e.target.value)} className={campo} /></label>
        <label className="block text-sm font-bold">DNI, RUC o CE<input required minLength={8} maxLength={12} value={documento} onChange={(e) => setDocumento(e.target.value.replace(/[^A-Za-z0-9]/g, ''))} className={campo} /></label>
        <button disabled={buscando} className="btn-neon inline-flex items-center justify-center gap-2 rounded-full px-8 py-4 font-display text-sm disabled:opacity-60">
          {buscando ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <ShieldCheck size={18} aria-hidden />} CONSULTAR
        </button>
      </form>

      <div aria-live="polite">
        {error && <p className="mt-5 rounded-lg bg-[#fdeaea] px-4 py-3 text-[#a11616]">{error}</p>}
        {dato && (
          <section className="hud mt-6 rounded-xl p-6">
            <p className={`inline-block rounded-full px-4 py-1 font-display text-sm font-bold ${SELLO[dato.estado].clase}`}>{SELLO[dato.estado].texto}</p>
            {dato.estado !== 'VENCIDA' && <p className="mt-4 font-display text-3xl font-bold text-claro">{dato.diasRestantes === 0 ? 'Último día' : `${dato.diasRestantes} días restantes`}</p>}
            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
              <dt className="font-bold">Número de serie</dt><dd>{dato.numeroSerie}</dd>
              <dt className="font-bold">Número de parte</dt><dd className="break-all">{dato.numeroParte}</dd>
              <dt className="font-bold">Fecha de compra</dt><dd>{fecha(dato.fechaVenta)}</dd>
              <dt className="font-bold">Cubierto hasta</dt><dd>{fecha(dato.fechaFin)} ({dato.meses} meses)</dd>
            </dl>
            <a href={waUrl(`Hola Quamtu, consulto por la garantía del equipo con serie ${dato.numeroSerie}.`)} target="_blank" rel="noreferrer" className="btn-borde mt-6 inline-flex items-center gap-2 rounded-full px-6 py-3 font-display text-xs">ESCRIBIR A SOPORTE</a>
          </section>
        )}
      </div>
    </>
  );
}
