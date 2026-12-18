import { Module } from '@nestjs/common';
import { MailModule } from '../mail/mail.module.js';
import { GarantiasController, PublicGarantiasController } from './garantias.controller.js';
import { GarantiasService } from './garantias.service.js';

@Module({
  imports: [MailModule],
  controllers: [GarantiasController, PublicGarantiasController],
  providers: [GarantiasService],
})
export class GarantiasModule {}
