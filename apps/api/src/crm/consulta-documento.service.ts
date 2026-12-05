import { BadRequestException, Injectable, Logger, NotFoundException, ServiceUnavailableException } from '@nestjs/common';

const BASE = 'https://api.decolecta.com/v1';
const VIGENCIA = 30 * 86_400_000;
const MAX_CACHE = 5000;

export interface DatosRuc { ruc: string; razonSocial: string; estado: string; condicion: string; direccion: string | null }
export interface DatosDni { dni: string; nombres: string; apellidos: string; nombreCompleto: string }

/** RUC peruano: 11 dígitos, prefijo de tipo de contribuyente y dígito verificador (módulo 11). */
export function rucValido(ruc: string): boolean {
  if (!/^(10|15|16|17|20)\d{9}$/.test(ruc)) return false;
  const pesos = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  const suma = pesos.reduce((s, p, i) => s + p * Number(ruc[i]), 0);
  const r = 11 - (suma % 11);
  return (r === 10 ? 0 : r === 11 ? 1 : r) === Number(ruc[10]);
}

const limpio = (v: unknown) => (typeof v === 'string' && v.trim() && v.trim() !== '-' ? v.trim() : null);

/**
 * Consulta de RUC (SUNAT) y DNI (RENIEC) con Decolecta (token en DECOLECTA_TOKEN). El plan gratis da pocas consultas al mes,
 * así que cada número se guarda 30 días en memoria y el CRM solo consulta cuando el comercial lo pide.
 * ponytail: caché en memoria de un proceso; si la API escala a varias instancias o se reinicia seguido, pasarla a la base.
 */
@Injectable()
export class ConsultaDocumentoService {
  private readonly logger = new Logger(ConsultaDocumentoService.name);
  private readonly cache = new Map<string, { datos: DatosRuc | DatosDni; vence: number }>();

  /** Reemplazable en pruebas. */
  fetcher: typeof fetch = (...a) => fetch(...a);

  async ruc(numero: string): Promise<DatosRuc> {
    if (!rucValido(numero)) throw new BadRequestException('El RUC no es válido. Revisa los 11 dígitos.');
    return this.consultar(`ruc:${numero}`, `/sunat/ruc?numero=${numero}`, (d) => {
      const razonSocial = limpio(d.razon_social);
      if (!razonSocial) return null;
      const lugar = [d.distrito, d.provincia, d.departamento].map(limpio).filter(Boolean).join(', ');
      const base = limpio(d.direccion);
      return { ruc: numero, razonSocial, estado: limpio(d.estado) ?? '', condicion: limpio(d.condicion) ?? '', direccion: base ? (lugar && !base.includes(lugar) ? `${base}, ${lugar}` : base) : lugar || null };
    }) as Promise<DatosRuc>;
  }

  async dni(numero: string): Promise<DatosDni> {
    if (!/^\d{8}$/.test(numero)) throw new BadRequestException('El DNI debe tener 8 dígitos.');
    return this.consultar(`dni:${numero}`, `/reniec/dni?numero=${numero}`, (d) => {
      const nombres = limpio(d.first_name);
      if (!nombres) return null;
      const apellidos = [d.first_last_name, d.second_last_name].map(limpio).filter(Boolean).join(' ');
      return { dni: numero, nombres, apellidos, nombreCompleto: `${nombres} ${apellidos}`.trim() };
    }) as Promise<DatosDni>;
  }

  private async consultar(clave: string, ruta: string, mapear: (d: Record<string, unknown>) => DatosRuc | DatosDni | null) {
    const guardado = this.cache.get(clave);
    if (guardado && guardado.vence > Date.now()) return guardado.datos;
    const token = process.env.DECOLECTA_TOKEN;
    if (!token) throw new ServiceUnavailableException('La consulta de RUC y DNI aún no está configurada.');

    let res: Response;
    try {
      res = await this.fetcher(`${BASE}${ruta}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
    } catch (e) {
      this.logger.warn(`Decolecta no respondió (${clave}): ${(e as Error).message}`);
      throw new ServiceUnavailableException('El servicio de consulta no responde. Intenta en unos minutos o completa los datos a mano.');
    }
    if (res.status === 401 || res.status === 403 || res.status === 429) {
      this.logger.warn(`Decolecta respondió ${res.status} (${clave}): token inválido o sin consultas disponibles`);
      throw new ServiceUnavailableException('Se agotaron las consultas del mes o el servicio no está disponible. Completa los datos a mano.');
    }
    const datos = res.ok ? mapear((await res.json().catch(() => ({}))) as Record<string, unknown>) : null;
    if (!datos) throw new NotFoundException('No se encontró ese número en el registro oficial.');

    if (this.cache.size >= MAX_CACHE) this.cache.delete(this.cache.keys().next().value!);
    this.cache.set(clave, { datos, vence: Date.now() + VIGENCIA });
    return datos;
  }
}
