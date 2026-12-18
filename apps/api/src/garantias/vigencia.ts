/** Fechas de garantía. Todo son días de calendario (medianoche UTC), con «hoy» según Lima. */
export const DIAS_POR_VENCER = 30;

export const hoyLima = (ahora = new Date()) => new Date(`${ahora.toLocaleDateString('en-CA', { timeZone: 'America/Lima' })}T00:00:00Z`);

/** Suma meses sin desbordar: 31/01 + 1 mes = último día de febrero. */
export function sumarMeses(fecha: Date, meses: number): Date {
  const r = new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth() + meses, 1));
  const ultimo = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate();
  r.setUTCDate(Math.min(fecha.getUTCDate(), ultimo));
  return r;
}

/** El último día (fechaFin) todavía está cubierto. */
export function vigencia(fechaFin: Date, ahora = new Date()) {
  const dias = Math.round((fechaFin.getTime() - hoyLima(ahora).getTime()) / 86_400_000);
  const estado = dias < 0 ? ('VENCIDA' as const) : dias <= DIAS_POR_VENCER ? ('POR_VENCER' as const) : ('VIGENTE' as const);
  return { estado, diasRestantes: Math.max(dias, 0) };
}
