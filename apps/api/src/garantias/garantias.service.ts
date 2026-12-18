import { createHash } from 'node:crypto';
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { MailService } from '../mail/mail.service.js';
import type { VentaGarantia } from '../generated/prisma/client.js';
import type { CrearVentaDto } from './garantias.dto.js';
import { DIAS_POR_VENCER, hoyLima, sumarMeses, vigencia } from './vigencia.js';

export type EstadoGarantia = 'VIGENTE' | 'POR_VENCER' | 'VENCIDA';
// Tope de intentos fallidos por serie, sin depender de la IP (X-Forwarded-For se puede inventar): frena adivinar el documento.
const MAX_FALLOS = 8;
const VENTANA_FALLOS_MS = 60 * 60_000;
const CASILLAS_DESCONOCIDAS = 65_536; // series inexistentes: comparten casillas fijas, sin crecer la memoria
// Una sola respuesta para dato errado, serie inexistente y bloqueo: así no se averigua qué series existen.
const NO_ENCONTRADA = 'No encontramos una garantía con esos datos. Tras varios intentos la consulta se pausa una hora; también puedes escribirnos por WhatsApp.';
const norm = (s: string) => s.trim().toUpperCase();
const casilla = (clave: string) => createHash('sha256').update(clave).digest().readUInt32BE(0) % CASILLAS_DESCONOCIDAS;
const fechaPe = (d: Date) => d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
const conVigencia = (v: VentaGarantia) => ({ ...v, ...vigencia(v.fechaFin) });

@Injectable()
export class GarantiasService {
  // Las series vendidas tienen contador propio (acotado por las ventas); las inexistentes, casillas compartidas.
  private readonly fallos = new Map<string, { n: number; reinicia: number }>();
  private readonly fallosDesconocidas = new Map<number, { n: number; reinicia: number }>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  async list(marcaId: string, filtro: { estado?: EstadoGarantia; q?: string } = {}) {
    const hoy = hoyLima();
    const limite = new Date(hoy.getTime() + DIAS_POR_VENCER * 86_400_000);
    const porEstado = { VIGENTE: { gt: limite }, POR_VENCER: { gte: hoy, lte: limite }, VENCIDA: { lt: hoy } };
    const q = filtro.q?.trim();
    const ventas = await this.prisma.ventaGarantia.findMany({
      where: {
        marcaId,
        ...(filtro.estado ? { fechaFin: porEstado[filtro.estado] } : {}),
        ...(q ? { OR: (['cliente', 'nroDocumento', 'numeroSerie', 'numeroParte', 'comprobante'] as const).map((c) => ({ [c]: { contains: q, mode: 'insensitive' as const } })) } : {}),
      },
      orderBy: { fechaVenta: 'desc' },
      take: 1000,
    });
    return ventas.map(conVigencia);
  }

  async crear(marcaId: string, dto: CrearVentaDto, email: string) {
    const datos = this.datos(dto);
    let venta: VentaGarantia;
    try {
      venta = await this.prisma.ventaGarantia.create({ data: { ...datos, marcaId, registradoPor: email } });
    } catch (e) {
      throw this.duplicado(e);
    }
    return this.enviarCorreo(marcaId, venta.id);
  }

  /** Corrige una venta mal registrada (no reenvía el correo: usar `enviarCorreo`). */
  async actualizar(marcaId: string, id: string, dto: CrearVentaDto) {
    await this.get(marcaId, id);
    try {
      await this.prisma.ventaGarantia.updateMany({ where: { id, marcaId }, data: this.datos(dto) });
    } catch (e) {
      throw this.duplicado(e);
    }
    return this.get(marcaId, id);
  }

  async eliminar(marcaId: string, id: string) {
    const { count } = await this.prisma.ventaGarantia.deleteMany({ where: { id, marcaId } });
    if (!count) throw new NotFoundException('Venta no encontrada');
    return { ok: true };
  }

  async get(marcaId: string, id: string) {
    const v = await this.prisma.ventaGarantia.findFirst({ where: { id, marcaId } });
    if (!v) throw new NotFoundException('Venta no encontrada');
    return conVigencia(v);
  }

  /** `correoEnviado` dice si salió de verdad: un fallo no deshace el registro. */
  async enviarCorreo(marcaId: string, id: string) {
    const v = await this.get(marcaId, id);
    const marca = await this.prisma.marca.findUnique({ where: { id: marcaId } });
    let correoEnviado = true;
    try {
      await this.mail.sendGarantia(v.email, {
        asunto: `Tu garantía: equipo ${v.numeroSerie}`,
        titulo: 'Tu garantía quedó registrada',
        parrafos: [
          `Hola ${v.cliente}:`,
          `Equipo (número de parte): ${v.numeroParte}\nNúmero de serie: ${v.numeroSerie}${v.comprobante ? `\nComprobante: ${v.comprobante}` : ''}`,
          `Inicio: ${fechaPe(v.fechaVenta)}\nFin: ${fechaPe(v.fechaFin)} (${v.meses} meses)`,
          'Puedes consultar el estado en la web, en la página Garantía, con el número de serie y tu documento.',
        ],
        marca: marca ?? undefined,
      });
      await this.prisma.ventaGarantia.updateMany({ where: { id, marcaId }, data: { correoEnviadoAt: new Date() } });
    } catch {
      correoEnviado = false;
    }
    return { ...(await this.get(marcaId, id)), correoEnviado };
  }

  /** Público. Mismo mensaje exista o no la serie, y sin datos personales en la respuesta. */
  async consultar(marcaId: string, numeroSerie: string, documento: string) {
    const serie = norm(numeroSerie);
    const v = await this.prisma.ventaGarantia.findFirst({ where: { marcaId, numeroSerie: serie } });
    // Desde aquí no hay `await`: contar y comparar es atómico aunque lleguen muchas a la vez.
    const clave = `${marcaId}|${serie}`;
    const cubo = v ? this.contador(this.fallos, clave) : this.contador(this.fallosDesconocidas, casilla(clave));
    // Quien conozca una serie ajena puede bloquear su consulta una hora.
    if (cubo.n >= MAX_FALLOS) throw new NotFoundException(NO_ENCONTRADA);
    if (!v || norm(v.nroDocumento) !== norm(documento)) {
      cubo.n++;
      throw new NotFoundException(NO_ENCONTRADA);
    }
    return { numeroParte: v.numeroParte, numeroSerie: v.numeroSerie, fechaVenta: v.fechaVenta, fechaFin: v.fechaFin, meses: v.meses, ...vigencia(v.fechaFin) };
  }

  private contador<K>(mapa: Map<K, { n: number; reinicia: number }>, clave: K) {
    const ahora = Date.now();
    let cubo = mapa.get(clave);
    if (!cubo || cubo.reinicia <= ahora) {
      cubo = { n: 0, reinicia: ahora + VENTANA_FALLOS_MS };
      mapa.set(clave, cubo);
    }
    return cubo;
  }

  private datos(dto: CrearVentaDto) {
    const largo = { DNI: /^\d{8}$/, RUC: /^\d{11}$/, CE: /^[A-Za-z0-9]{9,12}$/ }[dto.tipoDocumento];
    if (!largo.test(dto.nroDocumento)) throw new BadRequestException(`El número de ${dto.tipoDocumento} no es válido`);
    const fechaVenta = new Date(`${dto.fechaVenta}T00:00:00Z`);
    if (Number.isNaN(fechaVenta.getTime()) || fechaVenta.toISOString().slice(0, 10) !== dto.fechaVenta) throw new BadRequestException('Fecha de venta inválida');
    if (fechaVenta > hoyLima()) throw new BadRequestException('La fecha de venta no puede ser futura');
    return {
      numeroParte: norm(dto.numeroParte),
      numeroSerie: norm(dto.numeroSerie),
      cliente: dto.cliente.trim(),
      tipoDocumento: dto.tipoDocumento,
      nroDocumento: norm(dto.nroDocumento),
      email: dto.email.trim().toLowerCase(),
      comprobante: dto.comprobante?.trim() || null,
      fechaVenta,
      meses: dto.meses,
      fechaFin: sumarMeses(fechaVenta, dto.meses),
    };
  }

  private duplicado(e: unknown) {
    return (e as { code?: string }).code === 'P2002' ? new ConflictException('Ya hay una venta registrada con ese número de serie') : e;
  }
}
