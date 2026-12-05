import { describe, expect, it, vi } from 'vitest';
import { CalendarioService } from './calendario.service.js';

process.env.JWT_ACCESS_SECRET = 'secreto-de-prueba';

function servicio(passwordHash = 'hash-original-123456789') {
  const opp = { id: 'o1', numero: 'OPP-1', titulo: 'Laptops, colegio; sede 2', marca: { nombre: 'FPTecnologi' } };
  const prisma = {
    usuario: { findUnique: vi.fn(async () => ({ nombre: 'Ana', activo: true, passwordHash })) },
    usuarioMarcaRol: { findMany: vi.fn(async () => [{ marcaId: 'm1' }]) },
    crmActividad: { findMany: vi.fn(async () => [{ id: 'a1', tipo: 'REUNION', texto: 'Demo de equipos', fecha: new Date('2026-12-10T15:00:00Z'), oportunidad: opp }]) },
    // 17:00 UTC = 12:00 de Lima: sin hora elegida, va como día completo.
    crmOportunidad: { findMany: vi.fn(async () => [{ ...opp, marcaId: 'm1', proximaAccion: 'Enviar propuesta', proximaAccionAt: new Date('2026-12-11T17:00:00Z') }]) },
  };
  return { cal: new CalendarioService(prisma as never), prisma };
}

describe('CalendarioService', () => {
  it('el token propio abre el calendario con reuniones y próximas acciones', async () => {
    const { cal } = servicio();
    const { token } = await cal.token('u1');
    const ics = await cal.ics(token, new Date('2026-12-05T12:00:00Z'));
    expect(ics).toContain('BEGIN:VCALENDAR\r\n');
    expect(ics).toContain('SUMMARY:Reunión: Demo de equipos');
    expect(ics).toContain('DTSTART:20261210T150000Z');
    expect(ics).toContain('DTSTART;VALUE=DATE:20261211');
    expect(ics).toContain('Laptops\\, colegio\\; sede 2');
    expect(ics!.split('\r\n').every((l) => Buffer.byteLength(l) <= 75)).toBe(true);
  });

  it('una firma alterada o una contraseña nueva no abren nada', async () => {
    const { cal } = servicio();
    const { token } = await cal.token('u1');
    expect(await cal.ics(token.slice(0, -2) + 'xx')).toBeNull();
    expect(await cal.ics('basura')).toBeNull();
    expect(await servicio('otra-contraseña-987654321').cal.ics(token)).toBeNull();
  });
});
