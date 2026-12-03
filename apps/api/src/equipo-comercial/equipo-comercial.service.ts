import { ForbiddenException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from '../auth/auth.service.js';
import { InvitacionesService } from '../invitaciones/invitaciones.service.js';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.js';
import { normalizeEmail } from '../common/utils/normalize-email.js';

const COMERCIAL = 'comercial';
const GESTORES = ['admin', 'jefe_comercial'];

/**
 * Lo que el jefe comercial (o el admin de la marca) puede hacer con los comerciales de SU marca.
 * Regla: lo que es de la cuenta entera (datos, activar/desactivar, contraseña) afecta a todas las marcas y al dashboard,
 * así que solo se permite si la persona es únicamente `comercial` y todas sus marcas las gestiona quien actúa.
 * En cualquier otro caso solo se le puede quitar el rol comercial de esta marca. El correo nunca se cambia aquí
 * (cambiarlo y pedir una contraseña nueva sería tomar la cuenta).
 */
@Injectable()
export class EquipoComercialService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auth: AuthService,
    private readonly invitaciones: InvitacionesService,
  ) {}

  private puedeCuenta(actor: AuthenticatedUser, p: { superAdmin: boolean; marcas: { marcaId: string; rol: { nombre: string } }[] }) {
    const mias = new Set(actor.marcas.filter((m) => GESTORES.includes(m.rol)).map((m) => m.marcaId));
    return !p.superAdmin && p.marcas.every((m) => m.rol.nombre === COMERCIAL && mias.has(m.marcaId));
  }

  private readonly campos = {
    id: true, email: true, nombre: true, cargo: true, telefono: true, dni: true, activo: true, superAdmin: true,
    marcas: { select: { marcaId: true, rol: { select: { nombre: true } } } },
  } as const;

  async listar(actor: AuthenticatedUser, marcaId: string) {
    const [usuarios, invitaciones] = await Promise.all([
      this.prisma.usuario.findMany({ where: { superAdmin: false, marcas: { some: { marcaId, rol: { nombre: COMERCIAL } } } }, select: this.campos, orderBy: { nombre: 'asc' } }),
      this.invitaciones.pendientes(marcaId),
    ]);
    return {
      personas: usuarios.map(({ marcas, superAdmin, ...p }) => ({ ...p, gestionable: this.puedeCuenta(actor, { superAdmin, marcas }) })),
      invitaciones: invitaciones.filter((i) => i.rol.nombre === COMERCIAL).map((i) => ({ id: i.id, email: i.email, expiresAt: i.expiresAt })),
    };
  }

  /** La persona debe ser comercial de esta marca; si no, no existe para quien pregunta. */
  private async comercial(marcaId: string, id: string) {
    const p = await this.prisma.usuario.findUnique({ where: { id }, select: this.campos });
    if (!p || p.superAdmin || !p.marcas.some((m) => m.marcaId === marcaId && m.rol.nombre === COMERCIAL)) throw new NotFoundException('Ese comercial no es de esta marca');
    return p;
  }

  private async cuentaPropiaDelEquipo(actor: AuthenticatedUser, marcaId: string, id: string) {
    const p = await this.comercial(marcaId, id);
    if (!this.puedeCuenta(actor, p)) throw new ForbiddenException('Esta cuenta tiene otros roles o marcas: pide el cambio al administrador');
    return p;
  }

  async invitar(actor: AuthenticatedUser, marcaId: string, d: { email: string; nombre?: string }) {
    const email = normalizeEmail(d.email);
    const rol = await this.prisma.rol.findUnique({ where: { nombre: COMERCIAL }, select: { id: true } });
    if (!rol) throw new NotFoundException('Falta el rol comercial');
    // Invitar reemplaza la invitación pendiente del mismo correo: no pisar una de otro rol.
    if ((await this.invitaciones.pendientes(marcaId)).some((i) => i.email === email && i.rol.nombre !== COMERCIAL)) {
      throw new ConflictException('Ese correo ya tiene una invitación con otro rol: pídelo al administrador');
    }
    await this.invitaciones.crear(marcaId, { email, rolId: rol.id }, actor.email, { nombre: d.nombre?.trim() || undefined });
    return { email };
  }

  async editar(actor: AuthenticatedUser, marcaId: string, id: string, d: { nombre?: string; cargo?: string; telefono?: string; dni?: string }) {
    await this.cuentaPropiaDelEquipo(actor, marcaId, id);
    const limpio = (x?: string) => (x === undefined ? undefined : x.trim() || null);
    await this.prisma.usuario.update({ where: { id }, data: { nombre: limpio(d.nombre), cargo: limpio(d.cargo), telefono: limpio(d.telefono), dni: limpio(d.dni) } });
    return { ok: true };
  }

  async activar(actor: AuthenticatedUser, marcaId: string, id: string, activo: boolean) {
    await this.cuentaPropiaDelEquipo(actor, marcaId, id);
    await this.prisma.usuario.update({ where: { id }, data: { activo } });
    return { activo };
  }

  async restablecer(actor: AuthenticatedUser, marcaId: string, id: string) {
    const p = await this.cuentaPropiaDelEquipo(actor, marcaId, id);
    await this.auth.requestPasswordReset(p.email);
    return { email: p.email };
  }

  /** Saca a la persona del equipo comercial de esta marca; su cuenta y sus otras marcas no cambian. */
  async quitar(marcaId: string, id: string) {
    await this.comercial(marcaId, id);
    const rol = await this.prisma.rol.findUnique({ where: { nombre: COMERCIAL }, select: { id: true } });
    await this.prisma.usuarioMarcaRol.deleteMany({ where: { usuarioId: id, marcaId, rolId: rol!.id } });
    return { quitado: true };
  }

  private async invitacionComercial(marcaId: string, id: string) {
    const ok = (await this.invitaciones.pendientes(marcaId)).some((i) => i.id === id && i.rol.nombre === COMERCIAL);
    if (!ok) throw new NotFoundException('Invitación no encontrada');
  }

  async reenviar(marcaId: string, id: string) {
    await this.invitacionComercial(marcaId, id);
    return this.invitaciones.reenviar(marcaId, id);
  }

  async revocar(marcaId: string, id: string) {
    await this.invitacionComercial(marcaId, id);
    return this.invitaciones.revocar(marcaId, id);
  }
}
