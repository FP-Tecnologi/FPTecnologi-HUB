import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { InvitacionesModule } from '../invitaciones/invitaciones.module.js';
import { EquipoComercialController } from './equipo-comercial.controller.js';
import { EquipoComercialService } from './equipo-comercial.service.js';

@Module({
  imports: [AuthModule, InvitacionesModule],
  controllers: [EquipoComercialController],
  providers: [EquipoComercialService],
})
export class EquipoComercialModule {}
