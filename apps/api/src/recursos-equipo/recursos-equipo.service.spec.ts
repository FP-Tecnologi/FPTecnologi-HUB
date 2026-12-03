import { describe, expect, it, vi } from 'vitest';
import { RecursosEquipoService } from './recursos-equipo.service.js';
import { validarFormato } from './formatos.js';

const prisma = {
  recursoEquipo: { findMany: vi.fn().mockResolvedValue([]) },
  marca: { findMany: vi.fn().mockResolvedValue([]) },
  usuario: { findUnique: vi.fn().mockResolvedValue({ superAdmin: false }) },
};
const servicio = new RecursosEquipoService(prisma as never);
const con = (...roles: string[]) => ({ sub: 'u1', email: 'a@b.com', marcas: roles.map((rol) => ({ marcaId: 'm1', rol })) }) as never;

describe('Recursos del equipo', () => {
  it('no deja entrar a un cliente de las webs ni a una cuenta sin rol', async () => {
    await expect(servicio.listar(con('cliente'))).rejects.toThrow('solo para el equipo');
    await expect(servicio.listar(con())).rejects.toThrow('solo para el equipo');
  });

  it('deja entrar al comercial', async () => {
    await expect(servicio.listar(con('comercial'))).resolves.toEqual({ marcas: [], items: [] });
  });

  it('acepta videos .mov', () => {
    const mov = Buffer.concat([Buffer.alloc(4), Buffer.from('ftypqt  ')]);
    expect(validarFormato('demo.mov', mov)).toEqual({ ext: 'mov', mime: 'video/quicktime' });
  });
});
