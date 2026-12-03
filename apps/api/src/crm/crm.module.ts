import { Module } from '@nestjs/common';
import { CrmService } from './crm.service.js';
import { CrmController } from './crm.controller.js';
import { CrmGlobalController } from './crm-global.controller.js';
import { RecordatoriosService } from './recordatorios.service.js';

@Module({ controllers: [CrmController, CrmGlobalController], providers: [CrmService, RecordatoriosService], exports: [CrmService] })
export class CrmModule {}
