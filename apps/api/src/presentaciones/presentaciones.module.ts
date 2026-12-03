import { Module } from '@nestjs/common';
import { PresentacionesController, PublicPresentacionesController } from './presentaciones.controller.js';
import { PresentacionesService } from './presentaciones.service.js';

@Module({ controllers: [PresentacionesController, PublicPresentacionesController], providers: [PresentacionesService] })
export class PresentacionesModule {}
