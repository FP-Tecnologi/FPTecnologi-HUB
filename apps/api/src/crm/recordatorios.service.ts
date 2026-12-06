import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { MailService } from '../mail/mail.service.js';
import { CrmService, ETAPAS_ABIERTAS, ROLES_CRM, type MarcaCrm } from './crm.service.js';

const MINUTO = 60_000;
const CADA = 5 * MINUTO;
/** Se avisa cuando falta una hora (más el intervalo, para no llegar tarde). */
const ANTICIPO = 60 * MINUTO + CADA;
const HORA_RESUMEN = 8;

/** Hora de Perú (UTC-5, sin horario de verano) como si fuera UTC, para leer día y hora con getUTC*. */
const enLima = (d: Date) => new Date(d.getTime() - 5 * 60 * MINUTO);
/** Los formularios guardan las 12:00:00 cuando solo se eligió el día: esas actividades no tienen hora que recordar. */
export const tieneHora = (d: Date) => { const l = enLima(d); return !(l.getUTCHours() === 12 && l.getUTCMinutes() === 0 && l.getUTCSeconds() === 0); };

/**
 * Recordatorios en la campana: una hora antes de cada reunión o tarea con hora y, desde las 8:00, un resumen de lo vencido y de
 * hoy. Los recibe el responsable de la oportunidad y el jefe comercial de la marca. La columna `Notificacion.clave` evita
 * repetirlos, así que revisar de más (reinicios, varias instancias) no duplica nada.
 * Solo corre con RECORDATORIOS=1: en desarrollo la base suele ser la real y no debe generar avisos.
 */
@Injectable()
export class RecordatoriosService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RecordatoriosService.name);
  private reloj?: ReturnType<typeof setInterval>;

  constructor(private readonly prisma: PrismaService, private readonly crm: CrmService, private readonly mail?: MailService) {}

  onModuleInit() {
    if (process.env.RECORDATORIOS !== '1') return;
    const correr = () => void this.revisar().catch((e) => this.logger.error('No se pudieron generar los recordatorios', e as Error));
    this.reloj = setInterval(correr, CADA);
    this.reloj.unref();
    correr();
  }

  onModuleDestroy() {
    clearInterval(this.reloj);
  }

  async revisar(ahora = new Date()) {
    const equipo = await this.prisma.usuarioMarcaRol.findMany({
      where: { rol: { nombre: { in: ROLES_CRM } } },
      select: { usuarioId: true, marcaId: true, rol: { select: { nombre: true } } },
    });
    if (!equipo.length) return;
    await this.antesDeCadaUna(equipo, ahora);
    if (enLima(ahora).getUTCHours() >= HORA_RESUMEN) await this.resumenDelDia(equipo, ahora);
  }

  private async antesDeCadaUna(equipo: { usuarioId: string; marcaId: string; rol: { nombre: string } }[], ahora: Date) {
    const ids = [...new Set(equipo.map((e) => e.marcaId))];
    const proximas = await this.prisma.crmActividad.findMany({
      // Las reuniones se registran como «hechas» aunque sean futuras; las tareas no.
      where: {
        marcaId: { in: ids },
        OR: [{ tipo: 'REUNION' }, { tipo: 'TAREA', hecha: false }],
        fecha: { gt: ahora, lte: new Date(ahora.getTime() + ANTICIPO) },
        oportunidad: { marcaId: { in: ids }, etapa: { in: ETAPAS_ABIERTAS } },
      },
      include: { oportunidad: { select: { id: true, titulo: true, asignadoId: true } } },
    });
    const data = proximas.filter((a) => tieneHora(a.fecha)).flatMap((a) => {
      const jefes = equipo.filter((e) => e.marcaId === a.marcaId && e.rol.nombre === 'jefe_comercial').map((e) => e.usuarioId);
      const para = [...new Set([a.oportunidad.asignadoId, ...jefes].filter((x): x is string => !!x))];
      const hora = enLima(a.fecha).toISOString().slice(11, 16);
      return para.map((usuarioId) => ({
        usuarioId,
        marcaId: a.marcaId,
        titulo: `Recordatorio: ${a.tipo === 'REUNION' ? 'reunión' : 'tarea'} a las ${hora}`,
        mensaje: `${a.texto} · ${a.oportunidad.titulo}`.slice(0, 140),
        enlace: `/oportunidades/?id=${a.oportunidad.id}&marca=${a.marcaId}`,
        // Con la fecha en la clave, reprogramar la actividad vuelve a avisar.
        clave: `actividad:${a.id}:${a.fecha.toISOString()}`,
      }));
    });
    if (!data.length) return;
    // Solo los recién creados: la clave única descarta lo que ya se avisó, así el correo tampoco se repite.
    const nuevos = await this.prisma.notificacion.createManyAndReturn({ data, skipDuplicates: true, select: { usuarioId: true, titulo: true, mensaje: true, enlace: true } });
    await Promise.all(nuevos.map((n) => this.mail?.sendAvisoCrm([n.usuarioId], { asunto: n.titulo, titulo: n.titulo, parrafos: [n.mensaje], enlace: n.enlace ?? '/agenda/' })));
  }

  private async resumenDelDia(equipo: { usuarioId: string; marcaId: string; rol: { nombre: string } }[], ahora: Date) {
    const clave = `resumen:${enLima(ahora).toISOString().slice(0, 10)}`;
    const enviados = new Set((await this.prisma.notificacion.findMany({ where: { clave }, select: { usuarioId: true } })).map((n) => n.usuarioId));
    const porUsuario = new Map<string, MarcaCrm[]>();
    for (const e of equipo) {
      if (enviados.has(e.usuarioId)) continue;
      // El jefe comercial recibe lo de todo su equipo; los demás (administradores incluidos), solo lo que tienen asignado.
      const rol = e.rol.nombre === 'jefe_comercial' ? 'jefe_comercial' : 'comercial';
      porUsuario.set(e.usuarioId, [...(porUsuario.get(e.usuarioId) ?? []), { marcaId: e.marcaId, rol }]);
    }
    // ponytail: una consulta de alertas por persona; con decenas de usuarios basta.
    for (const [usuarioId, marcas] of porUsuario) {
      const { vencidas, hoy } = await this.crm.alertas(marcas, usuarioId, undefined, ahora);
      if (!vencidas.total && !hoy.total) continue;
      const mensaje = [vencidas.total && `${vencidas.total} vencidas`, hoy.total && `${hoy.total} para hoy`].filter(Boolean).join(' · ');
      const nuevo = await this.prisma.notificacion.createManyAndReturn({ data: [{ usuarioId, titulo: 'Seguimiento de hoy', mensaje, enlace: '/inicio/#seguimiento', clave }], skipDuplicates: true, select: { id: true } });
      if (nuevo.length) await this.mail?.sendAvisoCrm([usuarioId], { asunto: `Seguimiento de hoy: ${mensaje}`, titulo: 'Tu seguimiento de hoy', parrafos: [`Tienes ${mensaje}. Revísalas en el CRM para que ningún cliente se enfríe.`], enlace: '/inicio/#seguimiento', boton: 'Ver mi seguimiento' });
    }
  }
}
