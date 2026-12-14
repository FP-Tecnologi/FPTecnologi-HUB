import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as QRCode from 'qrcode';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { GuardarTarjetaDto, QrPreviaDto } from './tarjetas.dto.js';
import { aplicarMostrar, faltantes, limpiarColor, limpiarEnlaces, limpiarMostrar, limpiarUrl, slugDe, SLUG_VALIDO, SLUGS_RESERVADOS, soloDigitos, vcard, type Mostrar } from './tarjetas.modelo.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const texto = (t: string | undefined) => (t ?? '').trim() || null;

/** Colores y logo de marcas con identidad propia. Quamtu: azul #238DC1, azul profundo #385CAD y logo blanco. */
// Los logos (versión para fondo claro) están en `public/brand/marcas/` de la web FPTecnologi, el CRM y el dashboard.
const IDENTIDAD_BASE: { clave: string; logo: string; primario?: string; secundario?: string }[] = [
  { clave: 'quamtu', primario: '#238DC1', secundario: '#385CAD', logo: '/brand/marcas/quamtu.png' },
  { clave: 'fimav', primario: '#c91f1f', secundario: '#38383c', logo: '/brand/marcas/fimav.svg' },
  { clave: 'kelqa', primario: '#1b898f', secundario: '#2b3537', logo: '/brand/marcas/kelqa.svg' },
  { clave: 'imaninki', primario: '#c4162a', secundario: '#0d0d0e', logo: '/brand/marcas/imaninki.svg' },
  { clave: 'imc', primario: '#0056aa', secundario: '#ffaa07', logo: '/brand/marcas/imc.svg' },
];

@Injectable()
export class TarjetasService {
  constructor(private readonly prisma: PrismaService) {}

  /** Dirección de la web pública (donde viven /tarjeta/<enlace>). Se configura con WEB_PUBLICA_URL en la API. */
  private webBase() {
    return (process.env.WEB_PUBLICA_URL?.trim() || 'https://fptecnologi.com').replace(/\/$/, '');
  }

  private urlDe(slug: string) {
    return `${this.webBase()}/tarjeta/${slug}`;
  }

  /** QR de la tarjeta con los colores elegidos (negro sobre blanco si no hay). */
  private qrDe(url: string, c: { qrColor?: string | null; qrFondo?: string | null } = {}) {
    return QRCode.toString(url, { type: 'svg', margin: 1, color: { dark: c.qrColor ?? '#000000', light: c.qrFondo ?? '#ffffff' } });
  }

  /** QR de muestra para la vista previa del editor (aún sin guardar). */
  async qrPrevia(dto: QrPreviaDto) {
    const slug = dto.slug?.trim().toLowerCase();
    const url = this.urlDe(slug && SLUG_VALIDO.test(slug) ? slug : 'tu-enlace');
    return { qr: await this.qrDe(url, { qrColor: limpiarColor(dto.color) ?? null, qrFondo: limpiarColor(dto.fondo) ?? null }) };
  }

  /** Las tarjetas (versiones) de quien inició sesión, más sus datos para sugerir una al crearla. */
  async mias(marcaId: string, usuarioId: string) {
    const [tarjetas, usuario, marca] = await Promise.all([
      this.prisma.tarjetaDigital.findMany({ where: { marcaId, usuarioId }, orderBy: { createdAt: 'asc' } }),
      this.prisma.usuario.findFirst({ where: { id: usuarioId }, select: { nombre: true, email: true, cargo: true, telefono: true } }),
      this.marcaDe(marcaId),
    ]);
    return {
      tarjetas: await Promise.all(
        tarjetas.map(async (t) => ({ ...t, url: this.urlDe(t.slug), qr: await this.qrDe(this.urlDe(t.slug), t), faltantes: faltantes(t) })),
      ),
      sugerido: { nombre: usuario?.nombre ?? '', email: usuario?.email ?? '', cargo: usuario?.cargo ?? '', telefono: usuario?.telefono ?? '' },
      marca,
      webBase: this.webBase(),
    };
  }

  /** Guarda una versión existente (con `id`), la primera si no hay id, o crea una nueva (`nueva`). El slug (enlace) es único por marca. */
  async guardarMia(marcaId: string, usuarioId: string, dto: GuardarTarjetaDto, opciones: { id?: string; nueva?: boolean; comoAdmin?: boolean } = {}) {
    let actual: { id: string; usuarioId: string; slug: string; etiqueta: string; estilo: string; vista: string } | null = null;
    if (!opciones.nueva) {
      // Quien administra edita la de cualquiera de la marca (por id); cada persona, solo las suyas.
      actual = await this.prisma.tarjetaDigital.findFirst({ where: { marcaId, ...(opciones.comoAdmin ? {} : { usuarioId }), ...(opciones.id ? { id: opciones.id } : {}) }, orderBy: { createdAt: 'asc' } });
      if (opciones.id && !actual) throw new NotFoundException('Tarjeta no encontrada');
      if (opciones.comoAdmin && actual) usuarioId = actual.usuarioId;
    }
    const pedido = dto.slug?.trim().toLowerCase();
    const base = pedido || actual?.slug || slugDe(dto.nombre);
    if (base.length < 3 || !SLUG_VALIDO.test(base)) throw new BadRequestException('El enlace debe tener al menos 3 letras o números (sin espacios ni tildes; solo guiones entre palabras).');
    if (SLUGS_RESERVADOS.includes(base)) throw new BadRequestException('Ese enlace está reservado. Prueba con otro.');
    const actualId = actual?.id;
    const enUso = (slug: string) => this.prisma.tarjetaDigital.findFirst({ where: { marcaId, slug, ...(actualId ? { NOT: { id: actualId } } : {}) }, select: { id: true } });
    let slug = base;
    if (await enUso(slug)) {
      // Una versión nueva sin enlace pedido toma «nombre-2», «nombre-3»…; si lo pidió a mano, se le avisa.
      if (pedido || actual) throw new BadRequestException('Ese enlace ya lo usa otra persona. Prueba con otro.');
      let n = 2;
      while (n < 50 && (await enUso(`${base}-${n}`))) n++;
      slug = `${base}-${n}`;
    }

    const email = texto(dto.email);
    if (email && !EMAIL.test(email)) throw new BadRequestException('El correo no es válido.');
    const url = (valor: string | undefined, campo: string, uploads = false) => {
      const v = limpiarUrl(valor, uploads);
      if (v === undefined) throw new BadRequestException(`${campo}: usa un enlace que empiece con https://`);
      return v;
    };
    const color = (valor: string | undefined, campo: string) => {
      const c = limpiarColor(valor);
      if (c === undefined) throw new BadRequestException(`${campo}: usa un color como #000000`);
      return c;
    };
    const enlaces = dto.enlaces === undefined ? [] : limpiarEnlaces(dto.enlaces);
    if (!enlaces) throw new BadRequestException('Los enlaces extra necesitan título y un enlace https:// (máximo 12).');

    const data = {
      slug,
      etiqueta: (texto(dto.etiqueta) ?? actual?.etiqueta ?? 'Principal').slice(0, 40),
      nombre: dto.nombre.trim(),
      cargo: texto(dto.cargo),
      area: texto(dto.area),
      bio: texto(dto.bio),
      fotoUrl: url(dto.fotoUrl, 'Foto', true),
      portadaUrl: url(dto.portadaUrl, 'Portada', true),
      ...(dto.mostrar !== undefined ? { mostrar: limpiarMostrar(dto.mostrar) as Prisma.InputJsonValue } : {}),
      qrColor: color(dto.qrColor, 'Color del QR'),
      qrFondo: color(dto.qrFondo, 'Fondo del QR'),
      telefono: texto(dto.telefono),
      whatsapp: soloDigitos(dto.whatsapp),
      email,
      linkedin: url(dto.linkedin, 'LinkedIn'),
      web: url(dto.web, 'Sitio web'),
      agendaUrl: url(dto.agendaUrl, 'Enlace para agendar'),
      cotizarUrl: url(dto.cotizarUrl, 'Enlace de cotización'),
      enlaces: enlaces as unknown as Prisma.InputJsonValue,
      estilo: dto.estilo ?? actual?.estilo ?? 'clasico',
      vista: dto.vista ?? actual?.vista ?? 'perfil',
      activo: dto.activo ?? true,
    };
    // upsert "a mano": el tenant-guard no cubre upsert.
    let id: string | undefined = actualId;
    if (actualId) await this.prisma.tarjetaDigital.updateMany({ where: { id: actualId, marcaId }, data });
    else id = (await this.prisma.tarjetaDigital.create({ data: { ...data, marcaId, usuarioId } }))?.id;
    return { ...(await this.mias(marcaId, usuarioId)), guardadaId: id ?? null };
  }

  /** Quita una versión propia (siempre queda al menos una). */
  async eliminarMia(marcaId: string, usuarioId: string, id: string) {
    const total = await this.prisma.tarjetaDigital.count({ where: { marcaId, usuarioId } });
    if (total <= 1) throw new BadRequestException('Debes conservar al menos una tarjeta. Puedes editarla o desactivarla.');
    const r = await this.prisma.tarjetaDigital.deleteMany({ where: { id, marcaId, usuarioId } });
    if (r.count === 0) throw new NotFoundException('Tarjeta no encontrada');
    return this.mias(marcaId, usuarioId);
  }

  /** Dashboard (admin/marketing): el equipo con su tarjeta, qué le falta a cada una y quién aún no la creó. */
  async listar(marcaId: string) {
    const [tarjetas, equipo, marca] = await Promise.all([
      this.prisma.tarjetaDigital.findMany({ where: { marcaId }, orderBy: { nombre: 'asc' } }),
      this.prisma.usuarioMarcaRol.findMany({ where: { marcaId }, include: { usuario: { select: { id: true, nombre: true, email: true } }, rol: { select: { nombre: true } } } }),
      this.marcaDe(marcaId),
    ]);
    const duenos = new Map(equipo.map((e) => [e.usuarioId, e.usuario.nombre ?? e.usuario.email]));
    const conTarjeta = new Set(tarjetas.map((t) => t.usuarioId));
    const sinTarjeta = [...new Map(equipo.filter((e) => e.rol.nombre !== 'cliente' && !conTarjeta.has(e.usuarioId)).map((e) => [e.usuarioId, { usuarioId: e.usuarioId, nombre: e.usuario.nombre ?? e.usuario.email, email: e.usuario.email, rol: e.rol.nombre }])).values()];
    return {
      tarjetas: tarjetas.map((t) => ({ ...t, propietario: duenos.get(t.usuarioId) ?? null, faltantes: faltantes(t), url: this.urlDe(t.slug) })),
      sinTarjeta,
      marca,
      webBase: this.webBase(),
    };
  }

  /** Quien administra edita o crea la tarjeta de otra persona del equipo; devuelve el listado completo. */
  async guardarComoAdmin(marcaId: string, dto: GuardarTarjetaDto, destino: { id: string } | { usuarioId: string } | { externa: true }) {
    if ('id' in destino) await this.guardarMia(marcaId, '', dto, { id: destino.id, comoAdmin: true });
    // Tarjeta de alguien sin cuenta (un proveedor, un invitado…): el «dueño» es un identificador propio que no es de ningún usuario.
    else if ('externa' in destino) await this.guardarMia(marcaId, `externo:${randomUUID()}`, dto, { nueva: true });
    else {
      const miembro = await this.prisma.usuarioMarcaRol.findFirst({ where: { marcaId, usuarioId: destino.usuarioId }, select: { usuarioId: true } });
      if (!miembro) throw new NotFoundException('Esa persona no es del equipo');
      await this.guardarMia(marcaId, destino.usuarioId, dto, { nueva: true });
    }
    return this.listar(marcaId);
  }

  /** Mostrar u ocultar una tarjeta (p. ej. cuando alguien deja el equipo). */
  async activar(marcaId: string, id: string, activo: boolean) {
    const r = await this.prisma.tarjetaDigital.updateMany({ where: { id, marcaId }, data: { activo } });
    if (r.count === 0) throw new NotFoundException('Tarjeta no encontrada');
    return { id, activo };
  }

  // ---------------------------------------------------------------- web pública

  private async publica(marcaId: string, slug: string) {
    const t = await this.prisma.tarjetaDigital.findFirst({ where: { marcaId, slug: slug.toLowerCase(), activo: true } });
    if (!t) throw new NotFoundException('Tarjeta no encontrada');
    const marca = await this.marcaDe(marcaId);
    return { t, empresa: marca?.nombre ?? 'FPTecnologi & System', marca };
  }

  /** Identidad de la marca para el encabezado de la tarjeta: sin portada propia se usa su color y su logo. */
  private async marcaDe(marcaId: string) {
    const m = await this.prisma.marca.findFirst({
      where: { id: marcaId },
      select: { nombre: true, logo: true, colorPrimario: true, colorSecundario: true, sitios: { select: { dominio: true }, orderBy: { createdAt: 'asc' }, take: 1 } },
    });
    if (!m) return null;
    // La web de la marca sale de su primer dominio registrado: se muestra como pie de la tarjeta (ya no se pide en cada tarjeta).
    const dominio = m.sitios?.[0]?.dominio.replace(/^https?:\/\//, '').replace(/\/$/, '');
    // Identidad por defecto de las marcas que aún no la cargaron en Administración → Marcas (FPTecnologi usa la paleta base de la web).
    const base = IDENTIDAD_BASE.find((b) => m.nombre.toLowerCase().includes(b.clave));
    return {
      nombre: m.nombre,
      logo: m.logo || base?.logo || null,
      colorPrimario: m.colorPrimario || base?.primario || null,
      colorSecundario: m.colorSecundario || base?.secundario || null,
      web: dominio ? `https://${dominio}` : null,
    };
  }

  async ver(marcaId: string, slug: string) {
    const { t, empresa, marca } = await this.publica(marcaId, slug);
    // Contador de visitas: no debe frenar ni romper la página.
    void this.prisma.tarjetaDigital.updateMany({ where: { id: t.id, marcaId }, data: { vistas: { increment: 1 } } }).catch(() => undefined);
    const url = this.urlDe(t.slug);
    const mostrar = limpiarMostrar(t.mostrar) as Mostrar;
    const p = aplicarMostrar(t, mostrar); // lo que su dueño ocultó ni siquiera sale de la API
    return {
      slug: t.slug, estilo: t.estilo, vista: t.vista, nombre: t.nombre, cargo: p.cargo, area: p.area, bio: p.bio, fotoUrl: p.fotoUrl, portadaUrl: t.portadaUrl, telefono: p.telefono, whatsapp: p.whatsapp,
      email: p.email, linkedin: p.linkedin, web: null, agendaUrl: null, cotizarUrl: t.cotizarUrl, enlaces: p.enlaces, empresa, marca: marca ? { logo: marca.logo, colorPrimario: marca.colorPrimario, colorSecundario: marca.colorSecundario, web: marca.web } : null, url, mostrar,
      qr: mostrar.qr === false ? null : await this.qrDe(url, t),
    };
  }

  async vcard(marcaId: string, slug: string) {
    const { t: tarjeta, empresa, marca } = await this.publica(marcaId, slug);
    if (limpiarMostrar(tarjeta.mostrar).vcard === false) throw new NotFoundException('Tarjeta no encontrada');
    const t = aplicarMostrar(tarjeta, tarjeta.mostrar);
    return { nombre: `${tarjeta.slug}.vcf`, contenido: vcard({ nombre: tarjeta.nombre, cargo: t.cargo, empresa, telefono: t.telefono, whatsapp: t.whatsapp, email: t.email, web: marca?.web ?? null, linkedin: t.linkedin, urlTarjeta: this.urlDe(tarjeta.slug) }) };
  }
}
