import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { IsBoolean, IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';
import { EquipoComercialService } from './equipo-comercial.service.js';
import { ActividadService } from '../actividad/actividad.service.js';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard.js';
import { MarcaRolGuard } from '../common/guards/marca-rol.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { MarcaActual } from '../common/decorators/marca-actual.decorator.js';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.js';

class InvitarDto {
  @IsEmail() email!: string;
  @IsOptional() @IsString() @MaxLength(120) nombre?: string;
}
class DatosDto {
  @IsOptional() @IsString() @MaxLength(120) nombre?: string;
  @IsOptional() @IsString() @MaxLength(80) cargo?: string;
  @IsOptional() @IsString() @MaxLength(30) telefono?: string;
  @IsOptional() @IsString() @MaxLength(20) dni?: string;
}
class ActivoDto { @IsBoolean() activo!: boolean }

@UseGuards(JwtAuthGuard, MarcaRolGuard)
@Roles('admin', 'jefe_comercial')
@Controller('equipo-comercial')
export class EquipoComercialController {
  constructor(private readonly equipo: EquipoComercialService, private readonly actividad: ActividadService) {}

  private async log<T>(user: AuthenticatedUser, marcaId: string, accion: string, detalle: string, r: Promise<T>) {
    const v = await r;
    void this.actividad.registrar({ usuarioId: user.sub, email: user.email, accion, detalle, marcaId });
    return v;
  }

  @Get()
  listar(@CurrentUser() u: AuthenticatedUser, @MarcaActual() m: string) {
    return this.equipo.listar(u, m);
  }

  @Post('invitar')
  invitar(@CurrentUser() u: AuthenticatedUser, @MarcaActual() m: string, @Body() dto: InvitarDto) {
    return this.log(u, m, 'invitacion_enviada', `${dto.email} · comercial`, this.equipo.invitar(u, m, dto));
  }

  @Post('invitaciones/:id/reenviar')
  reenviar(@MarcaActual() m: string, @Param('id') id: string) {
    return this.equipo.reenviar(m, id);
  }

  @Delete('invitaciones/:id')
  revocar(@MarcaActual() m: string, @Param('id') id: string) {
    return this.equipo.revocar(m, id);
  }

  @Patch(':id')
  editar(@CurrentUser() u: AuthenticatedUser, @MarcaActual() m: string, @Param('id') id: string, @Body() dto: DatosDto) {
    return this.log(u, m, 'usuario_editado', `Usuario ${id}`, this.equipo.editar(u, m, id, dto));
  }

  @Patch(':id/activo')
  activo(@CurrentUser() u: AuthenticatedUser, @MarcaActual() m: string, @Param('id') id: string, @Body() dto: ActivoDto) {
    return this.log(u, m, dto.activo ? 'cuenta_activada' : 'cuenta_desactivada', `Usuario ${id}`, this.equipo.activar(u, m, id, dto.activo));
  }

  @Post(':id/reset-password')
  reset(@CurrentUser() u: AuthenticatedUser, @MarcaActual() m: string, @Param('id') id: string) {
    return this.log(u, m, 'correo_restablecer_password', `Usuario ${id}`, this.equipo.restablecer(u, m, id));
  }

  @Delete(':id')
  quitar(@CurrentUser() u: AuthenticatedUser, @MarcaActual() m: string, @Param('id') id: string) {
    return this.log(u, m, 'rol_quitado', `Usuario ${id} · comercial`, this.equipo.quitar(m, id));
  }
}
