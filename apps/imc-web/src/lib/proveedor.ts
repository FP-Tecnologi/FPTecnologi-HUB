import { EMPRESA } from './datos';

export type Proveedor = { razonSocial: string; ruc: string; nombreComercial: string; direccion: string; email: string };

// Respaldo si la API no responde. La razón social, el RUC y la dirección reales se cargan en Admin → Marcas (Company IMC).
const respaldo: Proveedor = { razonSocial: 'Company IMC E.I.R.L.', ruc: '', nombreComercial: 'Company IMC E.I.R.L.', direccion: '', email: EMPRESA.correo };

/** Datos del proveedor para la hoja de reclamación: de la API del HUB, con respaldo local si falla. */
export async function getProveedor(): Promise<Proveedor> {
  const marca = process.env.HUB_MARCA_ID;
  if (!marca) return respaldo;
  try {
    const res = await fetch(`${process.env.HUB_API_URL ?? 'http://localhost:3001'}/public/libro-reclamaciones/proveedor?marcaId=${encodeURIComponent(marca)}`, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(4000) });
    if (!res.ok) return respaldo;
    const j = await res.json();
    const d = j.data ?? j;
    return {
      razonSocial: d.razonSocial || respaldo.razonSocial,
      ruc: d.ruc || respaldo.ruc,
      nombreComercial: d.nombreComercial || respaldo.nombreComercial,
      direccion: d.direccion || respaldo.direccion,
      email: d.email || respaldo.email,
    };
  } catch {
    return respaldo;
  }
}
