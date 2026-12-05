import { Injectable, NotFoundException } from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import { ETAPAS_ABIERTAS, ROLES_CRM } from './crm.service.js';
import { tieneHora } from './recordatorios.service.js';

const DIA = 86_400_000;
const CRM_URL = (process.env.CRM_ORIGIN ?? 'http://localhost:3010').split(',')[0]!.trim().replace(/\/$/, '');

/**
 * Agenda del comercial como calendario suscribible (.ics) para Google Calendar, Outlook o el calendario del celular: sus
 * reuniones, tareas pendientes y próximas acciones de las oportunidades que tiene asignadas, en todas sus marcas.
 * El enlace es secreto y sin sesión (los calendarios no mandan tokens): una firma HMAC del usuario. Cambiar la contraseña
 * cambia la firma, así que también anula los enlaces compartidos por error.
 */
@Injectable()
export class CalendarioService {
  constructor(private readonly prisma: PrismaService) {}

  private firma(usuarioId: string, passwordHash: string) {
    return createHmac('sha256', process.env.JWT_ACCESS_SECRET ?? '').update(`calendario:${usuarioId}:${passwordHash.slice(-16)}`).digest('base64url').slice(0, 32);
  }

  async token(usuarioId: string) {
    const u = await this.prisma.usuario.findUnique({ where: { id: usuarioId }, select: { passwordHash: true } });
    if (!u) throw new NotFoundException('Usuario no encontrado');
    return { token: `${Buffer.from(usuarioId).toString('base64url')}.${this.firma(usuarioId, u.passwordHash)}` };
  }

  /** Devuelve el .ics del dueño del token, o null si el token no vale (mismo resultado para cualquier fallo). */
  async ics(token: string, ahora = new Date()): Promise<string | null> {
    const [idB64, firma] = token.split('.');
    if (!idB64 || !firma) return null;
    const usuarioId = Buffer.from(idB64, 'base64url').toString();
    const u = await this.prisma.usuario.findUnique({ where: { id: usuarioId }, select: { nombre: true, activo: true, passwordHash: true } });
    if (!u?.activo) return null;
    const esperada = Buffer.from(this.firma(usuarioId, u.passwordHash));
    const dada = Buffer.from(firma);
    if (esperada.length !== dada.length || !timingSafeEqual(esperada, dada)) return null;

    const ids = (await this.prisma.usuarioMarcaRol.findMany({ where: { usuarioId, rol: { nombre: { in: ROLES_CRM } } }, select: { marcaId: true } })).map((m) => m.marcaId);
    const desde = new Date(ahora.getTime() - 30 * DIA);
    const hasta = new Date(ahora.getTime() + 180 * DIA);
    const oportunidad = { marcaId: { in: ids }, asignadoId: usuarioId, etapa: { in: ETAPAS_ABIERTAS } };
    const sel = { id: true, numero: true, titulo: true, marca: { select: { nombre: true } } };
    const [actividades, acciones] = ids.length
      ? await Promise.all([
          this.prisma.crmActividad.findMany({
            where: { marcaId: { in: ids }, OR: [{ tipo: 'REUNION' }, { tipo: 'TAREA', hecha: false }], fecha: { gte: desde, lte: hasta }, oportunidad },
            select: { id: true, tipo: true, texto: true, fecha: true, oportunidad: { select: sel } },
            take: 1000,
          }),
          this.prisma.crmOportunidad.findMany({
            where: { ...oportunidad, proximaAccionAt: { gte: desde, lte: hasta } },
            select: { ...sel, proximaAccion: true, proximaAccionAt: true, marcaId: true },
            take: 1000,
          }),
        ])
      : [[], []];

    const eventos = [
      ...actividades.map((a) => evento(`act-${a.id}`, `${a.tipo === 'REUNION' ? 'Reunión' : 'Tarea'}: ${a.texto}`, a.fecha, a.tipo === 'REUNION' ? 60 : 30, a.oportunidad)),
      ...acciones.map((o) => evento(`opp-${o.id}`, `Próxima acción: ${o.proximaAccion || o.titulo}`, o.proximaAccionAt!, 30, o)),
    ];
    return calendario(`CRM FPTecnologi · ${u.nombre ?? 'Mi agenda'}`, eventos);
  }
}

type Opp = { id: string; numero: string; titulo: string; marca: { nombre: string } };

/** Texto de iCalendar (RFC 5545): escapa \ ; , y saltos de línea. */
const esc = (t: string) => t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const utc = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
/** Fecha de Perú (UTC-5) en AAAAMMDD, para eventos de día completo. */
const diaLima = (d: Date) => new Date(d.getTime() - 5 * 3_600_000).toISOString().slice(0, 10).replace(/-/g, '');

function evento(uid: string, resumen: string, fecha: Date, minutos: number, o: Opp): string[] {
  const enlace = `${CRM_URL}/oportunidades/?id=${o.id}`;
  // Sin hora elegida (los formularios guardan las 12:00 de Lima): evento de todo el día.
  const cuando = tieneHora(fecha)
    ? [`DTSTART:${utc(fecha)}`, `DTEND:${utc(new Date(fecha.getTime() + minutos * 60_000))}`]
    : [`DTSTART;VALUE=DATE:${diaLima(fecha)}`, `DTEND;VALUE=DATE:${diaLima(new Date(fecha.getTime() + DIA))}`];
  return [
    'BEGIN:VEVENT',
    `UID:${uid}@crm.fptecnologi.com`,
    `DTSTAMP:${utc(new Date())}`,
    ...cuando,
    `SUMMARY:${esc(resumen)}`,
    `DESCRIPTION:${esc(`${o.numero} · ${o.titulo}\n${o.marca.nombre}\n${enlace}`)}`,
    `URL:${enlace}`,
    ...(tieneHora(fecha) ? ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(resumen)}`, 'TRIGGER:-PT30M', 'END:VALARM'] : []),
    'END:VEVENT',
  ];
}

/** Arma el .ics: CRLF y líneas plegadas a 75 octetos como pide el estándar. */
export function calendario(nombre: string, eventos: string[][]): string {
  const lineas = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//FPTecnologi//CRM//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    `X-WR-CALNAME:${esc(nombre)}`, 'X-WR-TIMEZONE:America/Lima', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H',
    ...eventos.flat(),
    'END:VCALENDAR',
  ];
  return lineas.map(plegar).join('\r\n') + '\r\n';
}

function plegar(linea: string): string {
  const b = Buffer.from(linea);
  if (b.length <= 75) return linea;
  const partes: string[] = [];
  let actual = '';
  for (const ch of linea) {
    if (Buffer.byteLength(actual + ch) > (partes.length ? 74 : 75)) { partes.push(actual); actual = ''; }
    actual += ch;
  }
  partes.push(actual);
  return partes.join('\r\n ');
}
