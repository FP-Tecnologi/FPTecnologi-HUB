import { describe, expect, it, vi } from 'vitest';
import { PublicChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';
import { ChatCrmController } from './chat-crm.controller.js';

const servicio = (perfilDeLaPersona: { id: string } | null, esMiembro = true) => {
  const update = vi.fn();
  const prisma = {
    chatAsesor: { findFirst: vi.fn(async ({ where }: { where: { id?: string } }) => (where.id ? { id: where.id } : perfilDeLaPersona)), update },
    usuarioMarcaRol: { findFirst: vi.fn(async () => (esMiembro ? { id: 'r' } : null)) },
  };
  return { chat: new ChatService(prisma as never, {} as never), update };
};

describe('asesores', () => {
  it('al editar no deja vincular a alguien de otra marca ni duplicar su perfil', async () => {
    await expect(servicio(null, false).chat.updateAsesor('m1', 'a1', { usuarioId: 'u' })).rejects.toThrow('no pertenece');
    await expect(servicio({ id: 'a2' }).chat.updateAsesor('m1', 'a1', { usuarioId: 'u' })).rejects.toThrow('ya es asesora');
  });

  it('deja guardar el perfil que ya era de esa persona', async () => {
    const { chat, update } = servicio({ id: 'a1' });
    await chat.updateAsesor('m1', 'a1', { usuarioId: 'u' });
    expect(update).toHaveBeenCalled();
  });

  it('la lista pública exige marcaId', async () => {
    await expect(new PublicChatController({} as never).asesores(undefined as never)).rejects.toThrow('marcaId');
  });
});

describe('bandeja del chat en el CRM', () => {
  const crm = (perfiles: { marcaId: string }[]) => {
    const findMany = vi.fn(async () => perfiles.map((p) => ({ ...p, marca: { nombre: p.marcaId.toUpperCase() } })));
    const marca = { findMany: vi.fn(async ({ where }: { where: { id: { in: string[] } } }) => where.id.in.map((id) => ({ id, nombre: id.toUpperCase() }))) };
    const chat = new ChatService({ chatAsesor: { findMany }, marca, chatConversacion: { findMany: vi.fn(async () => []) } } as never, {} as never);
    return { ctrl: new ChatCrmController(chat), findMany };
  };
  const u = { sub: 'u1', email: 'x@x.pe', marcas: [{ marcaId: 'm1', rol: 'comercial' }, { marcaId: 'm2', rol: 'comercial' }] };

  it('sin perfil de asesor no abre conversaciones aunque tenga rol en la marca', async () => {
    await expect(crm([]).ctrl.conversacion('m1', 'c1', u)).rejects.toThrow('No atiendes');
    expect(await crm([]).ctrl.conversaciones(u)).toEqual([]);
  });

  it('solo busca perfiles activos de la persona dentro de sus marcas', async () => {
    const { ctrl, findMany } = crm([{ marcaId: 'm2' }]);
    expect(await ctrl.marcas(u)).toEqual([{ marcaId: 'm2', nombre: 'M2' }]);
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { marcaId: { in: ['m1', 'm2'] }, usuarioId: 'u1', activo: true } }));
  });

  it('el administrador de la marca ve su chat sin perfil de asesor', async () => {
    const admin = { ...u, marcas: [{ marcaId: 'm1', rol: 'admin' }, { marcaId: 'm2', rol: 'comercial' }] };
    expect(await crm([]).ctrl.marcas(admin)).toEqual([{ marcaId: 'm1', nombre: 'M1' }]);
    await expect(crm([]).ctrl.conversacion('m2', 'c1', admin)).rejects.toThrow('No atiendes');
  });
});
