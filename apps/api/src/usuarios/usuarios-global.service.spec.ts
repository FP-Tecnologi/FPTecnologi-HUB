import { describe, expect, it, vi } from 'vitest';
import { UsuariosGlobalService } from './usuarios-global.service.js';

function armar(marcasEncontradas: string[]) {
  const prisma = {
    marca: { findMany: vi.fn().mockResolvedValue(marcasEncontradas.map((id) => ({ id }))) },
    rol: { findUnique: vi.fn().mockResolvedValue({ id: 'r1', nombre: 'comercial' }) },
    usuario: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn().mockResolvedValue({ id: 'u1', email: 'a@b.com', nombre: 'A' }) },
  };
  const mail = { sendWelcome: vi.fn(), marcaDe: vi.fn() };
  const invitaciones = { crear: vi.fn() };
  // El orden de los parámetros sigue al constructor del servicio.
  const servicio = new UsuariosGlobalService(prisma as never, {} as never, mail as never, invitaciones as never);
  return { servicio, prisma, invitaciones };
}

const base = { email: 'a@b.com', rolId: 'r1' };

describe('UsuariosGlobalService.crearUsuario con varias empresas', () => {
  it('asigna el mismo rol en cada empresa elegida, sin repetir', async () => {
    const { servicio, prisma } = armar(['m1', 'm2']);
    await servicio.crearUsuario('yo', 'yo@x.com', { ...base, marcaIds: ['m1', 'm2', 'm1'], acceso: 'password', password: 'x'.repeat(12) });
    expect(prisma.usuario.create.mock.calls[0][0].data.marcas.create).toEqual([{ marcaId: 'm1', rolId: 'r1' }, { marcaId: 'm2', rolId: 'r1' }]);
  });

  it('la invitación guarda todas las empresas', async () => {
    const { servicio, invitaciones } = armar(['m1', 'm2']);
    await servicio.crearUsuario('yo', 'yo@x.com', { ...base, marcaIds: ['m1', 'm2'], acceso: 'invitacion' });
    expect(invitaciones.crear).toHaveBeenCalledWith('m1', { email: 'a@b.com', rolId: 'r1' }, 'yo@x.com', expect.objectContaining({ marcaIds: ['m1', 'm2'] }));
  });

  it('rechaza si alguna empresa no existe', async () => {
    const { servicio } = armar(['m1']);
    await expect(servicio.crearUsuario('yo', 'yo@x.com', { ...base, marcaIds: ['m1', 'zz'], acceso: 'invitacion' })).rejects.toThrow('Empresa no encontrada');
  });
});
