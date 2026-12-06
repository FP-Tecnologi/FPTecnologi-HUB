import { describe, expect, it, vi } from 'vitest';
import { RecordatoriosService, tieneHora } from './recordatorios.service.js';

describe('Recordatorios del CRM', () => {
  it('trata las 12:00 de Perú como «sin hora»', () => {
    expect(tieneHora(new Date('2026-12-03T17:00:00Z'))).toBe(false);
    expect(tieneHora(new Date('2026-12-03T17:00:01Z'))).toBe(true); // mediodía elegido a propósito
    expect(tieneHora(new Date('2026-12-03T20:30:00Z'))).toBe(true);
  });

  it('avisa al responsable y al jefe, y el resumen solo da al jefe lo de su equipo', async () => {
    const rol = (usuarioId: string, nombre: string) => ({ usuarioId, marcaId: 'm1', rol: { nombre } });
    const createManyAndReturn = vi.fn(async (a: { data: { usuarioId: string; titulo: string; mensaje: string; enlace: string }[]; skipDuplicates?: boolean }) => a.data);
    const sendAvisoCrm = vi.fn();
    const prisma = {
      usuarioMarcaRol: { findMany: vi.fn().mockResolvedValue([rol('jefe', 'jefe_comercial'), rol('vend', 'comercial'), rol('adm', 'admin')]) },
      crmActividad: { findMany: vi.fn().mockResolvedValue([{ id: 'a1', tipo: 'REUNION', texto: 'Demo', marcaId: 'm1', fecha: new Date('2026-12-03T15:00:00Z'), oportunidad: { id: 'o1', titulo: 'Opp', asignadoId: 'vend' } }]) },
      notificacion: { findMany: vi.fn().mockResolvedValue([{ usuarioId: 'vend' }]), createManyAndReturn },
    };
    const crm = { alertas: vi.fn().mockResolvedValue({ vencidas: { total: 2 }, hoy: { total: 0 } }) };

    await new RecordatoriosService(prisma as never, crm as never, { sendAvisoCrm } as never).revisar(new Date('2026-12-03T14:00:00Z'));

    const aviso = createManyAndReturn.mock.calls[0]![0];
    expect(aviso.data.map((n: { usuarioId: string }) => n.usuarioId)).toEqual(['vend', 'jefe']);
    expect(aviso.data[0].titulo).toBe('Recordatorio: reunión a las 10:00');
    expect(aviso.skipDuplicates).toBe(true);
    // Cada aviso nuevo sale también por correo, con el enlace a la oportunidad en el CRM; 'jefe' y 'adm' además reciben el resumen.
    expect(sendAvisoCrm.mock.calls.map((c) => [c[0][0], c[1].enlace])).toEqual([['vend', '/oportunidades/?id=o1&marca=m1'], ['jefe', '/oportunidades/?id=o1&marca=m1'], ['jefe', '/inicio/#seguimiento'], ['adm', '/inicio/#seguimiento']]);
    // 'vend' ya recibió el resumen de hoy.
    expect(crm.alertas.mock.calls.map((c) => [c[1], c[0][0].rol])).toEqual([['jefe', 'jefe_comercial'], ['adm', 'comercial']]);
  });
});
