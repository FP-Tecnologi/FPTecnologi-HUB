import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { CRM_URL, MARCA_CRM, MailService } from '../mail/mail.service.js';
import type { CreateChatAsesorDto, UpdateChatAsesorDto } from './dto/asesor.dto.js';
import type { MensajePublicoDto } from './dto/mensaje.dto.js';

// Tope por conversación: el endpoint público no tiene login ni throttler
// (deshabilitado, ver app.module), así que se limita el tamaño por acá.
const MAX_MENSAJES = 300;
// Roles que reciben el aviso de conversación nueva.
const ROLES_AVISO = ['admin', 'asesores'];

type EstadoChat = 'BOT' | 'ASESOR' | 'CERRADA';
type AutorChat = 'CLIENTE' | 'BOT' | 'ASESOR' | 'SISTEMA';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  // ---------------------------------------------------------------- asesores

  listAsesores(marcaId: string, soloActivos = false) {
    return this.prisma.chatAsesor.findMany({
      where: { marcaId, ...(soloActivos ? { activo: true } : {}) },
      orderBy: [{ orden: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async createAsesor(marcaId: string, dto: CreateChatAsesorDto) {
    if (dto.usuarioId) await this.validarUsuario(marcaId, dto.usuarioId);
    return this.prisma.chatAsesor.create({ data: { ...dto, marcaId } });
  }

  async updateAsesor(marcaId: string, id: string, dto: UpdateChatAsesorDto) {
    await this.findAsesor(marcaId, id);
    if (dto.usuarioId) await this.validarUsuario(marcaId, dto.usuarioId, id);
    return this.prisma.chatAsesor.update({ where: { id, marcaId }, data: dto });
  }

  async deleteAsesor(marcaId: string, id: string) {
    await this.findAsesor(marcaId, id);
    await this.prisma.chatAsesor.delete({ where: { id, marcaId } });
    return { success: true };
  }

  /** Solo miembros del equipo de esta marca, y un único perfil por persona. */
  private async validarUsuario(marcaId: string, usuarioId: string, asesorId?: string) {
    const miembro = await this.prisma.usuarioMarcaRol.findFirst({ where: { marcaId, usuarioId } });
    if (!miembro) throw new BadRequestException('Ese usuario no pertenece a esta marca');
    const ya = await this.prisma.chatAsesor.findFirst({ where: { marcaId, usuarioId } });
    if (ya && ya.id !== asesorId) throw new ConflictException('Esa persona ya es asesora del chat');
  }

  private async findAsesor(marcaId: string, id: string) {
    const asesor = await this.prisma.chatAsesor.findFirst({ where: { id, marcaId } });
    if (!asesor) throw new NotFoundException('Asesor no encontrado');
    return asesor;
  }

  // ------------------------------------------------------- dashboard (bandeja)

  /** Marcas donde el usuario atiende el chat de la web (perfil de asesor activo vinculado a él), entre las suyas. */
  /** Marcas cuyo chat atiende el usuario en el CRM: las de su perfil de asesor activo y, siempre, las que administra (`adminDe`). */
  async marcasAsesor(usuarioId: string, marcas: string[], adminDe: string[] = []) {
    if (!marcas.length) return [];
    const [rows, admin] = await Promise.all([
      this.prisma.chatAsesor.findMany({
        where: { marcaId: { in: marcas }, usuarioId, activo: true },
        select: { marcaId: true, marca: { select: { nombre: true } } },
      }),
      adminDe.length ? this.prisma.marca.findMany({ where: { id: { in: adminDe } }, select: { id: true, nombre: true } }) : [],
    ]);
    const porMarca = new Map(rows.map((r) => [r.marcaId, r.marca.nombre]));
    for (const m of admin) porMarca.set(m.id, m.nombre);
    return [...porMarca].map(([marcaId, nombre]) => ({ marcaId, nombre }));
  }

  /** Una marca (dashboard) o varias (bandeja del asesor en el CRM). */
  async listConversaciones(marcaId: string | string[], estado?: string) {
    const estados: EstadoChat[] = ['BOT', 'ASESOR', 'CERRADA'];
    const filtro = estados.includes(estado as EstadoChat) ? { estado: estado as EstadoChat } : {};
    const rows = await this.prisma.chatConversacion.findMany({
      where: { marcaId: Array.isArray(marcaId) ? { in: marcaId } : marcaId, ...filtro },
      orderBy: { updatedAt: 'desc' },
      take: 200,
      include: {
        asesor: { select: { id: true, nombre: true, email: true } },
        marca: { select: { id: true, nombre: true } },
        mensajes: { orderBy: { createdAt: 'desc' }, take: 1 },
        _count: { select: { mensajes: true } },
      },
    });
    // El token del visitante nunca sale hacia el dashboard.
    return rows.map(({ mensajes, _count, token: _token, ...c }) => ({
      ...c,
      ultimoMensaje: mensajes[0] ?? null,
      totalMensajes: _count.mensajes,
    }));
  }

  async getConversacion(marcaId: string, id: string) {
    const conv = await this.prisma.chatConversacion.findFirst({
      where: { id, marcaId },
      include: {
        asesor: { select: { id: true, nombre: true, email: true, avatarUrl: true } },
        mensajes: { orderBy: { createdAt: 'asc' } },
      },
    });
    if (!conv) throw new NotFoundException('Conversación no encontrada');
    const { token: _token, ...rest } = conv;
    return rest;
  }

  async deleteConversacion(marcaId: string, id: string) {
    await this.getConversacion(marcaId, id);
    // Los mensajes se borran en cascada (onDelete: Cascade en ChatMensaje).
    await this.prisma.chatConversacion.delete({ where: { id, marcaId } });
    return { success: true };
  }

  async tomar(marcaId: string, id: string, usuarioId: string) {
    const conv = await this.getConversacion(marcaId, id);
    const res = await this.prisma.chatConversacion.update({
      where: { id, marcaId },
      data: { estado: 'ASESOR', asesorId: usuarioId },
      select: { id: true, estado: true, asesorId: true },
    });
    if (conv.estado !== 'ASESOR' || conv.asesorId !== usuarioId) {
      await this.evento(marcaId, id, usuarioId, (n) => `${n} se unió al chat`);
    }
    return res;
  }

  // Evento visible en el hilo (dashboard y widget): quién hizo qué y cuándo.
  private async evento(marcaId: string, id: string, usuarioId: string, texto: (nombre: string) => string) {
    const u = await this.prisma.usuario.findUnique({ where: { id: usuarioId }, select: { nombre: true, email: true } });
    await this.addMensaje(marcaId, id, 'SISTEMA', texto(u?.nombre || 'Un asesor'));
  }

  async cambiarEstado(marcaId: string, id: string, estado: EstadoChat, usuarioId: string) {
    const conv = await this.getConversacion(marcaId, id);
    const res = await this.prisma.chatConversacion.update({
      where: { id, marcaId },
      data: { estado, ...(estado === 'BOT' ? { asesorId: null } : {}) },
      select: { id: true, estado: true, asesorId: true },
    });
    if (conv.estado !== estado) {
      const texto =
        estado === 'CERRADA'
          ? (n: string) => `${n} finalizó la conversación`
          : estado === 'BOT' && conv.estado === 'CERRADA'
            ? (n: string) => `${n} reabrió la conversación`
            : estado === 'BOT'
              ? (n: string) => `${n} devolvió la conversación al asistente IA`
              : (n: string) => `${n} se unió al chat`;
      await this.evento(marcaId, id, usuarioId, texto);
    }
    return res;
  }

  async responder(marcaId: string, id: string, usuarioId: string, texto: string) {
    const conv = await this.getConversacion(marcaId, id);
    if (conv.estado === 'CERRADA') throw new BadRequestException('La conversación está cerrada');
    // Primero hay que retomarla (así el cliente ve "X se unió al chat" antes
    // del primer mensaje del asesor).
    if (conv.estado !== 'ASESOR' || conv.asesorId !== usuarioId) {
      throw new BadRequestException('Primero retoma la conversación');
    }
    return this.addMensaje(marcaId, id, 'ASESOR', texto);
  }

  // --------------------------------------------------------- web pública

  async crearPublica(marcaId: string, paginaOrigen?: string) {
    const marca = await this.prisma.marca.findUnique({ where: { id: marcaId }, select: { id: true } });
    if (!marca) throw new BadRequestException('Marca inválida');
    const token = randomBytes(24).toString('hex');
    return this.prisma.chatConversacion.create({
      data: { marcaId, token, paginaOrigen },
      select: { id: true, token: true },
    });
  }

  async mensajePublico(marcaId: string, id: string, dto: MensajePublicoDto) {
    const conv = await this.porToken(marcaId, id, dto.token);
    if (conv.estado === 'CERRADA') throw new ForbiddenException('La conversación está cerrada');
    const total = await this.prisma.chatMensaje.count({ where: { marcaId, conversacionId: id } });
    if (total >= MAX_MENSAJES) throw new BadRequestException('La conversación alcanzó el máximo de mensajes');

    const msg = await this.addMensaje(marcaId, id, dto.autor, dto.texto);
    // Primer mensaje del visitante: título + aviso al equipo (sistema + correo).
    if (dto.autor === 'CLIENTE' && !conv.titulo) {
      await this.prisma.chatConversacion.update({
        where: { id, marcaId },
        data: { titulo: dto.texto.slice(0, 80) },
      });
      void this.avisarEquipo(marcaId, id, dto.texto).catch((e) => this.logger.error('Aviso de chat falló', e as Error));
    }
    return { id: msg.id, autor: msg.autor, texto: msg.texto, createdAt: msg.createdAt };
  }

  /** Lo que el widget consulta cada pocos segundos: estado + mensajes nuevos. */
  // conFoto: la foto de perfil puede ser un data: URI pesado -- el widget la
  // pide una sola vez (foto=1), no en cada consulta periódica.
  async estadoPublico(marcaId: string, id: string, token: string, desde?: string, conFoto = false) {
    const conv = await this.porToken(marcaId, id, token);
    const after = desde ? new Date(desde) : null;
    const mensajes = await this.prisma.chatMensaje.findMany({
      where: {
        marcaId,
        conversacionId: id,
        ...(after && !Number.isNaN(after.getTime()) ? { createdAt: { gt: after } } : {}),
      },
      orderBy: { createdAt: 'asc' },
      select: { id: true, autor: true, texto: true, createdAt: true },
    });
    const asesor = conv.asesorId
      ? await this.prisma.usuario.findUnique({ where: { id: conv.asesorId }, select: { nombre: true, avatarUrl: conFoto } })
      : null;
    return { estado: conv.estado, asesor, mensajes };
  }

  private async porToken(marcaId: string, id: string, token: string) {
    if (!token) throw new NotFoundException('Conversación no encontrada');
    const conv = await this.prisma.chatConversacion.findFirst({ where: { id, marcaId, token } });
    if (!conv) throw new NotFoundException('Conversación no encontrada');
    return conv;
  }

  private async addMensaje(marcaId: string, conversacionId: string, autor: AutorChat, texto: string) {
    const msg = await this.prisma.chatMensaje.create({ data: { marcaId, conversacionId, autor, texto } });
    // Toca updatedAt para ordenar la bandeja por última actividad.
    await this.prisma.chatConversacion.update({
      where: { id: conversacionId, marcaId },
      data: { updatedAt: new Date() },
    });
    return msg;
  }

  private async avisarEquipo(marcaId: string, conversacionId: string, primerMensaje: string) {
    const asignaciones = await this.prisma.usuarioMarcaRol.findMany({
      where: { marcaId, rol: { nombre: { in: ROLES_AVISO } } },
      include: { usuario: { select: { id: true, email: true, activo: true } } },
    });
    const usuarios = [
      ...new Map(asignaciones.filter((a) => a.usuario.activo).map((a) => [a.usuario.id, a.usuario])).values(),
    ];
    // Asesores del chat de la web sin rol de dashboard (comerciales): el aviso los lleva a su bandeja del CRM.
    const perfiles = await this.prisma.chatAsesor.findMany({
      where: { marcaId, activo: true, usuarioId: { not: null } },
      select: { usuarioId: true },
    });
    const yaAvisados = new Set(usuarios.map((u) => u.id));
    const ids = [...new Set(perfiles.map((p) => p.usuarioId!).filter((id) => !yaAvisados.has(id)))];
    const delCrm = ids.length
      ? await this.prisma.usuario.findMany({ where: { id: { in: ids }, activo: true }, select: { id: true, email: true } })
      : [];
    if (usuarios.length + delCrm.length === 0) return;
    const url = `${process.env.WEB_ORIGIN ?? 'http://localhost:3000'}/chat/conversaciones?id=${conversacionId}`;
    const enlaceCrm = `/chat/?id=${conversacionId}&marca=${marcaId}`;
    const base = { marcaId, tipo: 'CHAT' as const, titulo: 'Nueva conversación en el chat de la web', mensaje: primerMensaje.slice(0, 140) };
    await this.prisma.notificacion.createMany({
      data: [...usuarios.map((u) => ({ ...base, usuarioId: u.id })), ...delCrm.map((u) => ({ ...base, usuarioId: u.id, enlace: enlaceCrm }))],
    });
    await Promise.all([
      ...usuarios.map((u) => this.mail.sendChatNuevo(u.email, primerMensaje, url, marcaId)),
      ...delCrm.map((u) => this.mail.sendChatNuevo(u.email, primerMensaje, `${CRM_URL}${enlaceCrm}`, marcaId, MARCA_CRM)),
    ]);
  }
}
