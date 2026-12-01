'use client';
/*
 * Checkout invitado (sin pasarela), igual que en FPTecnologi: datos, comprobante, entrega y forma de pago. El pedido queda
 * pendiente / pago por confirmar en el dashboard de Fimav y un asesor coordina pago y entrega por WhatsApp. Los totales
 * los calcula la API; lo que se muestra acá es referencia (precios en USD sin IGV + 18 % de IGV).
 */
import { useRef, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2, MessageCircle } from 'lucide-react';
import AvisoCompra from '@/components/bbva/AvisoCompra';
import BotonHex from '@/components/hex/BotonHex';
import { useContacto, waUrl } from '@/components/ContactoContext';
import { totalPrecio, useCarrito, vaciar } from '@/lib/carrito';
import { Precio, useMoneda } from './Moneda';

type Comprobante = 'BOLETA' | 'FACTURA';
type Entrega = 'RECOJO' | 'ENVIO';
type Pago = 'TRANSFERENCIA' | 'YAPE_PLIN' | 'TARJETA';
type V = { nombre: string; email: string; celular: string; comprobante: Comprobante; documento: string; razonSocial: string; entrega: Entrega; direccion: string; distrito: string; pago: Pago; notas: string; acepto: boolean };
type E = Partial<Record<keyof V, string>>;

const INICIAL: V = { nombre: '', email: '', celular: '', comprobante: 'BOLETA', documento: '', razonSocial: '', entrega: 'RECOJO', direccion: '', distrito: '', pago: 'TRANSFERENCIA', notas: '', acepto: false };
const PAGOS: Record<Pago, string> = { TRANSFERENCIA: 'Transferencia', YAPE_PLIN: 'Yape / Plin', TARJETA: 'Tarjeta (BBVA u otra)' };
const IGV = 0.18;
const campo = 'mt-1 block min-h-11 w-full rounded-lg border border-carbon/60 bg-white px-4 py-2.5 text-base text-tinta';
const celularLimpio = (v: string) => v.replace(/[\s()-]/g, '').replace(/^\+?51(?=9\d{8}$)/, '');

function validar(v: V): E {
  const e: E = {};
  if (v.nombre.trim().length < 2) e.nombre = 'Ingresa tu nombre completo.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = 'Ingresa un correo válido.';
  if (!/^9\d{8}$/.test(celularLimpio(v.celular))) e.celular = 'Ingresa un celular de 9 dígitos (empieza con 9).';
  if (v.comprobante === 'FACTURA') {
    if (!/^(10|15|16|17|20)\d{9}$/.test(v.documento)) e.documento = 'El RUC debe tener 11 dígitos (empieza con 10 o 20).';
    if (v.razonSocial.trim().length < 2) e.razonSocial = 'Indica la razón social.';
  } else if (!/^\d{8}$/.test(v.documento)) e.documento = 'El DNI debe tener 8 dígitos.';
  if (v.entrega === 'ENVIO') {
    if (v.direccion.trim().length < 5) e.direccion = 'Indica la dirección de entrega.';
    if (v.distrito.trim().length < 2) e.distrito = 'Indica el distrito.';
  }
  if (!v.acepto) e.acepto = 'Debes aceptar los términos para continuar.';
  return e;
}

/** Grupo de opciones como radios nativos (mismo estilo que el tipo de persona en /cotizar). */
function Opciones<T extends string>({ nombre, leyenda, valor, opciones, onCambio }: { nombre: string; leyenda: string; valor: T; opciones: [T, string][]; onCambio: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-carbon">{leyenda}</legend>
      <div className="mt-2 flex flex-wrap gap-3">
        {opciones.map(([v, t]) => (
          <label key={v} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-carbon/60 bg-white px-4 text-carbon has-[:checked]:border-boton has-[:checked]:font-semibold">
            <input type="radio" name={nombre} value={v} checked={valor === v} onChange={() => onCambio(v)} className="h-4 w-4 accent-boton" /> {t}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function CheckoutForm() {
  const items = useCarrito();
  const contacto = useContacto();
  const { formato } = useMoneda();
  const [v, setV] = useState<V>(INICIAL);
  const [errores, setErrores] = useState<E>({});
  const [enviando, setEnviando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState('');
  const [trampa, setTrampa] = useState('');
  const [hecho, setHecho] = useState<{ numero: string; total: number; whatsapp: string } | null>(null);
  const hechoRef = useRef<HTMLDivElement>(null);

  const subtotal = totalPrecio(items);
  const igv = Math.round(subtotal * IGV * 100) / 100;
  const total = subtotal + igv;
  const factura = v.comprobante === 'FACTURA';
  const set = <K extends keyof V>(k: K, val: V[K]) => {
    setV((p) => ({ ...p, [k]: val }));
    if (errores[k]) setErrores((p) => ({ ...p, [k]: undefined }));
  };

  if (hecho)
    return (
      <div ref={hechoRef} tabIndex={-1} role="status" className="mx-auto max-w-2xl rounded-2xl bg-gris p-6 text-center outline-none sm:p-10">
        <CheckCircle2 aria-hidden="true" className="mx-auto text-boton" size={48} />
        <h2 className="titulo-menor mt-4 text-2xl text-carbon">¡Pedido registrado!</h2>
        <p className="mt-3 text-carbon">Tu número de pedido es <strong className="font-mono">{hecho.numero}</strong>. Total: <strong><Precio usd={hecho.total} /></strong> (IGV incluido).</p>
        <p className="mt-2 text-carbon/80">Te enviamos la confirmación por correo. Un asesor te escribirá para coordinar el pago y la entrega; si quieres adelantarte, escríbenos por WhatsApp.</p>
        <div className="mt-6 flex flex-col items-center gap-3">
          <BotonHex href={hecho.whatsapp} size="lg" icono={MessageCircle}>Enviar por WhatsApp</BotonHex>
          <Link href="/tienda" className="min-h-11 py-2 text-sm font-semibold text-carbon underline hover:text-rojo-hondo">Seguir comprando</Link>
        </div>
      </div>
    );

  if (!items.length)
    return (
      <div className="rounded-2xl bg-gris p-8 text-center">
        <p className="text-lg text-carbon/80">Tu carrito está vacío.</p>
        <BotonHex href="/tienda" className="mt-5">Ver la tienda</BotonHex>
      </div>
    );

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const err = validar(v);
    setErrores(err);
    const primero = Object.keys(err)[0];
    if (primero) {
      document.getElementById(`co-${primero}`)?.focus();
      return;
    }
    setEnviando(true);
    setErrorGeneral('');
    try {
      const res = await fetch('/api/hub/pedidos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: v.nombre.trim(), email: v.email.trim(), celular: celularLimpio(v.celular), documento: v.documento,
          comprobante: v.comprobante, razonSocial: factura ? v.razonSocial.trim() : undefined,
          entrega: v.entrega, direccion: v.direccion.trim(), distrito: v.distrito.trim(),
          metodoPago: v.pago, notas: v.notas, items: items.map((i) => ({ sku: i.sku, cantidad: i.cantidad })), website: trampa,
        }),
      });
      const cuerpo = (await res.json().catch(() => ({}))) as { message?: string | string[]; data?: { numeroPedido?: string | null; total?: number } };
      const numero = cuerpo.data?.numeroPedido;
      if (res.ok && numero) {
        const totalFinal = cuerpo.data?.total ?? total;
        const texto = [
          `Hola Fimav, acabo de hacer el pedido ${numero} en la web:`, '',
          ...items.map((i) => `• ${i.cantidad} x ${i.nombre} (código ${i.sku})`), '',
          `Total: ${formato(totalFinal)} (IGV incluido).`,
          `Comprobante: ${factura ? `Factura, RUC ${v.documento} — ${v.razonSocial.trim()}` : `Boleta, DNI ${v.documento}`}.`,
          `Entrega: ${v.entrega === 'ENVIO' ? `envío a ${v.direccion.trim()}, ${v.distrito.trim()}` : 'recojo en oficina'}. Pago: ${PAGOS[v.pago]}.`,
          `A nombre de: ${v.nombre.trim()}.`,
        ].join('\n');
        vaciar();
        setHecho({ numero, total: totalFinal, whatsapp: waUrl(contacto.whatsapp, texto) });
        requestAnimationFrame(() => { hechoRef.current?.focus(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
        return;
      }
      const msg = Array.isArray(cuerpo.message) ? cuerpo.message[0] : cuerpo.message;
      setErrorGeneral((!res.ok && msg) || 'No pudimos registrar tu pedido. Intenta de nuevo.');
    } catch {
      setErrorGeneral('No pudimos conectarnos. Revisa tu conexión e intenta de nuevo.');
    } finally {
      setEnviando(false);
    }
  }

  const err = (k: keyof V) => (errores[k] ? <p id={`e-${k}`} role="alert" className="mt-1 text-sm text-rojo-hondo">{errores[k]}</p> : null);
  const aria = (k: keyof V) => ({ 'aria-invalid': errores[k] ? true : undefined, 'aria-describedby': errores[k] ? `e-${k}` : undefined });

  return (
    <form onSubmit={enviar} noValidate className="grid items-start gap-8 lg:grid-cols-[1fr_340px]">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trampa} onChange={(e) => setTrampa(e.target.value)} className="absolute -left-[9999px] h-0 w-0 opacity-0" />
      <div className="grid gap-6 rounded-2xl bg-gris p-5 sm:p-8">
        <section className="grid gap-4 sm:grid-cols-2">
          <h2 className="titulo-menor text-xl text-carbon sm:col-span-2">1. Tus datos</h2>
          <div className="sm:col-span-2">
            <label htmlFor="co-nombre" className="text-sm font-medium text-carbon">Nombre completo <span aria-hidden="true">*</span></label>
            <input id="co-nombre" value={v.nombre} onChange={(e) => set('nombre', e.target.value)} autoComplete="name" maxLength={80} className={campo} aria-required="true" {...aria('nombre')} />
            {err('nombre')}
          </div>
          <div>
            <label htmlFor="co-email" className="text-sm font-medium text-carbon">Correo <span aria-hidden="true">*</span></label>
            <input id="co-email" type="email" value={v.email} onChange={(e) => set('email', e.target.value)} autoComplete="email" maxLength={120} className={campo} aria-required="true" {...aria('email')} />
            {err('email')}
          </div>
          <div>
            <label htmlFor="co-celular" className="text-sm font-medium text-carbon">Celular / WhatsApp <span aria-hidden="true">*</span></label>
            <input id="co-celular" type="tel" value={v.celular} onChange={(e) => set('celular', e.target.value)} autoComplete="tel" placeholder="9XXXXXXXX" maxLength={16} className={campo} aria-required="true" {...aria('celular')} />
            {err('celular')}
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <h2 className="titulo-menor text-xl text-carbon sm:col-span-2">2. Comprobante</h2>
          <div className="sm:col-span-2">
            <Opciones nombre="comprobante" leyenda="Tipo de comprobante" valor={v.comprobante} opciones={[['BOLETA', 'Boleta (DNI)'], ['FACTURA', 'Factura (RUC)']]}
              onCambio={(c) => { setV((p) => ({ ...p, comprobante: c, documento: '' })); setErrores({}); }} />
          </div>
          <div>
            <label htmlFor="co-documento" className="text-sm font-medium text-carbon">{factura ? 'RUC (11 dígitos)' : 'DNI (8 dígitos)'} <span aria-hidden="true">*</span></label>
            <input id="co-documento" value={v.documento} onChange={(e) => set('documento', e.target.value.replace(/\D/g, '').slice(0, factura ? 11 : 8))} inputMode="numeric" className={campo} aria-required="true" {...aria('documento')} />
            {err('documento')}
          </div>
          {factura && (
            <div>
              <label htmlFor="co-razonSocial" className="text-sm font-medium text-carbon">Razón social <span aria-hidden="true">*</span></label>
              <input id="co-razonSocial" value={v.razonSocial} onChange={(e) => set('razonSocial', e.target.value)} autoComplete="organization" maxLength={120} className={campo} aria-required="true" {...aria('razonSocial')} />
              {err('razonSocial')}
            </div>
          )}
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <h2 className="titulo-menor text-xl text-carbon sm:col-span-2">3. Entrega</h2>
          <div className="sm:col-span-2">
            <Opciones nombre="entrega" leyenda="Forma de entrega" valor={v.entrega} opciones={[['RECOJO', 'Recojo en oficina'], ['ENVIO', 'Envío a domicilio']]} onCambio={(x) => set('entrega', x)} />
          </div>
          {v.entrega === 'RECOJO' ? (
            <p className="text-sm text-carbon/80 sm:col-span-2">Recoges en {contacto.direccion}. Te avisamos cuando tu pedido esté listo.</p>
          ) : (
            <>
              <div>
                <label htmlFor="co-direccion" className="text-sm font-medium text-carbon">Dirección <span aria-hidden="true">*</span></label>
                <input id="co-direccion" value={v.direccion} onChange={(e) => set('direccion', e.target.value)} autoComplete="street-address" maxLength={200} placeholder="Calle, número, referencia" className={campo} aria-required="true" {...aria('direccion')} />
                {err('direccion')}
              </div>
              <div>
                <label htmlFor="co-distrito" className="text-sm font-medium text-carbon">Distrito y provincia <span aria-hidden="true">*</span></label>
                <input id="co-distrito" value={v.distrito} onChange={(e) => set('distrito', e.target.value)} maxLength={80} className={campo} aria-required="true" {...aria('distrito')} />
                {err('distrito')}
              </div>
              <p className="text-sm text-carbon/80 sm:col-span-2">El costo de envío no está incluido: lo coordinamos contigo según tu distrito.</p>
            </>
          )}
        </section>

        <section className="grid gap-4">
          <h2 className="titulo-menor text-xl text-carbon">4. Forma de pago</h2>
          <Opciones nombre="pago" leyenda="¿Cómo prefieres pagar?" valor={v.pago} opciones={Object.entries(PAGOS) as [Pago, string][]} onCambio={(x) => set('pago', x)} />
          <p className="text-sm text-carbon/80">No se cobra nada en esta web: un asesor confirma contigo el pago y la entrega.</p>
          <div>
            <label htmlFor="co-notas" className="text-sm font-medium text-carbon">Notas del pedido</label>
            <textarea id="co-notas" rows={3} maxLength={300} value={v.notas} onChange={(e) => set('notas', e.target.value)} placeholder="Horario de contacto, indicaciones…" className={`${campo} resize-none`} />
          </div>
        </section>
      </div>

      <aside className="grid gap-4 lg:sticky lg:top-28">
        <div className="rounded-2xl border border-carbon/15 bg-white p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="titulo-menor text-xl text-carbon">Resumen</h2>
            <Link href="/carrito" className="text-sm font-semibold text-carbon underline hover:text-rojo-hondo">Editar carrito</Link>
          </div>
          <ul className="mt-4 grid max-h-72 gap-3 overflow-y-auto">
            {items.map((i) => (
              <li key={i.sku} className="flex justify-between gap-3 text-sm text-carbon">
                <span className="min-w-0">{i.cantidad} × {i.nombre}</span>
                <span className="shrink-0 font-semibold"><Precio usd={i.precio * i.cantidad} /></span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 grid gap-2 border-t border-carbon/15 pt-4 text-carbon">
            <div className="flex justify-between"><dt>Subtotal</dt><dd><Precio usd={subtotal} /></dd></div>
            <div className="flex justify-between"><dt>IGV (18 %)</dt><dd><Precio usd={igv} /></dd></div>
            <div className="flex justify-between"><dt>Envío</dt><dd>{v.entrega === 'RECOJO' ? 'Gratis' : 'A coordinar'}</dd></div>
            <div className="flex justify-between border-t border-carbon/15 pt-2 font-display text-xl font-bold"><dt>Total</dt><dd><Precio usd={total} /></dd></div>
          </dl>
        </div>
        <label className="flex cursor-pointer items-start gap-3 text-sm text-carbon">
          <input id="co-acepto" type="checkbox" checked={v.acepto} onChange={(e) => set('acepto', e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-boton" {...aria('acepto')} />
          <span>Acepto los <a href="/legal/terminos" target="_blank" rel="noreferrer" className="font-semibold underline hover:text-rojo-hondo">términos y condiciones</a> y la <a href="/legal/privacidad" target="_blank" rel="noreferrer" className="font-semibold underline hover:text-rojo-hondo">política de privacidad</a>.</span>
        </label>
        {err('acepto')}
        {errorGeneral && <p role="alert" className="rounded-lg border border-rojo-hondo/40 bg-white p-3 text-sm font-medium text-rojo-hondo">{errorGeneral}</p>}
        <BotonHex type="submit" size="lg" disabled={enviando} icono={enviando ? Loader2 : undefined} cargando={enviando}>{enviando ? 'Registrando…' : 'Confirmar pedido'}</BotonHex>
        <p className="text-center text-xs text-carbon/70">Precios en dólares; el IGV se suma al total. El pedido queda registrado y un asesor te contacta.</p>
        <AvisoCompra />
      </aside>
    </form>
  );
}
