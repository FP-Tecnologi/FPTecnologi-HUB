/*
 * Contenido editable de la web de Quamtu (Dashboard → Web Quamtu). CMS_DEFAULTS son los textos del brochure; lo que se
 * guarde en el dashboard (API central, /public/contenido/:pagina, por sección) los reemplaza campo por campo. Sin
 * HUB_MARCA_ID o si la API no responde, la web sale con los defaults. Mismo modelo que Fimav, Kelqa e IMC.
 *
 * Web estática: el contenido se lee al compilar; un cambio del dashboard se ve al volver a compilar y subir.
 * No se editan desde aquí: el listado de equipos (lib/equipos.ts), los logos de casos de éxito ni el número de WhatsApp.
 */
import { cache } from 'react';

const td = (l: [string, string][]) => l.map(([t, d]) => ({ t, d }));

export const CMS_DEFAULTS = {
  inicio: {
    hero: {
      etiqueta: 'CONFIGURACIÓN DE PRECISIÓN',
      titulo: 'Herramientas de',
      acento: 'ingeniería',
      cierre: 'a la medida.',
      texto: 'En Quamtu no construimos hardware convencional: diseñamos equipos completos que cierran la brecha entre la necesidad técnica y la capacidad operativa de su organización.',
    },
    organizaciones: {
      titulo: 'El aliado tecnológico',
      acento: 'de su empresa',
      texto: 'Nuestra propuesta se basa en la especialización absoluta. Un Gerente de TI no busca solo un precio: busca continuidad y rendimiento. Por eso, nuestro enfoque de Configuración de Precisión asegura que cada componente cumpla una función específica, eliminando el riesgo y la incertidumbre del hardware genérico.',
      items: td([
        ['Configuración a medida', 'Equipos ensamblados bajo estándares rigurosos para flujos de trabajo de alta demanda.'],
        ['Asesoría especializada', 'Acompañamiento directo para la toma de decisiones basadas en datos técnicos, no comerciales.'],
        ['Garantía de continuidad', 'Respaldo total para asegurar que su operación nunca se detenga.'],
      ]),
      socioTitulo: 'Socio tecnológico estratégico',
      socioTexto: 'Integramos soluciones de alto rendimiento con respaldo experto para potenciar la competitividad y estabilidad de su infraestructura.',
    },
    lineas: {
      titulo: 'Soluciones de',
      acento: 'rendimiento',
      items: [
        { t: 'TURING', s: 'PC de escritorio', d: 'Diseñadas para la productividad diaria sin interrupciones.' },
        { t: 'TURING WS', s: 'Workstations', d: 'Alta potencia configurada para los profesionales más exigentes.' },
      ],
      notaTitulo: 'Solución de cómputo de alto desempeño',
      notaTexto: 'Nuestros equipos están diseñados para ofrecer máxima resistencia en entornos críticos, con un desempeño óptimo incluso ante las cargas de trabajo más exigentes.',
    },
    energia: {
      titulo: 'Certificamos la potencia de nuestras fuentes con la categoría',
      acento: '80 Plus',
      notaTitulo: 'Energía eficiente y ahorrativa',
      notaTexto: 'Las fuentes Quamtu garantizan una eficiencia energética superior al 85%, reduciendo el desperdicio de calor y optimizando el consumo eléctrico de su infraestructura TI.',
    },
    enfriamiento: {
      titulo: 'Enfriamiento de',
      acento: 'alto desempeño',
      texto: 'Nuestra arquitectura de flujo de aire optimizado elimina el estrés térmico: el hardware mantiene su máxima potencia incluso en entornos de misión crítica.',
      items: td([
        ['Tecnología Quamtu', 'Refrigeración de alto estándar para un rendimiento ininterrumpido.'],
        ['Mantenimiento simplificado', 'Los gabinetes Quamtu permiten una limpieza ágil para garantizar un entorno TI impecable.'],
      ]),
    },
    configuraciones: {
      titulo: 'Configura',
      acento: 'tu equipo',
      texto: 'Todos los equipos se entregan completos, ensamblados y probados. Con un especialista eliges la configuración según el uso que le darás: así tienes el poder de decisión sobre el rendimiento de tus computadoras.',
      grupos: [
        { t: 'Procesador', d: 'Intel Core i7-14700 / 14700K\nIntel Core i9-14900 / 14900K\nIntel Core Ultra 7 265K\nIntel Core Ultra 9 285K\nAMD Ryzen 9 7900X / 9900X\nAMD Ryzen 7 9700X' },
        { t: 'Memoria', d: '16 GB DDR5-5600 MHz\n32 GB DDR5-5600 MHz\n64 GB DDR5-5600 MHz\n128 GB DDR5-4800 MHz' },
        { t: 'Refrigeración', d: 'Refrigeración líquida\nCooler' },
        { t: 'Discos sólidos', d: 'SSD de 500 GB\nSSD de 1 TB\nSSD de 2 TB\nSSD de 4 TB' },
        { t: 'Video', d: 'NVIDIA GeForce RTX de 6, 8, 12, 16 o 32 GB' },
        { t: 'Fuentes', d: '650 W, 750 W y 850 W Bronze/Gold\n1000 W y 1200 W Gold' },
      ],
    },
    destacados: { titulo: 'Equipos', acento: 'destacados' },
    pasos: {
      titulo: 'Cómo',
      acento: 'cotizar',
      items: td([
        ['Elige tu equipo', 'Revisa nuestros equipos y estaciones de trabajo con su ficha técnica.'],
        ['Solicita tu cotización', 'Escríbenos por WhatsApp o usa el cotizador: un especialista te envía precio, stock y entrega.'],
        ['Recibe tu equipo', 'Lo armamos bajo estándares rigurosos y te acompañamos con soporte post-venta.'],
      ]),
    },
    respaldo: {
      titulo: 'Respaldo y',
      acento: 'garantía',
      texto: 'Nuestra relación no termina con la entrega. Ofrecemos un ecosistema de soporte post-venta diseñado para dar tranquilidad total a los departamentos de tecnología, con tiempos de respuesta optimizados y repuestos originales.',
      casosTitulo: 'Casos de éxito',
    },
    faq: {
      preguntas: [
        { p: '¿Venden componentes sueltos?', r: 'No. Quamtu entrega equipos completos, ensamblados y probados por especialistas bajo estándares rigurosos.' },
        { p: '¿Dónde veo los precios?', r: 'Los equipos se trabajan por cotización: no publicamos precios en la web. Pide tu cotización y un especialista te envía precio final, stock y tiempo de entrega.' },
        { p: '¿Cómo hago la compra?', r: 'La compra se coordina por WhatsApp o con el cotizador: un especialista recibe tu solicitud y te guía en el pago y la entrega.' },
        { p: '¿Cotizan para empresas e instituciones?', r: 'Sí. Usa el cotizador: eliges equipos, indicas cantidades y tus datos (RUC o DNI, con factura si la necesitas) y un especialista te envía la cotización formal.' },
        { p: '¿Qué garantía y soporte tienen?', r: 'Ofrecemos soporte post-venta con tiempos de respuesta optimizados y repuestos originales. Las condiciones exactas de garantía de cada equipo te las indicamos en la cotización.' },
        { p: '¿Qué significa 80 Plus en las fuentes?', r: 'Es una certificación de eficiencia energética. Una fuente 80 Plus aprovecha mejor la electricidad, genera menos calor y reduce el consumo eléctrico de tu infraestructura.' },
        { p: '¿Dónde están ubicados?', r: 'Nuestra ubicación central es Jr. Huaraz 1841, Breña, Lima. También puedes escribirnos por WhatsApp o visitar www.quamtu.com.' },
      ],
    },
    cierre: {
      titulo: 'Consulte con nuestros',
      acento: 'especialistas',
      texto: 'Pida una cotización personalizada: le recomendamos la configuración exacta para el uso que le dará a sus equipos.',
      ubicacion: 'Jr. Huaraz 1841, Breña, Lima',
    },
  },
  lineas: {
    banner: {
      etiqueta: 'LÍNEAS TURING',
      titulo: 'Equipos completos para cada',
      acento: 'nivel de exigencia',
      texto: 'Turing para la productividad diaria y Turing WS para los profesionales más exigentes: equipos ensamblados y probados, con fuentes 80 Plus y refrigeración de alto estándar.',
    },
  },
  configuraciones: {
    banner: {
      etiqueta: 'CONFIGURACIONES PERSONALIZADAS',
      titulo: 'Usted decide el',
      acento: 'rendimiento',
      texto: 'Con nuestra capacidad de personalización, cada equipo Quamtu se configura según el uso que se le dará: procesador, memoria, almacenamiento, video, fuente y refrigeración.',
    },
  },
  empresas: {
    banner: {
      etiqueta: 'PARA EMPRESAS E INSTITUCIONES',
      titulo: 'Su socio',
      acento: 'tecnológico estratégico',
      texto: 'Integramos soluciones de alto rendimiento con respaldo experto para potenciar la competitividad y la estabilidad de su infraestructura.',
    },
  },
  equipos: {
    banner: {
      titulo: 'Equipos',
      acento: 'Quamtu',
      texto: 'Computadoras y estaciones de trabajo completas con su Nro. de Parte o Código Único de Identificación, tal como están ofertadas en Perú Compras. Sin precio en línea: cotiza con el código por WhatsApp o desde el cotizador.',
    },
  },
  cotizar: {
    banner: {
      titulo: 'Cotizador',
      acento: 'de equipos',
      texto: 'Elige los equipos, indica las cantidades y déjanos tus datos. Un especialista te enviará la cotización formal con precio final y disponibilidad.',
    },
  },
  ajustes: {
    pie: {
      titulo: '¿Necesitas ayuda para',
      acento: 'elegir?',
      texto: 'Nuestros especialistas te asesoran con datos técnicos, no comerciales.',
      direccion: 'Jr. Huaraz 1841, Breña, Lima, Perú',
    },
  },
};

export type CmsContenido = typeof CMS_DEFAULTS;
export type PaginaCms = keyof CmsContenido;
export const PAGINAS_CMS = Object.keys(CMS_DEFAULTS) as PaginaCms[];

const API_URL = process.env.HUB_API_URL ?? 'http://localhost:3001';
const esObjeto = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Mezcla una sección guardada sobre su default: solo campos conocidos y del mismo tipo (texto con texto, lista con lista). */
function mezclar<T extends Record<string, unknown>>(base: T, guardado: unknown): T {
  if (!esObjeto(guardado)) return base;
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(base)) {
    const g = guardado[k];
    if (typeof v === 'string' && typeof g === 'string') out[k] = g;
    else if (Array.isArray(v) && Array.isArray(g)) out[k] = g;
  }
  return out as T;
}

/** Defaults + lo guardado en el dashboard para una página (cada sección por separado). */
export const getPagina = cache(async <K extends PaginaCms>(pagina: K): Promise<CmsContenido[K]> => {
  const defaults = CMS_DEFAULTS[pagina];
  const marca = process.env.HUB_MARCA_ID;
  if (!marca) return defaults;
  try {
    const res = await fetch(`${API_URL}/public/contenido/${pagina}?marcaId=${encodeURIComponent(marca)}`, { cache: 'no-store', signal: AbortSignal.timeout(3000) });
    if (!res.ok) return defaults;
    const guardado = ((await res.json())?.data ?? {}) as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const [seccion, base] of Object.entries(defaults)) out[seccion] = mezclar(base as Record<string, unknown>, guardado[seccion]);
    return out as CmsContenido[K];
  } catch {
    return defaults;
  }
});

/** Lista de opciones escrita una por línea en el dashboard. */
export const lineas = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean);
