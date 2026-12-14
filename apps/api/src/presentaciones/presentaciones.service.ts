import { createHmac, timingSafeEqual } from 'node:crypto';
import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Response } from 'express';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthenticatedUser } from '../auth/types/authenticated-user.js';
import { marcadores, rellenar, type Foto } from './pptx.js';

const MIME = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
const CATEGORIAS_PLANTILLA = ['PLANTILLAS', 'PRESENTACIONES'];
const RESUMEN = { id: true, titulo: true, descripcion: true, marcaRef: true, etiquetas: true, createdAt: true, bytes: true } as const;

/**
 * Presentaciones personalizadas. No tienen tabla propia: las plantillas y las generadas son recursos del equipo (.pptx).
 * Etiquetas: «generada», «privado» (solo la ve quien la creó) y «compartido» (tiene enlace público).
 */
@Injectable()
export class PresentacionesService {
  constructor(private readonly prisma: PrismaService) {}

  private exigirEquipo(user: AuthenticatedUser) {
    if (!user.marcas.some((m) => m.rol !== 'cliente')) throw new ForbiddenException('Las presentaciones son solo para el equipo');
  }

  async plantillas(user: AuthenticatedUser) {
    this.exigirEquipo(user);
    const filas = await this.prisma.recursoEquipo.findMany({ where: { ext: 'pptx' }, orderBy: { titulo: 'asc' }, select: { ...RESUMEN, categoria: true } });
    const marcas = await this.prisma.marca.findMany({ select: { id: true, nombre: true } });
    return filas
      .filter((f) => !f.etiquetas.includes('generada') && !f.etiquetas.includes('privado') && (CATEGORIAS_PLANTILLA.includes(f.categoria) || f.etiquetas.includes('plantilla')))
      .map((f) => ({ ...f, marcaNombre: marcas.find((m) => m.id === f.marcaRef)?.nombre ?? null }));
  }

  private async plantilla(user: AuthenticatedUser, id: string) {
    this.exigirEquipo(user);
    const r = await this.prisma.recursoEquipo.findUnique({ where: { id }, include: { archivo: true } });
    if (!r?.archivo || r.ext !== 'pptx' || r.etiquetas.includes('privado')) throw new NotFoundException('Plantilla no encontrada');
    return { ...r, datos: Buffer.from(r.archivo.datos) };
  }

  private async persona(user: AuthenticatedUser, marcaRef: string | null) {
    const u = await this.prisma.usuario.findUnique({ where: { id: user.sub }, select: { nombre: true, email: true, cargo: true, telefono: true, dni: true, avatarUrl: true } });
    if (!u) throw new NotFoundException('Usuario no encontrado');
    const marca = marcaRef ? await this.prisma.marca.findUnique({ where: { id: marcaRef }, select: { nombre: true } }) : null;
    const m = u.avatarUrl?.match(/^data:image\/(jpe?g|png);base64,(.+)$/);
    const foto: Foto | undefined = m ? { ext: m[1] === 'png' ? 'png' : 'jpeg', datos: Buffer.from(m[2]!, 'base64') } : undefined;
    const valores: Record<string, string> = {
      nombre: u.nombre ?? '', cargo: u.cargo ?? '', correo: u.email, celular: u.telefono ?? '', dni: u.dni ?? '', marca: marca?.nombre ?? '',
      fecha: new Date().toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Lima' }),
    };
    return { valores, foto };
  }

  /** Qué pide la plantilla y qué se puede rellenar solo con el perfil. */
  async campos(user: AuthenticatedUser, id: string) {
    const p = await this.plantilla(user, id);
    const { valores, foto } = await this.persona(user, p.marcaRef);
    const lista = await marcadores(p.datos).catch(() => { throw new BadRequestException('No se pudo leer la plantilla: sube un .pptx válido'); });
    return { titulo: p.titulo, campos: lista.filter((c) => c !== 'foto').map((c) => ({ nombre: c, valor: valores[c] ?? '' })), pideFoto: lista.includes('foto'), tieneFoto: !!foto };
  }

  private async armar(user: AuthenticatedUser, id: string, escritos: Record<string, unknown>) {
    const p = await this.plantilla(user, id);
    const { valores, foto } = await this.persona(user, p.marcaRef);
    for (const [k, v] of Object.entries(escritos).slice(0, 60)) if (typeof v === 'string') valores[k.toLowerCase()] = v.slice(0, 300);
    const datos = await rellenar(p.datos, valores, foto).catch(() => { throw new BadRequestException('No se pudo generar: revisa que la plantilla sea un .pptx válido'); });
    const titulo = [p.titulo, valores.cliente, valores.nombre].filter(Boolean).join(' - ').slice(0, 150);
    const nombre = `${titulo.replace(/[\\/<>:"|?*\u0000-\u001f]/g, '_')}.pptx`;
    return { datos, nombre, titulo, marcaRef: p.marcaRef, autor: valores.nombre || user.email };
  }

  async generar(user: AuthenticatedUser, id: string, escritos: Record<string, unknown>) {
    const r = await this.armar(user, id, escritos);
    return { nombre: r.nombre, mime: MIME, base64: r.datos.toString('base64') };
  }

  /** Genera y la deja en «Mis presentaciones» (en Recursos, visible solo para quien la creó). */
  async guardar(user: AuthenticatedUser, id: string, escritos: Record<string, unknown>) {
    const r = await this.armar(user, id, escritos);
    return this.prisma.recursoEquipo.create({
      data: {
        titulo: r.titulo, area: 'COMERCIAL', categoria: 'PRESENTACIONES', marcaRef: r.marcaRef, etiquetas: ['generada', 'privado'],
        nombreOriginal: r.nombre, ext: 'pptx', mime: MIME, bytes: r.datos.length, subidoPorId: user.sub, subidoPorNombre: r.autor,
        archivo: { create: { datos: new Uint8Array(r.datos) } },
      },
      select: { id: true, titulo: true },
    });
  }

  async mias(user: AuthenticatedUser) {
    this.exigirEquipo(user);
    const filas = await this.prisma.recursoEquipo.findMany({ where: { subidoPorId: user.sub, etiquetas: { has: 'generada' } }, orderBy: { createdAt: 'desc' }, take: 200, select: RESUMEN });
    return filas.map((f) => ({
      id: f.id, titulo: f.titulo, createdAt: f.createdAt, bytes: f.bytes,
      equipo: !f.etiquetas.includes('privado'),
      enlace: f.etiquetas.includes('compartido') ? `/public/presentaciones/${this.token(f.id)}` : null,
    }));
  }

  /** `compartir`: enlace público para el cliente. `equipo`: la ve todo el equipo en Recursos. */
  async cambiar(user: AuthenticatedUser, id: string, cambios: { compartir?: boolean; equipo?: boolean }) {
    this.exigirEquipo(user);
    const r = await this.prisma.recursoEquipo.findFirst({ where: { id, subidoPorId: user.sub, etiquetas: { has: 'generada' } }, select: { etiquetas: true } });
    if (!r) throw new NotFoundException('Presentación no encontrada');
    const e = new Set(r.etiquetas);
    if (cambios.compartir !== undefined) cambios.compartir ? e.add('compartido') : e.delete('compartido');
    if (cambios.equipo !== undefined) cambios.equipo ? e.delete('privado') : e.add('privado');
    await this.prisma.recursoEquipo.update({ where: { id }, data: { etiquetas: [...e] }, select: { id: true } });
    return { enlace: e.has('compartido') ? `/public/presentaciones/${this.token(id)}` : null, equipo: !e.has('privado') };
  }

  private firma(id: string) {
    const secreto = process.env.JWT_ACCESS_SECRET;
    if (!secreto) throw new BadRequestException('Falta configurar la API para compartir');
    return createHmac('sha256', secreto).update(`presentacion:${id}`).digest('base64url').slice(0, 32);
  }

  token(id: string) {
    return `${id}.${this.firma(id)}`;
  }

  /** Cualquier recurso del equipo (no solo las generadas). Uno «privado» solo lo maneja quien lo creó. */
  private async recurso(user: AuthenticatedUser, id: string) {
    this.exigirEquipo(user);
    const r = await this.prisma.recursoEquipo.findUnique({ where: { id }, select: { etiquetas: true, subidoPorId: true } });
    if (!r || (r.etiquetas.includes('privado') && r.subidoPorId !== user.sub)) throw new NotFoundException('Recurso no encontrado');
    return r;
  }

  /** Enlace para el cliente: se crea o se quita. */
  async compartirRecurso(user: AuthenticatedUser, id: string, compartir: boolean) {
    const e = new Set((await this.recurso(user, id)).etiquetas);
    compartir ? e.add('compartido') : e.delete('compartido');
    await this.prisma.recursoEquipo.update({ where: { id }, data: { etiquetas: [...e] }, select: { id: true } });
    return { enlace: compartir ? `/public/presentaciones/${this.token(id)}` : null };
  }

  /** Enlace que vence en 10 minutos, para que el visor de Office pueda leer un archivo sin compartirlo. */
  async enlaceTemporal(user: AuthenticatedUser, id: string) {
    await this.recurso(user, id);
    const vence = Date.now() + 10 * 60_000;
    return { enlace: `/public/presentaciones/${id}.${vence}.${this.firma(`${id}.${vence}`)}` };
  }

  /** Descarga pública: con firma correcta y mientras siga compartida, o con un enlace temporal sin vencer. */
  async enviarPublica(token: string, res: Response) {
    const partes = token.split('.');
    const [id = ''] = partes;
    const vence = partes.length === 3 ? Number(partes[1]) : null;
    const esperada = Buffer.from(this.firma(vence === null ? id : `${id}.${partes[1]}`));
    const dada = Buffer.from(partes[partes.length - 1] ?? '');
    if (dada.length !== esperada.length || !timingSafeEqual(dada, esperada)) throw new NotFoundException('Enlace no válido');
    const r = await this.prisma.recursoEquipo.findUnique({ where: { id }, include: { archivo: true } });
    const vigente = vence === null ? !!r?.etiquetas.includes('compartido') : vence > Date.now();
    if (!r?.archivo || !vigente) throw new NotFoundException('Este enlace ya no está disponible');
    const datos = Buffer.from(r.archivo.datos);
    res.setHeader('Content-Type', r.mime);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    // El PDF se abre en el navegador; lo demás se descarga.
    res.setHeader('Content-Disposition', `${r.ext === 'pdf' ? 'inline' : 'attachment'}; filename="recurso.${r.ext}"; filename*=UTF-8''${encodeURIComponent(r.nombreOriginal)}`);
    res.setHeader('Content-Length', String(datos.length));
    res.end(datos);
  }
}
