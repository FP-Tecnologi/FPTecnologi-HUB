import { BadRequestException, Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { MarcaRolGuard } from '../common/guards/marca-rol.guard.js';
import { MarcaActual } from '../common/decorators/marca-actual.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Limite } from '../common/guards/limite-peticiones.guard.js';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.js';
import { GarantiasService, type EstadoGarantia } from './garantias.service.js';
import { ConsultaGarantiaDto, CrearVentaDto } from './garantias.dto.js';

/** Dashboard: registro de ventas y consulta comercial. */
@UseGuards(MarcaRolGuard)
@Roles('admin', 'comercial', 'jefe_comercial', 'soporte')
@Controller('garantias')
export class GarantiasController {
  constructor(private readonly garantias: GarantiasService) {}

  @Get()
  list(@MarcaActual() marcaId: string, @Query('estado') estado?: string, @Query('q') q?: string) {
    if (estado && !['VIGENTE', 'POR_VENCER', 'VENCIDA'].includes(estado)) throw new BadRequestException('Estado inválido');
    if (q !== undefined && (typeof q !== 'string' || q.length > 60)) throw new BadRequestException('Búsqueda inválida');
    return this.garantias.list(marcaId, { estado: (estado || undefined) as EstadoGarantia | undefined, q });
  }

  @Post()
  crear(@MarcaActual() marcaId: string, @Body() dto: CrearVentaDto, @CurrentUser() user: AuthenticatedUser) {
    return this.garantias.crear(marcaId, dto, user.email);
  }

  @Patch(':id')
  actualizar(@MarcaActual() marcaId: string, @Param('id') id: string, @Body() dto: CrearVentaDto) {
    return this.garantias.actualizar(marcaId, id, dto);
  }

  @Post(':id/correo')
  correo(@MarcaActual() marcaId: string, @Param('id') id: string) {
    return this.garantias.enviarCorreo(marcaId, id);
  }

  // Borrar quita la garantía al cliente: solo administradores.
  @Roles('admin')
  @Delete(':id')
  eliminar(@MarcaActual() marcaId: string, @Param('id') id: string) {
    return this.garantias.eliminar(marcaId, id);
  }
}

/** Web pública: el cliente consulta con número de serie y documento. */
@Public()
@Controller('public/garantias')
export class PublicGarantiasController {
  constructor(private readonly garantias: GarantiasService) {}

  // POST (no GET): el documento no debe quedar en la URL ni en los logs de acceso.
  @Limite(20)
  @Post('consulta')
  consultar(@Query('marcaId') marcaId: string, @Body() dto: ConsultaGarantiaDto) {
    if (typeof marcaId !== 'string' || !marcaId || marcaId.length > 40) throw new BadRequestException('Marca inválida');
    return this.garantias.consultar(marcaId, dto.numeroSerie, dto.documento);
  }
}
