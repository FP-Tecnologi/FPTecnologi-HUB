import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service.js';
import { normalizeEmail } from '../common/utils/normalize-email.js';
import { UpdatePerfilDto } from './dto/update-perfil.dto.js';

@Injectable()
export class UsuariosService {
  constructor(private readonly prisma: PrismaService) {}

  /** Datos del propio perfil (el CRM los muestra y edita). */
  async perfil(usuarioId: string) {
    const u = await this.prisma.usuario.findUnique({
      where: { id: usuarioId },
      select: { id: true, email: true, nombre: true, avatarUrl: true, dni: true, telefono: true, cargo: true },
    });
    if (!u) throw new NotFoundException('Usuario no encontrado');
    return u;
  }

  /** Estado del 2FA por app autenticadora del propio usuario (la pantalla de Ajustes lo muestra). */
  async seguridad(usuarioId: string) {
    const u = await this.prisma.usuario.findUnique({ where: { id: usuarioId }, select: { totpEnabled: true, superAdmin: true } });
    if (!u) throw new NotFoundException('Usuario no encontrado');
    return { totpEnabled: u.totpEnabled, superAdmin: u.superAdmin };
  }

  /**
   * El propio usuario edita su perfil. El nombre se actualiza directo; el
   * correo (identidad de login) exige la contraseña actual y debe estar
   * libre. Devuelve el usuario actualizado para que el dashboard refresque
   * la sesión local (los JWT ya emitidos conservan el email anterior hasta
   * el próximo login — aceptado: no invalida sesiones ajenas).
   */
  async updatePerfil(usuarioId: string, dto: UpdatePerfilDto) {
    if (
      dto.nombre === undefined && dto.email === undefined && dto.dni === undefined
      && dto.telefono === undefined && dto.cargo === undefined && dto.avatarUrl === undefined
    ) {
      throw new BadRequestException('Nada que actualizar');
    }

    const usuario = await this.prisma.usuario.findUnique({ where: { id: usuarioId } });
    if (!usuario || !usuario.activo) {
      throw new NotFoundException('Usuario no encontrado');
    }

    const data: {
      nombre?: string; email?: string;
      dni?: string | null; telefono?: string | null; cargo?: string | null; avatarUrl?: string | null;
    } = {};

    if (dto.nombre !== undefined) {
      const nombre = dto.nombre.trim();
      if (!nombre) {
        throw new BadRequestException('El nombre no puede quedar vacío');
      }
      data.nombre = nombre;
    }

    if (dto.email !== undefined) {
      const email = normalizeEmail(dto.email);
      if (email !== usuario.email) {
        if (!dto.currentPassword) {
          throw new BadRequestException('Para cambiar el correo confirma tu contraseña actual');
        }
        const passwordOk = await bcrypt.compare(dto.currentPassword, usuario.passwordHash);
        if (!passwordOk) {
          throw new UnauthorizedException('Contraseña actual incorrecta');
        }
        const taken = await this.prisma.usuario.findUnique({ where: { email } });
        if (taken && taken.id !== usuario.id) {
          throw new ConflictException('Ese correo ya está en uso');
        }
        data.email = email;
      }
    }

    if (dto.dni !== undefined) data.dni = dto.dni.trim() || null;
    if (dto.telefono !== undefined) data.telefono = dto.telefono.trim() || null;
    if (dto.cargo !== undefined) data.cargo = dto.cargo.trim() || null;
    if (dto.avatarUrl !== undefined) data.avatarUrl = dto.avatarUrl.trim() || null;

    const updated = await this.prisma.usuario.update({
      where: { id: usuario.id },
      data,
      select: {
        id: true, email: true, nombre: true, avatarUrl: true, dni: true, telefono: true, cargo: true,
      },
    });
    return updated;
  }

  /**
   * Desbloqueo por admin: apaga el TOTP del usuario (secreto + códigos de
   * respaldo) y revoca sus sesiones, para que vuelva a entrar con
   * contraseña + OTP al correo. El controller exige rol admin en la marca
   * activa y aquí se verifica además que el objetivo pertenezca a esa
   * marca — un admin no puede resetear usuarios de otras marcas.
   */
  async reset2fa(marcaId: string, email: string) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { email: normalizeEmail(email) },
    });
    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }
    const asignacion = await this.prisma.usuarioMarcaRol.findFirst({
      where: { usuarioId: usuario.id, marcaId },
    });
    if (!asignacion) {
      throw new NotFoundException('Ese usuario no pertenece a esta marca');
    }

    await this.prisma.usuario.update({
      where: { id: usuario.id },
      data: { totpEnabled: false, totpSecret: null },
    });
    await this.prisma.totpBackupCode.deleteMany({ where: { usuarioId: usuario.id } });
    await this.prisma.refreshToken.updateMany({
      where: { usuarioId: usuario.id, revoked: false },
      data: { revoked: true },
    });
    return { reset: true, email: usuario.email };
  }
}
