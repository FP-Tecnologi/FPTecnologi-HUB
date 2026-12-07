import { Body, Controller, ForbiddenException, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ChatService } from './chat.service.js';
import { EstadoConversacionDto, MensajeAsesorDto } from './dto/mensaje.dto.js';
import { MarcaRolGuard } from '../common/guards/marca-rol.guard.js';
import { MarcaActual } from '../common/decorators/marca-actual.decorator.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.js';

/**
 * CRM: bandeja del chat de la web para los comerciales que la marca asignó como asesores del chat (perfil `ChatAsesor`
 * vinculado a su usuario) y para los administradores de cada marca, que siempre la ven. Los demás roles sin perfil activo no ven nada. La lista junta todas sus marcas;
 * abrir, retomar, responder o cerrar una conversación va con el `x-marca-id` de esa conversación (MarcaRolGuard).
 */
const adminDe = (u: AuthenticatedUser) => u.marcas.filter((m) => m.rol === 'admin').map((m) => m.marcaId);

@Controller('crm/chat')
export class ChatCrmController {
  constructor(private readonly chat: ChatService) {}

  private misMarcas(u: AuthenticatedUser) {
    return this.chat.marcasAsesor(u.sub, u.marcas.map((m) => m.marcaId), adminDe(u));
  }

  private async asegurar(marcaId: string, u: AuthenticatedUser) {
    const marcas = await this.chat.marcasAsesor(u.sub, [marcaId], adminDe(u).filter((id) => id === marcaId));
    if (!marcas.length) throw new ForbiddenException('No atiendes el chat de la web de esta marca');
  }

  /** Marcas cuyo chat atiende el usuario; vacío = el CRM no muestra la bandeja. */
  @Get('marcas')
  marcas(@CurrentUser() u: AuthenticatedUser) {
    return this.misMarcas(u);
  }

  @Get('conversaciones')
  async conversaciones(@CurrentUser() u: AuthenticatedUser, @Query('estado') estado?: string) {
    const ids = (await this.misMarcas(u)).map((m) => m.marcaId);
    return ids.length ? this.chat.listConversaciones(ids, estado) : [];
  }

  @UseGuards(MarcaRolGuard)
  @Get('conversaciones/:id')
  async conversacion(@MarcaActual() marcaId: string, @Param('id') id: string, @CurrentUser() u: AuthenticatedUser) {
    await this.asegurar(marcaId, u);
    return this.chat.getConversacion(marcaId, id);
  }

  @UseGuards(MarcaRolGuard)
  @Post('conversaciones/:id/tomar')
  async tomar(@MarcaActual() marcaId: string, @Param('id') id: string, @CurrentUser() u: AuthenticatedUser) {
    await this.asegurar(marcaId, u);
    return this.chat.tomar(marcaId, id, u.sub);
  }

  @UseGuards(MarcaRolGuard)
  @Patch('conversaciones/:id/estado')
  async estado(@MarcaActual() marcaId: string, @Param('id') id: string, @Body() dto: EstadoConversacionDto, @CurrentUser() u: AuthenticatedUser) {
    await this.asegurar(marcaId, u);
    return this.chat.cambiarEstado(marcaId, id, dto.estado, u.sub);
  }

  @UseGuards(MarcaRolGuard)
  @Post('conversaciones/:id/mensajes')
  async responder(@MarcaActual() marcaId: string, @Param('id') id: string, @Body() dto: MensajeAsesorDto, @CurrentUser() u: AuthenticatedUser) {
    await this.asegurar(marcaId, u);
    return this.chat.responder(marcaId, id, u.sub, dto.texto);
  }
}
