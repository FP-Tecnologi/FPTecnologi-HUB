/*
 * Proxy del checkout hacia la API central (POST /public/pedidos).
 * La tienda vende el catálogo de FPTecnologi (TIENDA_MARCA_ID), pero el pedido es de Fimav (HUB_MARCA_ID): la API lo guarda
 * en Fimav y descuenta el stock del catálogo. El navegador manda SKUs y cantidades; acá se traducen a los id reales (el cliente
 * nunca decide precios ni ids) y la API recalcula todo (precios, IGV, stock). La IP real viaja en x-forwarded-for para el tope anti-spam.
 */
import { getProductosTienda } from '@/lib/tienda';

const API_URL = process.env.HUB_API_URL ?? 'http://localhost:3001';
const MARCA_ID = process.env.HUB_MARCA_ID ?? '';
const CATALOGO_ID = process.env.TIENDA_MARCA_ID ?? '';

type Entrada = {
  nombre?: string; email?: string; celular?: string; documento?: string;
  comprobante?: 'BOLETA' | 'FACTURA'; razonSocial?: string;
  entrega?: 'RECOJO' | 'ENVIO'; direccion?: string; distrito?: string;
  metodoPago?: string; notas?: string; website?: string;
  items?: { sku?: string; cantidad?: number }[];
};

const error = (message: string, status: number) => Response.json({ message }, { status });

export async function POST(req: Request) {
  if (!MARCA_ID || !CATALOGO_ID) return error('La tienda no está configurada todavía.', 503);
  const raw = await req.text();
  if (raw.length > 20_000) return error('Solicitud demasiado grande.', 413);
  let b: Entrada;
  try {
    b = JSON.parse(raw);
  } catch {
    return error('Solicitud inválida.', 400);
  }
  if (!Array.isArray(b.items) || b.items.length === 0) return error('Tu carrito está vacío.', 400);

  const productos = await getProductosTienda();
  if (!productos) return error('La tienda no está disponible en este momento. Intenta más tarde.', 503);
  const porSku = new Map(productos.map((p) => [p.sku, p]));
  const items: { productoId: string; cantidad: number }[] = [];
  for (const it of b.items) {
    const p = porSku.get(String(it.sku ?? ''));
    if (!p) return error('Un producto de tu carrito ya no está disponible. Revisa tu carrito.', 409);
    items.push({ productoId: p.id, cantidad: Math.floor(Number(it.cantidad)) });
  }

  // El comprobante, la razón social y la entrega viajan en las notas del pedido.
  const envio = b.entrega === 'ENVIO';
  const notas = [
    'Web Fimav Perú',
    `Comprobante: ${b.comprobante === 'FACTURA' ? 'Factura' : 'Boleta'}${b.razonSocial ? ` — ${b.razonSocial.trim()}` : ''}`,
    `Entrega: ${envio ? 'Envío a domicilio (costo a coordinar)' : 'Recojo en oficina'}`,
    b.notas?.trim() ? `Notas: ${b.notas.trim()}` : '',
  ].filter(Boolean).join('\n').slice(0, 500);

  try {
    const res = await fetch(`${API_URL}/public/pedidos?marcaId=${encodeURIComponent(MARCA_ID)}&catalogoMarcaId=${encodeURIComponent(CATALOGO_ID)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? '' },
      body: JSON.stringify({
        nombre: b.nombre, email: b.email, celular: b.celular,
        documento: b.documento || undefined,
        direccion: envio ? b.direccion || undefined : undefined,
        distrito: envio ? b.distrito || undefined : undefined,
        metodoPago: b.metodoPago, notas, items, website: b.website,
      }),
      cache: 'no-store',
    });
    return new Response(await res.text(), { status: res.status, headers: { 'Content-Type': 'application/json' } });
  } catch {
    return error('No pudimos conectarnos. Intenta de nuevo.', 502);
  }
}
