// Capturas del CRM para el video tutorial: CRM local (3010) + API simulada (3001) con datos de ejemplo. 1600×900 a escala 1,2 = 1920×1080.
// Además de cada PNG guarda en assets/capturas/focos.json el recuadro [x, y, ancho, alto] (en px del video) de lo que el guion resalta.
// Uso: node capturar.cjs <ruta-a-puppeteer>
const puppeteer = require(process.argv[2]);
const fs = require('fs');
const path = require('path');
const OUT = path.join(__dirname, 'assets', 'capturas');
const BASE = 'http://localhost:3010';
const ESCALA = 1.2;
const RUTAS = ['/', '/inicio/', '/empresas/', '/oportunidades/', '/embudo/', '/agenda/', '/chat/', '/reportes/', '/perfil/', '/recursos/', '/cotizaciones/', '/folletos/',
  '/presupuestos/', '/landings/', '/mailing/', '/presentaciones/', '/tarjetas/'];
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const focos = {};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1600, height: 900, deviceScaleFactor: ESCALA } });
  const page = await browser.newPage();
  const foto = async (nombre) => { await espera(900); await page.screenshot({ path: path.join(OUT, `${nombre}.png`) }); console.log('ok', nombre); };
  const ir = async (ruta) => { await page.goto(BASE + ruta, { waitUntil: 'networkidle0' }); await page.addStyleTag({ content: 'nextjs-portal{display:none!important}' }); await espera(600); };
  /** Recuadro de un elemento: por selector CSS o por su texto visible; `sube` lo amplía al contenedor más cercano que cumpla ese selector. */
  const caja = async (nombre, { sel, texto, sube }) => {
    const r = await page.evaluate((sel, texto, sube) => {
      const vis = (e) => e.getClientRects().length > 0;
      let el = sel ? [...document.querySelectorAll(sel)].find(vis)
        : [...document.querySelectorAll('body *')].find((e) => vis(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === texto))
          ?? [...document.querySelectorAll('body *')].find((e) => vis(e) && e.children.length === 0 && e.textContent.trim().startsWith(texto));
      if (el && sube) el = el.closest(sube) ?? el;
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return [b.left, b.top, b.width, b.height];
    }, sel ?? null, texto ?? null, sube ?? null);
    if (!r) throw new Error(`sin foco ${nombre}`);
    focos[nombre] = r.map((v) => Math.round(v * ESCALA));
  };
  const boton = async (texto) => { const [b] = await page.$$(`xpath/.//button[contains(normalize-space(.), "${texto}")]`); if (!b) throw new Error('sin botón ' + texto); await b.click(); await espera(500); };

  await ir('/ingresar/');
  await caja('login', { sel: 'form' });
  await caja('olvido', { texto: '¿Olvidaste tu contraseña?' });
  await foto('01-ingresar');
  await page.evaluate((rutas) => {
    localStorage.setItem('crm:auth:access', 'demo'); localStorage.setItem('crm:auth:refresh', 'demo');
    localStorage.setItem('crm:auth:user', JSON.stringify({ id: 'u1', email: 'lucia.ramos@ejemplo.pe', nombre: 'Lucía Ramos' }));
    localStorage.setItem('crm:bienvenida', '1');
    for (const r of rutas) { localStorage.setItem(`crm:tutorial:${r}`, '1'); localStorage.setItem(`crm:tutorial:${r.replace(/\/$/, '')}`, '1'); }
    indexedDB.databases?.().then((dbs) => dbs.forEach((d) => indexedDB.deleteDatabase(d.name)));
  }, RUTAS);

  await ir('/inicio/');
  await caja('seguimiento', { texto: 'Seguimiento', sube: 'section' });
  await caja('metas', { texto: 'Mi meta', sube: 'section' });
  await caja('menu', { sel: '.ax-sidebar, aside, nav' });
  await caja('tutorial', { sel: '[data-tutorial="abrir"]' });
  await caja('botones-ayuda', { texto: 'Video', sube: 'header' });
  await caja('campana', { sel: '.ax-notif__trigger' });
  await caja('tema', { sel: '.ax-theme-toggle' });
  await foto('02-inicio');

  await ir('/empresas/');
  await caja('nueva-empresa', { texto: 'Nueva empresa', sube: 'button' });
  await foto('03-empresas');
  await boton('Nueva empresa');
  await caja('campo-ruc', { sel: 'input[placeholder="RUC (11 dígitos) o DNI (8)"]' });
  await foto('04-empresa-nueva');
  await page.type('input[placeholder="RUC (11 dígitos) o DNI (8)"]', '20612345678', { delay: 60 });
  await espera(1800);
  await caja('form-empresa', { sel: '[role="dialog"] form, form' });
  await foto('05-empresa-ruc');

  await ir('/oportunidades/');
  await caja('lista-oportunidades', { sel: 'table', sube: '.ax-card, section' });
  await caja('nueva-oportunidad', { texto: 'Nueva oportunidad', sube: 'button' });
  await foto('06-oportunidades');
  await ir('/oportunidades/?id=o1&marca=m1');
  await caja('ficha-cabecera', { texto: '40 laptops para el laboratorio', sube: 'section, .ax-card' });
  await caja('etapas', { texto: 'Negociación', sube: '[role="tablist"], [role="group"], div' });
  await caja('datos-oportunidad', { texto: 'Datos de la oportunidad', sube: 'section, .ax-card' });
  await foto('07-ficha');
  await page.evaluate(() => { const h = [...document.querySelectorAll('body *')].find((e) => e.children.length === 0 && e.textContent.trim() === 'Registrar actividad'); h?.scrollIntoView({ block: 'center' }); });
  await espera(400);
  await caja('registrar-actividad', { texto: 'Registrar actividad', sube: 'section, .ax-card' });
  await caja('historial', { texto: 'Le interesa la opción con garantía de 3 años', sube: 'li, article' });
  await foto('07b-actividades');

  await ir('/embudo/');
  await caja('columnas', { texto: 'Mi embudo', sube: 'main' });
  await foto('08-embudo');
  await ir('/agenda/');
  await caja('agenda-lista', { texto: 'Vencidas', sube: 'section, .ax-card' });
  await foto('09-agenda');
  await boton('Ver en mi calendario');
  await caja('menu-calendario', { texto: 'Google Calendar', sube: '[role="menu"], [role="dialog"], .ax-dropdown__menu, .ax-card' });
  await foto('10-calendario');
  await ir('/chat/?id=ch1&marca=m1');
  await caja('conversacion', { texto: 'Hola, necesito cotizar 15 laptops para mi empresa', sube: 'section, .ax-card' });
  await caja('retomar', { texto: 'Retomar', sube: 'button' });
  await foto('11-chat');
  await ir('/reportes/');
  await caja('kpis', { texto: 'Conversión', sube: 'section, .ax-card' });
  await foto('12-reportes');

  // Herramientas de venta
  await ir('/cotizaciones/');
  await caja('cot-tabla', { sel: 'table', sube: '.ax-card, section' });
  await caja('cot-gestionar', { texto: 'Gestionar', sube: 'button' });
  await caja('cot-estados', { texto: 'Pendiente (1)', sube: '[role="tablist"], [role="group"], div' });
  await foto('13-cotizaciones');
  await ir('/presupuestos/');
  await caja('pre-tabla', { sel: 'table', sube: '.ax-card, section' });
  await foto('14-presupuestos');
  await ir('/landings/');
  await caja('landing-tabla', { sel: 'table', sube: '.ax-card, section' });
  await caja('nueva-landing', { texto: 'Nueva landing', sube: 'button' });
  await foto('15-landings');
  await ir('/mailing/');
  await caja('mailing-plantillas', { texto: 'Nuevo mailing desde plantilla', sube: 'section, .ax-card' });
  await caja('mailing-aprobaciones', { texto: 'Aprobaciones', sube: 'section, .ax-card' });
  await foto('16-mailing');
  await ir('/recursos/');
  await caja('recursos-filtros', { texto: 'Tipo de recurso', sube: 'aside, section, .ax-card' });
  await caja('recursos-grilla', { texto: 'Presentación corporativa 2026', sube: '.ax-card, article' });
  await foto('17-recursos');
  await ir('/presentaciones/');
  await caja('pres-plantillas', { texto: 'Plantillas', sube: 'section' });
  await caja('pres-mias', { texto: 'Mis presentaciones', sube: 'section, .ax-card' });
  await foto('18-presentaciones');
  await ir('/folletos/');
  await caja('folletos-tabla', { sel: 'table', sube: '.ax-card, section' });
  await caja('nuevo-folleto', { texto: '+ Nuevo folleto', sube: 'button' });
  await foto('19-folletos');
  await ir('/tarjetas/');
  await caja('tarjeta', { texto: 'Tu tarjeta física', sube: 'section, .ax-card' });
  await caja('tarjeta-enlace', { texto: 'Tu enlace y tu QR', sube: 'section, .ax-card' });
  await foto('20-tarjeta');

  // Tu cuenta
  await ir('/perfil/');
  await caja('perfil-foto', { texto: 'Subir foto', sube: 'section, .ax-card' });
  await caja('perfil-datos', { texto: 'Nombre completo', sube: 'form, section, .ax-card' });
  await foto('21-perfil');
  await ir('/inicio/');
  await page.click('.ax-notif__trigger'); await espera(600);
  await caja('notificaciones', { sel: '.ax-notif__menu' });
  await foto('22-notificaciones');
  await page.keyboard.press('Escape');
  await page.click('.ax-theme-toggle'); await espera(700);
  await foto('23-tema-claro');
  await page.click('.ax-theme-toggle'); await espera(300);

  fs.writeFileSync(path.join(OUT, 'focos.json'), JSON.stringify(focos, null, 1));
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
