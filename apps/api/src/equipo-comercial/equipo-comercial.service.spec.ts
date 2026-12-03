import { describe, it, expect, vi } from 'vitest';
import { EquipoComercialService } from './equipo-comercial.service.js';

const jefe = { sub: 'j', email: 'jefe@x.pe', marcas: [{ marcaId: 'm1', rol: 'jefe_comercial' }, { marcaId: 'm2', rol: 'comercial' }] } as never;
const persona = (marcas: [string, string][], superAdmin = false) => ({ id: 'u', email: 'u@x.pe', superAdmin, marcas: marcas.map(([marcaId, nombre]) => ({ marcaId, rol: { nombre } })) });

function montar(p: ReturnType<typeof persona>) {
  const prisma = { usuario: { findUnique: vi.fn().mockResolvedValue(p), update: vi.fn() }, rol: { findUnique: vi.fn().mockResolvedValue({ id: 'r' }) }, usuarioMarcaRol: { deleteMany: vi.fn() } };
  const auth = { requestPasswordReset: vi.fn() };
  const invitaciones = { pendientes: vi.fn().mockResolvedValue([{ id: 'i', email: 'a@x.pe', rol: { nombre: 'admin' } }]), crear: vi.fn(), reenviar: vi.fn(), revocar: vi.fn() };
  return { prisma, auth, invitaciones, s: new EquipoComercialService(prisma as never, auth as never, invitaciones as never) };
}

describe('EquipoComercialService', () => {
  it('permite desactivar a quien solo es comercial de sus marcas', async () => {
    const { s, prisma } = montar(persona([['m1', 'comercial']]));
    await s.activar(jefe, 'm1', 'u', false);
    expect(prisma.usuario.update).toHaveBeenCalledWith({ where: { id: 'u' }, data: { activo: false } });
  });

  it.each([
    ['tiene otro rol', persona([['m1', 'comercial'], ['m1', 'admin']])],
    ['está en una marca que no gestiona', persona([['m1', 'comercial'], ['m2', 'comercial']])],
  ])('no toca la cuenta si %s', async (_c, p) => {
    const { s, prisma, auth } = montar(p);
    await expect(s.activar(jefe, 'm1', 'u', false)).rejects.toThrow('administrador');
    await expect(s.editar(jefe, 'm1', 'u', { nombre: 'x' })).rejects.toThrow('administrador');
    await expect(s.restablecer(jefe, 'm1', 'u')).rejects.toThrow('administrador');
    expect(prisma.usuario.update).not.toHaveBeenCalled();
    expect(auth.requestPasswordReset).not.toHaveBeenCalled();
  });

  it('no ve a quien no es comercial de la marca ni al super administrador', async () => {
    await expect(montar(persona([['m3', 'comercial']])).s.quitar('m1', 'u')).rejects.toThrow('no es de esta marca');
    await expect(montar(persona([['m1', 'comercial']], true)).s.quitar('m1', 'u')).rejects.toThrow('no es de esta marca');
  });

  it('no reemplaza ni anula invitaciones de otro rol', async () => {
    const { s, invitaciones } = montar(persona([['m1', 'comercial']]));
    await expect(s.invitar(jefe, 'm1', { email: 'A@x.pe' })).rejects.toThrow('otro rol');
    await expect(s.revocar('m1', 'i')).rejects.toThrow('no encontrada');
    expect(invitaciones.crear).not.toHaveBeenCalled();
    expect(invitaciones.revocar).not.toHaveBeenCalled();
  });
});
