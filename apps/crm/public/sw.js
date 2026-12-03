/* Service worker del CRM: deja las pantallas guardadas para que la app abra sin internet. Los datos NO pasan por aquí
   (la API es otro origen): la copia local de los datos está en src/lib/offline.ts. Sube VERSION para forzar limpieza. */
const VERSION = 'v2';
const CACHE = `crm-${VERSION}`;
const OFFLINE_URL = '/offline.html';
const PANTALLAS = ['/inicio/', '/embudo/', '/oportunidades/', '/empresas/', '/agenda/', '/reportes/', '/cotizaciones/', '/presupuestos/', '/recursos/', '/presentaciones/', '/folletos/', '/tarjetas/', '/perfil/', '/ingresar/'];
const FIJOS = [OFFLINE_URL, '/manifest.webmanifest', '/pwa/icon-192.png', '/pwa/icon-512.png', '/logo-fptecnologi.svg', '/logo-fptecnologi-icon.svg', '/favicon.svg'];

/** Guarda cada pantalla y los archivos de código que su HTML menciona, aunque todavía no se haya visitado. */
async function guardarPantallas(cache) {
  const archivos = new Set();
  await Promise.all(PANTALLAS.map(async (ruta) => {
    try {
      const res = await fetch(ruta, { cache: 'no-cache' });
      if (!res.ok || res.redirected) return;
      const html = await res.clone().text();
      for (const m of html.matchAll(/\/_next\/static\/[^"'\\\s<>]+?\.(?:js|css)/g)) archivos.add(m[0]);
      await cache.put(ruta, res);
    } catch { /* se guardará al visitarla */ }
  }));
  await Promise.all([...archivos].map((a) => cache.add(a).catch(() => {})));
}

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => { await c.addAll(FIJOS); await guardarPantallas(c); }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('crm-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;

  // Código y archivos con nombre único o fijos: primero la copia.
  if (url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/pwa/') || /\.(?:svg|png|ico|woff2?)$/.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(req, copia)); }
      return res;
    })));
    return;
  }
  // Pantallas: primero la red; sin internet, la última copia (sin mirar ?id=…).
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req)
      .then((res) => {
        if (res.ok && !res.redirected) { const copia = res.clone(); caches.open(CACHE).then((c) => c.put(url.pathname, copia)); }
        return res;
      })
      .catch(async () => (await caches.match(url.pathname, { ignoreSearch: true })) || caches.match(OFFLINE_URL)));
  }
});
