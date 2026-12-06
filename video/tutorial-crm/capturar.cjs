// Capturas del CRM para el video tutorial: CRM local (3010) + API simulada (3001) con datos de ejemplo. 1600×900 a escala 1,2 = 1920×1080.
// Uso: node capturar.cjs <ruta-a-puppeteer>
const puppeteer = require(process.argv[2]);
const path = require('path');
const OUT = path.join(__dirname, 'assets', 'capturas');
const BASE = 'http://localhost:3010';
const RUTAS = ['/', '/inicio/', '/empresas/', '/oportunidades/', '/embudo/', '/agenda/', '/chat/', '/reportes/', '/perfil/', '/recursos/', '/cotizaciones/', '/folletos/'];
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  require('fs').mkdirSync(OUT, { recursive: true });
  const browser = await puppeteer.launch({ headless: true, defaultViewport: { width: 1600, height: 900, deviceScaleFactor: 1.2 } });
  const page = await browser.newPage();
  const foto = async (nombre) => { await espera(900); await page.screenshot({ path: path.join(OUT, `${nombre}.png`) }); console.log('ok', nombre); };
  const ir = async (ruta) => { await page.goto(BASE + ruta, { waitUntil: 'networkidle0' }); await page.addStyleTag({ content: 'nextjs-portal{display:none!important}' }); await espera(600); };

  await ir('/ingresar/');
  await foto('01-ingresar');
  await page.evaluate((rutas) => {
    localStorage.setItem('crm:auth:access', 'demo'); localStorage.setItem('crm:auth:refresh', 'demo');
    localStorage.setItem('crm:auth:user', JSON.stringify({ id: 'u1', email: 'lucia.ramos@ejemplo.pe', nombre: 'Lucía Ramos' }));
    localStorage.setItem('crm:bienvenida', '1');
    for (const r of rutas) { localStorage.setItem(`crm:tutorial:${r}`, '1'); localStorage.setItem(`crm:tutorial:${r.replace(/\/$/, '')}`, '1'); }
    indexedDB.databases?.().then((dbs) => dbs.forEach((d) => indexedDB.deleteDatabase(d.name)));
  }, RUTAS);

  await ir('/inicio/'); await foto('02-inicio');
  await ir('/empresas/'); await foto('03-empresas');
  // Nueva empresa: vacío y luego con el RUC que se completa solo.
  const boton = async (texto) => { const [b] = await page.$$(`xpath/.//button[contains(normalize-space(.), "${texto}")]`); if (!b) throw new Error('sin botón ' + texto); await b.click(); await espera(500); };
  await boton('Nueva empresa'); await foto('04-empresa-nueva');
  await page.type('input[placeholder="RUC (11 dígitos) o DNI (8)"]', '20612345678', { delay: 60 });
  await espera(1800); await foto('05-empresa-ruc');
  await ir('/oportunidades/'); await foto('06-oportunidades');
  await ir('/oportunidades/?id=o1&marca=m1'); await foto('07-ficha');
  await page.evaluate(() => { const h = [...document.querySelectorAll('body *')].find((e) => e.children.length === 0 && e.textContent.trim() === 'Registrar actividad'); h?.scrollIntoView({ block: 'center' }); });
  await foto('07b-actividades');
  await ir('/embudo/'); await foto('08-embudo');
  await ir('/agenda/'); await foto('09-agenda');
  await boton('Ver en mi calendario'); await foto('10-calendario');
  await ir('/chat/?id=ch1&marca=m1'); await foto('11-chat');
  await ir('/reportes/'); await foto('12-reportes');
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
