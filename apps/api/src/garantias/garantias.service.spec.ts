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
    await expect(s.consultar('m1', 'sn0001', '12345678')).rejects.toThrow('No encontramos');
  });

  it('de muchos intentos simultáneos todos reciben la misma respuesta', async () => {
    const s = servicio(venta);
    const r = await Promise.all(Array.from({ length: 30 }, () => s.consultar('m1', 'SN0001', '00000000').catch((e: Error) => e.message)));
    expect(new Set(r).size).toBe(1);
    await expect(s.consultar('m1', 'SN0001', '12345678')).rejects.toThrow('No encontramos');
  });

  it('inundar con series inexistentes no bloquea a una serie vendida', async () => {
    const findFirst = vi.fn(({ where }: { where: { numeroSerie: string } }) => Promise.resolve(where.numeroSerie === 'SN0001' ? venta : null));
    const s = new GarantiasService({ ventaGarantia: { findFirst } } as never, {} as never);
    for (let i = 0; i < 20_000; i++) await s.consultar('m1', `OTRA${i}`, '00000000').catch(() => null);
    await expect(s.consultar('m1', 'SN0001', '12345678')).resolves.toMatchObject({ numeroSerie: 'SN0001' });
  });

  it('da el mismo error si la serie no existe o el documento no coincide', async () => {
    await expect(servicio(null).consultar('m1', 'X001', '12345678')).rejects.toThrow('No encontramos');
    await expect(servicio(venta).consultar('m1', 'SN0001', '87654321')).rejects.toThrow('No encontramos');
  });
});
