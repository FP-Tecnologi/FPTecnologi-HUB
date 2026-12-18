import { describe, expect, it, vi } from 'vitest';
import { GarantiasService } from './garantias.service.js';
import { sumarMeses, vigencia } from './vigencia.js';

const d = (s: string) => new Date(`${s}T00:00:00Z`);
const venta = { numeroParte: 'TW1-ABC', numeroSerie: 'SN0001', nroDocumento: '12345678', cliente: 'Ana', email: 'ana@example.com', fechaVenta: d('2026-01-10'), meses: 12, fechaFin: d('2027-01-10') };

describe('vigencia de garantías', () => {
  it('no desborda el fin de mes', () => {
    expect(sumarMeses(d('2026-01-31'), 1)).toEqual(d('2026-02-28'));
    expect(sumarMeses(d('2024-02-29'), 12)).toEqual(d('2025-02-28'));
  });

  it('el último día sigue cubierto, según la hora de Lima', () => {
    // 04:00 UTC del 11 todavía es día 10 en Lima.
    expect(vigencia(d('2027-01-10'), new Date('2027-01-11T04:00:00Z'))).toEqual({ estado: 'POR_VENCER', diasRestantes: 0 });
    expect(vigencia(d('2027-01-10'), new Date('2027-01-11T06:00:00Z')).estado).toBe('VENCIDA');
    expect(vigencia(d('2027-01-10'), new Date('2026-06-01T12:00:00Z')).estado).toBe('VIGENTE');
  });
});

describe('GarantiasService.consultar', () => {
  const servicio = (fila: unknown) => new GarantiasService({ ventaGarantia: { findFirst: vi.fn().mockResolvedValue(fila) } } as never, {} as never);

  it('responde sin datos personales', async () => {
    const r = await servicio(venta).consultar('m1', 'sn0001', '12345678');
    expect(r.numeroSerie).toBe('SN0001');
    expect(Object.keys(r)).not.toEqual(expect.arrayContaining(['cliente', 'email', 'nroDocumento']));
  });

  it('bloquea la serie tras 8 intentos fallidos, aunque luego llegue el documento correcto', async () => {
    const s = servicio(venta);
    for (let i = 0; i < 8; i++) await expect(s.consultar('m1', 'SN0001', '00000000')).rejects.toThrow('No encontramos');
    await expect(s.consultar('m1', 'sn0001', '12345678')).rejects.toThrow('Demasiados intentos');
  });

  it('los intentos simultáneos no pasan el tope', async () => {
    const findFirst = vi.fn().mockResolvedValue(venta);
    const s = new GarantiasService({ ventaGarantia: { findFirst } } as never, {} as never);
    await Promise.allSettled(Array.from({ length: 30 }, () => s.consultar('m1', 'SN0001', '00000000')));
    expect(findFirst).toHaveBeenCalledTimes(8);
  });

  it('con la lista llena no olvida una serie bloqueada', async () => {
    const s = servicio(null);
    const probar = (serie: string) => s.consultar('m1', serie, '00000000').catch((e: Error) => e.message);
    for (let i = 0; i < 8; i++) await probar('BLOQUEADA1');
    for (let i = 0; i < 10_000; i++) await probar(`OTRA${i}`);
    expect(await probar('BLOQUEADA1')).toContain('Demasiados intentos');
    expect(await probar('NUEVA0001')).toContain('Demasiados intentos');
  });

  it('da el mismo error si la serie no existe o el documento no coincide', async () => {
    await expect(servicio(null).consultar('m1', 'X001', '12345678')).rejects.toThrow('No encontramos');
    await expect(servicio(venta).consultar('m1', 'SN0001', '87654321')).rejects.toThrow('No encontramos');
  });
});
