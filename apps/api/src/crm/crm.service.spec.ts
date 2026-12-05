import { describe, expect, it, vi } from 'vitest';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CrmService } from './crm.service.js';
import { MetaDto } from './crm.dto.js';

/** Prisma falso en memoria, lo justo para el CRM. */
function prismaFalso() {
  const db = { empresas: [] as Record<string, unknown>[], contactos: [] as Record<string, unknown>[], opps: [] as Record<string, unknown>[], acts: [] as Record<string, unknown>[] };
  let id = 0;
  const nuevo = (arr: Record<string, unknown>[], data: Record<string, unknown>) => { const r = { id: `id${++id}`, createdAt: new Date(), updatedAt: new Date(), ...data }; arr.push(r); return r; };
  const coincide = (r: Record<string, unknown>, where: Record<string, unknown>) =>
    Object.entries(where).every(([k, v]) => {
      if (v && typeof v === 'object' && 'in' in (v as object)) return ((v as { in: unknown[] }).in).includes(r[k]);
      if (v && typeof v === 'object' && 'equals' in (v as object)) return String(r[k]).toLowerCase() === String((v as { equals: string }).equals).toLowerCase();
      return r[k] === v;
    });
  const prisma = {
    db,
    crmEmpresa: {
      findFirst: vi.fn(async ({ where }) => db.empresas.find((r) => coincide(r, where)) ?? null),
      create: vi.fn(async ({ data }) => nuevo(db.empresas, data)),
      count: vi.fn(async ({ where }) => db.empresas.filter((r) => coincide(r, where)).length),
      update: vi.fn(async ({ where, data }) => Object.assign(db.empresas.find((r) => r.id === where.id)!, data)),
    },
    crmContacto: {
      findFirst: vi.fn(async ({ where }) => db.contactos.find((r) => coincide(r, where)) ?? null),
      create: vi.fn(async ({ data }) => nuevo(db.contactos, data)),
      update: vi.fn(async ({ where, data }) => Object.assign(db.contactos.find((r) => r.id === where.id)!, data)),
    },
    crmOportunidad: {
      findFirst: vi.fn(async ({ where }) => { const r = db.opps.find((x) => coincide(x, where)); return r ? { ...r } : null; }),
      create: vi.fn(async ({ data }) => nuevo(db.opps, { etapa: 'NUEVO', ...data })),
      update: vi.fn(async ({ where, data }) => Object.assign(db.opps.find((r) => r.id === where.id)!, data)),
      findMany: vi.fn(async () => []),
      count: vi.fn(async ({ where }) => db.opps.filter((r) => coincide(r, where)).length),
    },
    crmActividad: { create: vi.fn(async ({ data }) => nuevo(db.acts, data)) },
    usuarioMarcaRol: { findMany: vi.fn(async () => []) },
  };
  return prisma;
}

const lead = (origenId: string, email = 'ana@acme.pe') => ({
  origen: 'COTIZADOR' as const, origenId, nombre: 'Ana Pérez', email, celular: '987654321', ruc: '20123456789', empresa: 'Acme SAC', titulo: 'Laptops para oficina', detalle: '10 equipos',
});

describe('CrmService.registrarSolicitud', () => {
  it('primera solicitud: crea empresa, contacto y oportunidad en Nuevo, enlazada al origen', async () => {
    const prisma = prismaFalso();
    const r = await new CrmService(prisma as never).registrarSolicitud('m1', lead('L1'));
    expect(r).toMatchObject({ nueva: true });
    expect(prisma.db.empresas).toHaveLength(1);
    expect(prisma.db.contactos).toHaveLength(1);
    expect(prisma.db.opps[0]).toMatchObject({ marcaId: 'm1', origen: 'COTIZADOR', origenId: 'L1', titulo: 'Laptops para oficina' });
    expect(prisma.db.acts[0]).toMatchObject({ tipo: 'SOLICITUD', origen: 'COTIZADOR', origenId: 'L1' });
  });

  it('mismo cliente con una oportunidad abierta: no duplica, suma la solicitud a su historial', async () => {
    const prisma = prismaFalso();
    const crm = new CrmService(prisma as never);
    const a = await crm.registrarSolicitud('m1', lead('L1'));
    const b = await crm.registrarSolicitud('m1', { ...lead('C9', 'ANA@acme.pe'), origen: 'COTIZACION' });
    expect(b).toEqual({ oportunidadId: a!.oportunidadId, nueva: false });
    expect(prisma.db.opps).toHaveLength(1);
    expect(prisma.db.contactos).toHaveLength(1);
    expect(prisma.db.empresas).toHaveLength(1);
    expect(prisma.db.acts.map((x) => x.origenId)).toEqual(['L1', 'C9']);
  });

  it('si la oportunidad anterior ya se cerró, abre una nueva para el mismo contacto', async () => {
    const prisma = prismaFalso();
    const crm = new CrmService(prisma as never);
    await crm.registrarSolicitud('m1', lead('L1'));
    prisma.db.opps[0]!.etapa = 'GANADO';
    const r = await crm.registrarSolicitud('m1', lead('L2'));
    expect(r?.nueva).toBe(true);
    expect(prisma.db.opps).toHaveLength(2);
    expect(prisma.db.contactos).toHaveLength(1);
  });

  it('otra marca no comparte contactos', async () => {
    const prisma = prismaFalso();
    const crm = new CrmService(prisma as never);
    await crm.registrarSolicitud('m1', lead('L1'));
    await crm.registrarSolicitud('m2', lead('L2'));
    expect(prisma.db.contactos.map((c) => c.marcaId)).toEqual(['m1', 'm2']);
    expect(prisma.db.opps).toHaveLength(2);
  });

  it('nunca lanza: un error de base devuelve null', async () => {
    const prisma = prismaFalso();
    prisma.crmContacto.findFirst.mockRejectedValueOnce(new Error('caída'));
    await expect(new CrmService(prisma as never).registrarSolicitud('m1', lead('L1'))).resolves.toBeNull();
  });
});

describe('CrmService.cambiarEtapa', () => {
  it('perdido exige motivo', async () => {
    const prisma = prismaFalso();
    prisma.db.opps.push({ id: 'o1', marcaId: 'm1', etapa: 'PROPUESTA' });
    await expect(new CrmService(prisma as never).cambiarEtapa('m1', 'o1', { etapa: 'PERDIDO' }, 'a@b')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('ganado fija las fechas de cierre y deja la actividad de etapa', async () => {
    const prisma = prismaFalso();
    prisma.db.opps.push({ id: 'o1', marcaId: 'm1', etapa: 'NEGOCIACION', origen: 'MANUAL', origenId: null });
    const crm = new CrmService(prisma as never);
    vi.spyOn(crm, 'obtener').mockResolvedValue({} as never);
    await crm.cambiarEtapa('m1', 'o1', { etapa: 'GANADO' }, 'a@b');
    expect(prisma.db.opps[0]).toMatchObject({ etapa: 'GANADO', motivoPerdida: null });
    expect(prisma.db.opps[0]!.ganadoAt).toBeInstanceOf(Date);
    expect(prisma.db.acts[0]).toMatchObject({ tipo: 'ETAPA', texto: 'Negociación → Ganado', autor: 'a@b' });
  });
});

describe('CrmService.crear', () => {
  it('RUC y correo ya registrados: reutiliza el cliente y le abre otra oportunidad', async () => {
    const prisma = prismaFalso();
    prisma.db.empresas.push({ id: 'e1', marcaId: 'm1', ruc: '20123456789', razonSocial: 'Acme SAC' });
    prisma.db.contactos.push({ id: 'c1', marcaId: 'm1', email: 'ana@acme.pe', nombre: 'Ana' });
    prisma.db.opps.push({ id: 'o0', marcaId: 'm1', empresaId: 'e1', contactoId: 'c1', etapa: 'PROPUESTA' });
    const crm = new CrmService(prisma as never);
    vi.spyOn(crm, 'obtener').mockResolvedValue({} as never);
    await crm.crear('m1', { titulo: 'Proyectores', empresaNueva: { ruc: '20123456789' }, contactoNuevo: { nombre: 'Ana', email: 'ANA@acme.pe' } } as never, 'a@b');
    expect(prisma.db.empresas).toHaveLength(1);
    expect(prisma.db.contactos).toHaveLength(1);
    expect(prisma.db.opps.at(-1)).toMatchObject({ empresaId: 'e1', contactoId: 'c1', titulo: 'Proyectores' });
  });
});

describe('CrmService: cada comercial ve solo lo suyo', () => {
  const comercial = { usuarioId: 'u1', veTodo: false };

  it('listar fija el responsable al usuario aunque pida el de otro', async () => {
    const prisma = prismaFalso();
    await new CrmService(prisma as never).listar('m1', { asignado: 'u2' } as never, 'u1', false);
    expect(prisma.crmOportunidad.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ asignadoId: 'u1' }) }));
  });

  it('listar con vista completa respeta el filtro de responsable', async () => {
    const prisma = prismaFalso();
    await new CrmService(prisma as never).listar('m1', { asignado: 'u2' } as never, 'u1', true);
    expect(prisma.crmOportunidad.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ asignadoId: 'u2' }) }));
  });

  it('una oportunidad de otro comercial responde "no encontrada"', async () => {
    const prisma = prismaFalso();
    prisma.db.opps.push({ id: 'o1', marcaId: 'm1', asignadoId: 'u2', titulo: 'Ajena' });
    await expect(new CrmService(prisma as never).actualizar('m1', 'o1', { titulo: 'x' } as never, 'a@b.pe', comercial)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('un comercial no puede reasignar ni siquiera la suya', async () => {
    const prisma = prismaFalso();
    prisma.db.opps.push({ id: 'o2', marcaId: 'm1', asignadoId: 'u1', titulo: 'Mía' });
    await expect(new CrmService(prisma as never).actualizar('m1', 'o2', { asignadoId: 'u3' } as never, 'a@b.pe', comercial)).rejects.toBeInstanceOf(ForbiddenException);
  });
});

describe('CrmService: sedes y subempresas', () => {
  const RUC = '20123456789';

  it('una sede con el mismo RUC de la principal se guarda sin RUC propio', async () => {
    const prisma = prismaFalso();
    prisma.db.empresas.push({ id: 'p1', marcaId: 'm1', razonSocial: 'Universidad Andina', ruc: RUC, empresaPadreId: null });
    const sede = await new CrmService(prisma as never).crearEmpresa('m1', { razonSocial: 'Universidad Andina - Sede Cusco', ruc: RUC, empresaPadreId: 'p1' } as never);
    expect(sede).toMatchObject({ ruc: null, empresaPadreId: 'p1' });
  });

  it('rechaza una empresa principal que no existe en la marca', async () => {
    const prisma = prismaFalso();
    await expect(new CrmService(prisma as never).crearEmpresa('m1', { razonSocial: 'Sede huérfana', empresaPadreId: 'x' } as never)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('no permite que una empresa sea sede de sí misma ni de una de sus sedes', async () => {
    const prisma = prismaFalso();
    prisma.db.empresas.push({ id: 'a', marcaId: 'm1', razonSocial: 'Grupo A', ruc: null, empresaPadreId: null });
    prisma.db.empresas.push({ id: 'b', marcaId: 'm1', razonSocial: 'Filial B', ruc: null, empresaPadreId: 'a' });
    const svc = new CrmService(prisma as never);
    await expect(svc.actualizarEmpresa('m1', 'a', { empresaPadreId: 'a' } as never)).rejects.toBeInstanceOf(BadRequestException);
    await expect(svc.actualizarEmpresa('m1', 'a', { empresaPadreId: 'b' } as never)).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('CrmService: vista Comercial multimarca', () => {
  const marcas = [{ marcaId: 'm1', rol: 'comercial' }, { marcaId: 'm2', rol: 'jefe_comercial' }, { marcaId: 'm3', rol: 'soporte' }];
  const donde = (prisma: ReturnType<typeof prismaFalso>) => ((prisma.crmOportunidad.findMany.mock.calls as unknown as [{ where: Record<string, unknown> }][])[0]![0]).where;

  it('solo consulta las marcas con acceso al CRM (ignora las de otros roles)', async () => {
    const prisma = prismaFalso();
    await new CrmService(prisma as never).listarConsolidado(marcas, {} as never, 'u1');
    expect(donde(prisma).marcaId).toEqual({ in: ['m1', 'm2'] });
  });

  it('un filtro de marcas solo recorta: no puede agregar una marca ajena', async () => {
    const prisma = prismaFalso();
    await new CrmService(prisma as never).listarConsolidado(marcas, {} as never, 'u1', ['m2', 'm9', 'm3']);
    expect(donde(prisma).marcaId).toEqual({ in: ['m2'] });
  });

  it('en las marcas donde es comercial solo ve lo asignado; donde es jefe ve todo', async () => {
    const prisma = prismaFalso();
    await new CrmService(prisma as never).listarConsolidado(marcas, {} as never, 'u1');
    expect(donde(prisma).AND).toEqual([{ OR: [{ marcaId: { in: ['m2'] } }, { asignadoId: 'u1' }] }]);
  });

  it('sin acceso a ninguna marca no consulta nada', async () => {
    const prisma = prismaFalso();
    expect(await new CrmService(prisma as never).listarConsolidado([{ marcaId: 'm3', rol: 'soporte' }], {} as never, 'u1')).toEqual([]);
    expect(prisma.crmOportunidad.findMany).not.toHaveBeenCalled();
  });
});

describe('CrmService.reportesPorMarca', () => {
  const marcas = [{ marcaId: 'm1', rol: 'comercial' }, { marcaId: 'm2', rol: 'jefe_comercial' }];
  const filas = [
    { marcaId: 'm1', etapa: 'NUEVO', monto: 100, moneda: 'PEN', probabilidad: null, asignadoId: 'u1' },
    { marcaId: 'm1', etapa: 'NUEVO', monto: 900, moneda: 'PEN', probabilidad: null, asignadoId: 'u9' }, // ajena: un comercial no la cuenta
    { marcaId: 'm2', etapa: 'PROPUESTA', monto: 50, moneda: 'USD', probabilidad: null, asignadoId: 'u9' }, // jefe: la cuenta aunque no sea suya
  ];
  const servicio = () => {
    const prisma = prismaFalso();
    prisma.crmOportunidad.findMany = vi.fn(async ({ where }: { where: { etapa?: unknown } }) => (where.etapa ? filas : [])) as never;
    (prisma as unknown as { marca: unknown }).marca = { findMany: vi.fn(async () => [{ id: 'm1', nombre: 'Uno', colorPrimario: null }, { id: 'm2', nombre: 'Dos', colorPrimario: null }]) };
    return new CrmService(prisma as never);
  };

  it('cuenta lo propio donde es comercial y todo donde es jefe, sin mezclar monedas', async () => {
    const r = await servicio().reportesPorMarca(marcas, 3, 'u1', false);
    expect(r.porMarca.find((m) => m.marca.id === 'm1')!.pipeline).toEqual({ PEN: 100 });
    expect(r.porMarca.find((m) => m.marca.id === 'm2')!.pipeline).toEqual({ USD: 50 });
    expect(r.totales.abiertas).toBe(2);
    expect(r.totales.pipeline).toEqual({ PEN: 100, USD: 50 });
  });

  it('con «solo mías» el jefe también cuenta solo lo suyo', async () => {
    const r = await servicio().reportesPorMarca(marcas, 3, 'u1', true);
    expect(r.totales.abiertas).toBe(1);
  });
});

describe('CrmService: metas de ventas', () => {
  const servicio = (metas: Record<string, unknown>[], ganadas: Record<string, unknown>[]) => {
    const prisma = prismaFalso();
    const crmMeta = {
      findMany: vi.fn(async () => metas),
      findFirst: vi.fn(async ({ where }: { where: Record<string, unknown> }) => metas.find((m) => m.usuarioId === where.usuarioId && m.periodo === where.periodo && m.moneda === where.moneda) ?? null),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => ({ id: 'nueva', ...data })),
      update: vi.fn(async ({ data }: { data: Record<string, unknown> }) => data),
      deleteMany: vi.fn(async () => ({ count: 0 })),
    };
    (prisma as unknown as { crmMeta: unknown }).crmMeta = crmMeta;
    prisma.crmOportunidad.findMany = vi.fn(async () => ganadas) as never;
    (prisma.usuarioMarcaRol as unknown as { count: unknown }).count = vi.fn(async () => 1);
    return { svc: new CrmService(prisma as never), crmMeta, prisma };
  };

  it('el avance de un comercial cuenta solo lo que ganó él, y el de la marca todo', async () => {
    const metas = [
      { id: 'a', usuarioId: 'u1', periodo: '2026-11', monto: 1000, moneda: 'PEN', usuario: { id: 'u1', nombre: 'Ana', email: 'a@x.pe' } },
      { id: 'b', usuarioId: null, periodo: '2026-11', monto: 4000, moneda: 'PEN', usuario: null },
    ];
    const ganadas = [{ asignadoId: 'u1', monto: 500, moneda: 'PEN' }, { asignadoId: 'u2', monto: 1500, moneda: 'PEN' }, { asignadoId: 'u1', monto: 99, moneda: 'USD' }];
    const r = await servicio(metas, ganadas).svc.listarMetas('m1', '2026-11');
    expect(r.metas.find((m) => m.id === 'a')).toMatchObject({ ganado: 500, avance: 50 });
    expect(r.metas.find((m) => m.id === 'b')).toMatchObject({ ganado: 2000, avance: 50 });
  });

  it('un comercial consulta solo su meta y la de la marca', async () => {
    const { svc, crmMeta } = servicio([], []);
    await svc.listarMetas('m1', '2026-11', { usuarioId: 'u1', veTodo: false });
    expect(crmMeta.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ OR: [{ usuarioId: 'u1' }, { usuarioId: null }] }) }));
  });

  it('guardar una meta existente la reemplaza en vez de duplicarla', async () => {
    const { svc, crmMeta } = servicio([{ id: 'a', usuarioId: 'u1', periodo: '2026-11', monto: 1000, moneda: 'PEN' }], []);
    await svc.guardarMeta('m1', { periodo: '2026-11', usuarioId: 'u1', monto: 2000 });
    expect(crmMeta.update).toHaveBeenCalledWith({ where: { id: 'a' }, data: { monto: 2000 } });
    expect(crmMeta.create).not.toHaveBeenCalled();
  });

  it('eliminar una meta de otra marca responde "no encontrada"', async () => {
    const { svc } = servicio([], []);
    await expect(svc.eliminarMeta('m1', 'x')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('respeta el mes pedido (no lo cambia por el mes actual)', async () => {
    const { svc, crmMeta } = servicio([], []);
    const r = await svc.listarMetas('m1', '2025-03', { usuarioId: 'u1', veTodo: true });
    expect(r.periodo).toBe('2025-03');
    expect(crmMeta.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { marcaId: 'm1', periodo: '2025-03' } }));
  });

  it('el DTO acepta AAAA-MM y rechaza otro formato', async () => {
    const errores = async (periodo: string) => (await validate(plainToInstance(MetaDto, { periodo, monto: 10 }))).map((e) => e.property);
    expect(await errores('2026-11')).toEqual([]);
    expect(await errores('2026-13')).toEqual(['periodo']);
    expect(await errores('noviembre')).toEqual(['periodo']);
  });
});

describe('CrmService: aviso de asignación', () => {
  const servicio = () => {
    const prisma = prismaFalso();
    const notificacion = { create: vi.fn(async () => ({})) };
    Object.assign(prisma, { notificacion, usuarioMarcaRol: { findMany: vi.fn(async () => []), count: vi.fn(async () => 1) } });
    prisma.db.opps.push({ id: 'o1', marcaId: 'm1', numero: 'OPP-1', titulo: 'Laptops', etapa: 'NUEVO', asignadoId: null });
    const crm = new CrmService(prisma as never);
    vi.spyOn(crm, 'obtener').mockResolvedValue({} as never);
    return { crm, notificacion, prisma };
  };

  it('avisa a quien recibe la oportunidad', async () => {
    const { crm, notificacion } = servicio();
    await crm.actualizar('m1', 'o1', { asignadoId: 'u2' }, 'jefe@x.pe', { usuarioId: 'u1', veTodo: true });
    expect(notificacion.create).toHaveBeenCalledWith({ data: { marcaId: 'm1', usuarioId: 'u2', titulo: 'Oportunidad asignada', mensaje: 'OPP-1 · Laptops', enlace: '/oportunidades/?id=o1&marca=m1' } });
  });

  it('avisa al responsable la actividad y el cambio de etapa de otra persona, no los suyos', async () => {
    const { crm, notificacion, prisma } = servicio();
    prisma.db.opps[0]!.asignadoId = 'u2';
    await crm.agregarActividad('m1', 'o1', { tipo: 'NOTA', texto: 'Pidió otra marca' } as never, 'jefe@x.pe', { usuarioId: 'u1', veTodo: true });
    expect(notificacion.create).toHaveBeenLastCalledWith({ data: expect.objectContaining({ usuarioId: 'u2', titulo: 'Nota nueva en tu oportunidad', mensaje: 'OPP-1 · Laptops · Pidió otra marca (jefe@x.pe)' }) });
    await crm.cambiarEtapa('m1', 'o1', { etapa: 'CONTACTADO' }, 'jefe@x.pe', { usuarioId: 'u1', veTodo: true });
    expect(notificacion.create).toHaveBeenLastCalledWith({ data: expect.objectContaining({ usuarioId: 'u2', titulo: 'Cambió la etapa de tu oportunidad' }) });
    notificacion.create.mockClear();
    await crm.agregarActividad('m1', 'o1', { tipo: 'LLAMADA', texto: 'Llamé' } as never, 'u2@x.pe', { usuarioId: 'u2', veTodo: false });
    expect(notificacion.create).not.toHaveBeenCalled();
  });

  it('no avisa si te la asignas a ti mismo', async () => {
    const { crm, notificacion } = servicio();
    await crm.actualizar('m1', 'o1', { asignadoId: 'u1' }, 'jefe@x.pe', { usuarioId: 'u1', veTodo: true });
    expect(notificacion.create).not.toHaveBeenCalled();
  });
});

describe('CrmService.pasarAlCrm', () => {
  const actor = { id: 'adm', email: 'adm@x.pe' };
  const lead = { id: 'L1', nombres: 'Ana', apellidos: 'Pérez', email: 'ana@x.pe', celular: '987654321', nroDocumento: '12345678', tipoDocumento: 'DNI', empresa: null, interes: 'Laptops', mensaje: null };
  const armar = (rolValido = 1) => {
    const prisma = { usuarioMarcaRol: { count: vi.fn(async () => rolValido) }, leadCotizador: { findFirst: vi.fn(async () => lead) } };
    const crm = new CrmService(prisma as never);
    const registrar = vi.spyOn(crm, 'registrarSolicitud').mockResolvedValue({ oportunidadId: 'o1', nueva: true });
    const actualizar = vi.spyOn(crm, 'actualizar').mockResolvedValue({} as never);
    return { crm, registrar, actualizar, porOrigen: vi.spyOn(crm, 'porOrigen') };
  };
  const opp = (asignado: unknown) => ({ id: 'o1', numero: 'OPP-1', etapa: 'NUEVO', asignado }) as never;

  it('crea la oportunidad desde el lead y asigna al responsable', async () => {
    const { crm, registrar, actualizar, porOrigen } = armar();
    porOrigen.mockResolvedValueOnce(null).mockResolvedValueOnce(opp(null)).mockResolvedValueOnce(opp({ id: 'u1' }));
    await crm.pasarAlCrm('m1', 'COTIZADOR', 'L1', 'u1', actor);
    expect(registrar).toHaveBeenCalledWith('m1', expect.objectContaining({ origenId: 'L1', nombre: 'Ana Pérez', titulo: 'Laptops' }));
    expect(actualizar).toHaveBeenCalledWith('m1', 'o1', { asignadoId: 'u1' }, actor.email, { usuarioId: 'adm', veTodo: true });
  });

  it('si ya tiene responsable no duplica ni lo reemplaza', async () => {
    const { crm, registrar, actualizar, porOrigen } = armar();
    porOrigen.mockResolvedValue(opp({ id: 'otro' }));
    await crm.pasarAlCrm('m1', 'COTIZADOR', 'L1', 'u1', actor);
    expect(registrar).not.toHaveBeenCalled();
    expect(actualizar).not.toHaveBeenCalled();
  });

  it('rechaza un responsable que no trabaja en la marca', async () => {
    const { crm, registrar } = armar(0);
    await expect(crm.pasarAlCrm('m1', 'COTIZADOR', 'L1', 'ajeno', actor)).rejects.toThrow();
    expect(registrar).not.toHaveBeenCalled();
  });
});

describe('CrmService.alertas', () => {
  it('separa vencidas y de hoy según la hora de Perú y un comercial solo consulta lo suyo', async () => {
    const act = (id: string, fecha: string) => ({ id, tipo: 'TAREA', texto: id, fecha: new Date(fecha), marcaId: 'm1', marca: { nombre: 'M' }, oportunidad: { id: 'o1', titulo: 'Opp' } });
    const actividades = vi.fn().mockResolvedValueOnce([act('ayer', '2026-12-03T04:00:00Z'), act('hoy', '2026-12-03T20:00:00Z')]).mockResolvedValue([]);
    const opps = vi.fn().mockResolvedValue([]);
    const crm = new CrmService({ crmActividad: { findMany: actividades }, crmOportunidad: { findMany: opps } } as never);

    const r = await crm.alertas([{ marcaId: 'm1', rol: 'comercial' }], 'u1', undefined, new Date('2026-12-03T15:00:00Z'));

    expect(r.vencidas.items.map((a) => a.clave)).toEqual(['ayer']);
    expect(r.hoy.items.map((a) => a.clave)).toEqual(['hoy']);
    for (const [args] of opps.mock.calls) expect(JSON.stringify(args.where)).toContain('"asignadoId":"u1"');
  });
});
