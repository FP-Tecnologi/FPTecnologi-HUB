import { Module } from '@nestjs/common';
import { CrmService } from './crm.service.js';
import { CrmController } from './crm.controller.js';
import { CrmGlobalController } from './crm-global.controller.js';
import { RecordatoriosService } from './recordatorios.service.js';
import { CalendarioService } from './calendario.service.js';
import { ConsultaDocumentoService } from './consulta-documento.service.js';
import { CalendarioPublicoController } from './calendario.controller.js';

@Module({ controllers: [CrmController, CrmGlobalController, CalendarioPublicoController], providers: [CrmService, RecordatoriosService, CalendarioService, ConsultaDocumentoService], exports: [CrmService] })
export class CrmModule {}
