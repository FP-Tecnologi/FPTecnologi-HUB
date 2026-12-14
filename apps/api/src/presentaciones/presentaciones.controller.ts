import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Res } from '@nestjs/common';
import { IsBoolean, IsObject, IsOptional } from 'class-validator';
import type { Response } from 'express';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Limite } from '../common/guards/limite-peticiones.guard.js';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.js';
import { PresentacionesService } from './presentaciones.service.js';

class ValoresDto {
  @IsObject() valores!: Record<string, unknown>;
}
class CompartirDto {
  @IsBoolean() compartir!: boolean;
}
class CambiosDto {
  @IsOptional() @IsBoolean() compartir?: boolean;
  @IsOptional() @IsBoolean() equipo?: boolean;
}

/** Del equipo, de todas las marcas (como Recursos): la plantilla dice de qué marca es. */
@Controller('presentaciones')
export class PresentacionesController {
  constructor(private readonly presentaciones: PresentacionesService) {}

  @Get('plantillas')
  plantillas(@CurrentUser() u: AuthenticatedUser) {
    return this.presentaciones.plantillas(u);
  }

  @Get('plantillas/:id/campos')
  campos(@CurrentUser() u: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.presentaciones.campos(u, id);
  }

  @Limite(30)
  @Post('plantillas/:id/generar')
  generar(@CurrentUser() u: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ValoresDto) {
    return this.presentaciones.generar(u, id, dto.valores);
  }

  @Limite(30)
  @Post('plantillas/:id/guardar')
  guardar(@CurrentUser() u: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ValoresDto) {
    return this.presentaciones.guardar(u, id, dto.valores);
  }

  @Get('mias')
  mias(@CurrentUser() u: AuthenticatedUser) {
    return this.presentaciones.mias(u);
  }

  @Patch('recursos/:id')
  compartirRecurso(@CurrentUser() u: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CompartirDto) {
    return this.presentaciones.compartirRecurso(u, id, dto.compartir);
  }

  @Get('recursos/:id/temporal')
  enlaceTemporal(@CurrentUser() u: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.presentaciones.enlaceTemporal(u, id);
  }

  @Patch(':id')
  cambiar(@CurrentUser() u: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string, @Body() dto: CambiosDto) {
    return this.presentaciones.cambiar(u, id, dto);
  }
}

@Public()
@Controller('public/presentaciones')
export class PublicPresentacionesController {
  constructor(private readonly presentaciones: PresentacionesService) {}

  @Limite(30)
  @Get(':token')
  descargar(@Param('token') token: string, @Res() res: Response) {
    return this.presentaciones.enviarPublica(token, res);
  }
}
