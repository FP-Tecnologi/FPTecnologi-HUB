'use client';
/*
 * FPTecnologi-HUB — CMS de la web de Quamtu (Web Quamtu → Inicio, Equipos, Cotizador y Ajustes). Mismo editor que Fimav y Kelqa (CmsEditor): secciones
 * a la izquierda, vista previa de quamtu.com a la derecha. Los valores por defecto y la forma de cada sección viven en
 * la web (apps/quamtu-web/src/lib/cms.ts); se guarda en la API con el marcaId de Quamtu. Solo con la marca Quamtu activa.
 */
import { CmsEditor, type CmsConfig, type Seccion } from './WebHomeCms';
import { PageHead } from '../../components/shell/PageHead';
import { useAuth } from '../../context/AuthContext';
import { webDeMarca } from '../../lib/webMarca';

type CampoDe = Seccion['campos'][number];
const T = (key: string, label: string): CampoDe => ({ key, label, tipo: 'text' });
const TA = (key: string, label: string): CampoDe => ({ key, label, tipo: 'textarea' });
const sec = (key: string, nombre: string, campos: CampoDe[], ancla = ''): Seccion => ({ key, nombre, ancla, campos });

const TD = (label: string, itemLabel: string, t = 'Título', d = 'Descripción'): CampoDe => ({
  key: 'items', label, tipo: 'lista-objetos', itemLabel, tituloDe: 't',
  campos: [{ key: 't', label: t, tipo: 'text' }, { key: 'd', label: d, tipo: 'textarea' }],
});
const TITULOS = [T('titulo', 'Título — inicio'), T('acento', 'Título — parte con brillo')];
const NOTA = [T('notaTitulo', 'Recuadro — título'), TA('notaTexto', 'Recuadro — texto')];
const SUB = 'Los cambios se guardan al instante, pero quamtu.com es una web estática: se ven en la web al volver a compilarla y subirla.';

const INICIO: CmsConfig = {
  pagina: 'inicio',
  titulo: 'Quamtu · Inicio',
  subtitulo: `Textos de la portada de quamtu.com (según el brochure). ${SUB} El listado de equipos y los logos de casos de éxito se cambian en el código.`,
  previewPath: '/',
  conVisible: false,
  secciones: [
    sec('hero', 'Portada', [T('etiqueta', 'Etiqueta sobre el título'), T('titulo', 'Título — inicio'), T('acento', 'Título — parte con brillo'), T('cierre', 'Título — final'), TA('texto', 'Texto')]),
    sec('organizaciones', 'El aliado tecnológico (puntos clave)', [...TITULOS, TA('texto', 'Texto'), TD('Puntos clave', 'Punto'), T('socioTitulo', 'Recuadro — título'), TA('socioTexto', 'Recuadro — texto')], 'organizaciones'),
    sec('lineas', 'Soluciones de rendimiento (líneas Turing)', [...TITULOS, {
      key: 'items', label: 'Líneas', tipo: 'lista-objetos', itemLabel: 'Línea', tituloDe: 't',
      campos: [{ key: 't', label: 'Nombre (ej. TURING WS)', tipo: 'text' }, { key: 's', label: 'Tipo (ej. Workstations)', tipo: 'text' }, { key: 'd', label: 'Descripción', tipo: 'textarea' }],
    }, ...NOTA], 'lineas'),
    sec('energia', 'Fuentes 80 Plus', [T('titulo', 'Título'), T('acento', 'Título — parte con brillo'), ...NOTA]),
    sec('enfriamiento', 'Enfriamiento', [...TITULOS, TA('texto', 'Texto'), TD('Características', 'Característica')]),
    sec('configuraciones', 'Configuraciones', [...TITULOS, TA('texto', 'Texto'), TD('Grupos', 'Grupo', 'Nombre (ej. Procesador)', 'Opciones (una por línea)')], 'configuraciones'),
    sec('destacados', 'Equipos destacados', TITULOS),
    sec('pasos', 'Cómo cotizar', [...TITULOS, TD('Pasos', 'Paso')]),
    sec('respaldo', 'Respaldo y garantía', [...TITULOS, TA('texto', 'Texto'), T('casosTitulo', 'Título de casos de éxito')], 'respaldo'),
    sec('faq', 'Preguntas frecuentes', [{
      key: 'preguntas', label: 'Preguntas', tipo: 'lista-objetos', itemLabel: 'Pregunta', tituloDe: 'p',
      campos: [{ key: 'p', label: 'Pregunta', tipo: 'text' }, { key: 'r', label: 'Respuesta', tipo: 'textarea' }],
    }], 'faq'),
    sec('cierre', 'Cierre (contacto)', [...TITULOS, TA('texto', 'Texto'), T('ubicacion', 'Ubicación central')], 'contacto'),
  ],
};

const banner = (pagina: string, nombre: string, path: string, conEtiqueta = false): CmsConfig => ({
  pagina,
  titulo: `Quamtu · ${nombre}`,
  subtitulo: `Encabezado de la página ${nombre} de quamtu.com. Sus demás secciones son las de Inicio: se editan allí y cambian en todas las páginas que las muestran. ${SUB}`,
  previewPath: path,
  conVisible: false,
  secciones: [sec('banner', 'Encabezado', [...(conEtiqueta ? [T('etiqueta', 'Etiqueta sobre el título')] : []), ...TITULOS, TA('texto', 'Texto')])],
});

const AJUSTES: CmsConfig = {
  pagina: 'ajustes',
  titulo: 'Quamtu · Ajustes del sitio',
  subtitulo: `Pie de página de quamtu.com. ${SUB}`,
  previewPath: '/equipos',
  conVisible: false,
  secciones: [sec('pie', 'Pie de página', [T('titulo', 'Franja de ayuda — título'), T('acento', 'Franja de ayuda — parte con brillo'), TA('texto', 'Franja de ayuda — texto'), T('direccion', 'Dirección')], 'pie')],
};

/** El editor solo con la marca Quamtu activa: así nada se guarda por error en otra marca. */
function SoloQuamtu({ config }: { config: CmsConfig }) {
  const { marcas, activeMarcaId, adminMode } = useAuth();
  const activa = marcas.find((m) => m.marcaId === activeMarcaId);
  if (adminMode || !activa || !/quamtu/i.test(activa.marca.nombre)) {
    return (
      <>
        <PageHead title={config.titulo} subtitle="Contenido de la web de Quamtu." />
        <div className="ax-card"><div className="ax-card__body"><p>Elige la marca <strong>Quamtu</strong> en el selector del menú para editar su web.</p></div></div>
      </>
    );
  }
  return <CmsEditor config={{ ...config, web: webDeMarca(activa.marca.nombre, activa.marca.dominioPrincipal) }} />;
}

export const QuamtuInicioCms = () => <SoloQuamtu config={INICIO} />;
export const QuamtuLineasCms = () => <SoloQuamtu config={banner('lineas', 'Líneas Turing', '/lineas-turing', true)} />;
export const QuamtuConfiguracionesCms = () => <SoloQuamtu config={banner('configuraciones', 'Configuraciones', '/configuraciones', true)} />;
export const QuamtuEmpresasCms = () => <SoloQuamtu config={banner('empresas', 'Empresas', '/empresas', true)} />;
export const QuamtuEquiposCms = () => <SoloQuamtu config={banner('equipos', 'Equipos', '/equipos')} />;
export const QuamtuCotizarCms = () => <SoloQuamtu config={banner('cotizar', 'Cotizador', '/cotizar')} />;
export const QuamtuAjustesCms = () => <SoloQuamtu config={AJUSTES} />;
