import { Controller, Get, NotFoundException, Param, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Public } from '../common/decorators/public.decorator.js';
import { Limite } from '../common/guards/limite-peticiones.guard.js';
import { CalendarioService } from './calendario.service.js';

/** Calendario suscribible del comercial: `/public/crm/calendario/<token>.ics`. Sin sesión; el token es la llave. */
@Public()
@Controller('public/crm/calendario')
export class CalendarioPublicoController {
  constructor(private readonly calendario: CalendarioService) {}

  @Limite(30)
  @Get(':archivo')
  async ics(@Param('archivo') archivo: string, @Res() res: Response) {
    const ics = archivo.endsWith('.ics') && archivo.length < 200 ? await this.calendario.ics(archivo.slice(0, -4)) : null;
    if (!ics) throw new NotFoundException('Calendario no encontrado');
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.send(ics);
  }
}
