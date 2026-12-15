# Despliegue en cPanel (Node.js) — FPTecnologi HUB

Guía para publicar el sistema en un hosting con **cPanel → "Setup Node.js App"** (Phusion Passenger).
Repositorios: **HUB** (API + dashboard + web, `FP-Tecnologi/FPTecnologi-HUB`) y, solo para la web pública, <https://github.com/FP-Tecnologi/fptecnologi-web> (su raíz es la app; al crear la app en cPanel el *Application root* es la carpeta clonada). Las rutas `fptecnologi-web/apps/...` de esta guía corresponden al HUB clonado (`FPTecnologi-HUB/apps/...`).

## 0. Resumen para desplegar en dominios temporales (pruebas)

Orden obligatorio, uno por uno: **1) API → 2) Dashboard → 3) Web pública** (cada una necesita la URL de la anterior).
Los tres salen del mismo repo público `FP-Tecnologi/FPTecnologi-HUB` (carpetas `apps/api`, `apps/admin`, `apps/web-fptecnologi`).

| App | Carpeta | Compilación | Inicio | Variables clave |
| --- | --- | --- | --- | --- |
| API | `apps/api` | `npm ci --include=dev && npx prisma generate && npm run build` | `node app.cjs` | `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `WEB_ORIGIN` (= URL del dashboard), `PUBLIC_API_URL` (= URL de la API), `UPLOADS_DIR`, `SWAGGER_USER`, `SWAGGER_PASSWORD`, correo |
| Dashboard | `apps/admin` | `npm ci && npm run build` | `node server.cjs` | `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WEB_PUBLICA_URL` y `NEXT_PUBLIC_WEB_FIMAV_URL` (web de Fimav, para su CMS) (**antes** de compilar) |
| Web | `apps/web-fptecnologi` | `npm ci && npm run build` | `node server.cjs` | `HUB_API_URL`, `HUB_MARCA_ID`, `GROQ_API_KEY`, `SITE_URL`, `NOINDEX=1`, `DASHBOARD_ORIGIN` (= URL del dashboard) |

Con dominios distintos entre sí (no subdominios de uno solo), «confiar en este dispositivo» del 2FA no persiste: se pedirá el código en cada ingreso. En pruebas es normal.

## 1. Qué se despliega

El proyecto son **tres aplicaciones Node.js independientes** (cada una con su `package.json`, sin workspaces) y una
base de datos externa (Supabase / PostgreSQL):

| App | Carpeta | Qué es | Dominio sugerido | Archivo de inicio |
| --- | --- | --- | --- | --- |
| API | `apps/api` | NestJS: todo el negocio, usuarios, pedidos, landings, uploads | `api.tudominio.com` | `app.cjs` |
| Dashboard | `apps/admin` | Next.js: panel de administración | `panel.tudominio.com` | `server.cjs` |
| Web pública | `apps/web-fptecnologi` | Next.js: sitio, tienda, blog, landings (`/l/<url>`) | `www.tudominio.com` | `server.cjs` |

La **web pública y el dashboard hablan con la API**; la API habla con la base de datos. Las tres apps van por HTTPS
(Let's Encrypt/AutoSSL de cPanel).

**Requisitos del hosting:** cPanel con *Setup Node.js App*, **Node 22 o superior** (mínimo 20.9), acceso a Terminal/SSH,
al menos ~1.5 GB de RAM disponible para compilar Next.js (si no alcanza, ver §8) y poder crear subdominios.

### Subdominios ahora, dominio principal después

Es una buena estrategia: publica las tres apps en subdominios del **mismo dominio** (por ejemplo `api.`, `panel.` y `test.` o `beta.tudominio.com`) y,
cuando todo esté probado, mueve la web pública al dominio principal (`www.tudominio.com`). Qué cuidar:

- **Ahora (web de pruebas en subdominio):** pon `NOINDEX=1` en la web pública para que Google no indexe la copia y compita con tu sitio actual, y
  `SITE_URL` con la URL del subdominio. Mantén API y panel en subdominios del mismo dominio: así funciona "confiar en este dispositivo" del 2FA.
- **Al pasar al dominio principal:** (1) crea la app Node.js de la web pública en `www.tudominio.com` (o cambia su URL en *Setup Node.js App*);
  (2) pon `NOINDEX=0` y `SITE_URL=https://www.tudominio.com`; (3) en el **panel** cambia `NEXT_PUBLIC_WEB_PUBLICA_URL` y **vuelve a compilar**
  (`npm run build`); (4) la API y el panel no cambian de lugar, y `HUB_API_URL`/`HUB_MARCA_ID` de la web siguen igual; (5) si usas login con Google,
  actualiza el *callback* en la consola de Google; (6) redirige el subdominio de pruebas al principal (cPanel → Redirecciones) y envía el sitemap
  (`/sitemap.xml`) a Google Search Console.
- Qué se pierde al mover la web: solo las sesiones de **Mi cuenta** de los clientes (la cookie es por dominio): vuelven a entrar con su código.
- Los enlaces ya enviados (invitaciones, avisos al equipo) usan el dominio del **panel**, que no cambia; los de landings sí cambian de host
  (`/l/<url>` en el dominio nuevo).

## 2. Variables de entorno

Se cargan en cPanel (cada app tiene su sección *Environment variables*) o en un `.env` dentro de la carpeta de la app
(el `.env` **nunca** se sube a git). Genera secretos largos con `openssl rand -hex 32`.

### API (`apps/api`)
| Variable | Valor / para qué |
| --- | --- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Cadena de Supabase. En runtime el *transaction pooler* (puerto 6543, termina en `?pgbouncer=true`); para migraciones el puerto 5432 |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Dos secretos distintos y largos |
| `WEB_ORIGIN` | URL **del dashboard** (`https://panel.tudominio.com`): CORS y enlaces de invitaciones/avisos |
| `PUBLIC_API_URL` | URL de esta API (`https://api.tudominio.com`): enlaces de las imágenes subidas |
| `UPLOADS_DIR` | Ruta **absoluta fuera de la app** donde guardar imágenes, p. ej. `/home/USUARIO/uploads-fptecnologi` (así no se pierden al desplegar). Las públicas además se copian en la base (tabla `ArchivoSubido`); las privadas no |
| `UPLOADS_PRIVADO_DIR` | Ruta **absoluta fuera de la app y de `UPLOADS_DIR`** para recursos de socios y evidencias de tickets, p. ej. `/home/USUARIO/uploads-privado-fptecnologi`. Sin ella se borran al desplegar (la API lo avisa al arrancar). Comprueba una vez: sube un archivo, vuelve a desplegar y descárgalo; haz copias de seguridad de esa carpeta (no está en git ni en la base) |
| `MAIL_DRIVER`, `MAIL_FROM_EMAIL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | Correo saliente (invitaciones, códigos 2FA, cotizaciones, avisos). O `RESEND_API_KEY` + `MAIL_DRIVER=resend` |
| `SWAGGER_USER`, `SWAGGER_PASSWORD` | Obligatorias en producción (protegen `/docs`) |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` | Solo si usas login con Google (`https://api.tudominio.com/auth/google/callback`) |
| `PORT` | Lo pone Passenger; no la definas |

### Dashboard (`apps/admin`) — **se leen al compilar** (`npm run build`)
| Variable | Valor |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | `https://api.tudominio.com` |
| `NEXT_PUBLIC_WEB_PUBLICA_URL` | `https://www.tudominio.com` |

> Las variables `NEXT_PUBLIC_*` se incrustan en el build: si las cambias, **vuelve a compilar**.

### Web pública (`apps/web-fptecnologi`)
| Variable | Valor |
| --- | --- |
| `HUB_API_URL` | `https://api.tudominio.com` |
| `HUB_MARCA_ID` | Id de la marca FPTecnologi: abre `https://api.tudominio.com/public/marcas` y copia su `id` |
| `GROQ_API_KEY` | Clave del asistente de IA (<https://console.groq.com/keys>) |
| `SITE_URL` | `https://www.tudominio.com` (sitemap, canonical, Open Graph) |
| `NOINDEX` | `1` mientras sea un sitio de pruebas en subdominio (no indexar); `0` o vacío en el dominio principal |
| `LEADS_SUPABASE_URL`, `LEADS_SUPABASE_ANON_KEY` | Copia de contactos al sistema `centralizacion-leads` (opcional; sin ellas el contacto responde 503) |

## 3. Subir el código

Con acceso SSH (lo más cómodo):

```bash
cd ~
git clone https://github.com/FP-Tecnologi/fptecnologi-web.git
```

Sin SSH: en cPanel → **Git™ Version Control → Create** con esa URL (repositorio público, no pide credenciales) y
luego *Update from Remote* cuando haya cambios. También sirve subir un `.zip` y descomprimirlo con el *Administrador de archivos*
(sin `node_modules`).

## 4. Crear y arrancar cada app

Repite para las tres (cPanel → **Setup Node.js App → Create Application**):

1. **Node.js version:** 22 · **Application mode:** Production.
2. **Application root:** `fptecnologi-web/apps/api` (o `…/apps/admin`, `…/apps/web-fptecnologi`).
3. **Application URL:** el subdominio de la tabla (créalo antes en *Dominios → Subdominios*).
4. **Application startup file:** `app.cjs` para la API; `server.cjs` para las dos webs.
5. Agrega las variables de entorno de la sección 2 y pulsa **Create**.
6. Copia el comando *"Enter to the virtual environment"* que muestra cPanel (empieza con `source /home/USUARIO/nodevenv/...`),
   ábrelo en la Terminal y ejecuta:

**API**
```bash
cd ~/fptecnologi-web/apps/api
source /home/USUARIO/nodevenv/fptecnologi-web/apps/api/22/bin/activate   # el comando exacto lo da cPanel
npm ci
npx prisma generate        # genera el cliente de base de datos (necesario antes de compilar)
npm run build              # crea la carpeta dist/
```

**Dashboard y web pública** (cada una en su carpeta)
```bash
cd ~/fptecnologi-web/apps/admin            # y luego apps/web-fptecnologi
source …/bin/activate
npm ci
npm run build                            # lee las variables NEXT_PUBLIC_* (dashboard)
```

7. En *Setup Node.js App* pulsa **Restart** en cada una. Prueba:
   - `https://api.tudominio.com/health` → `{"success":true,…"status":"ok"}`
   - `https://panel.tudominio.com` → pantalla de inicio de sesión
   - `https://www.tudominio.com` → la web

## 5. Base de datos

La base ya vive en Supabase y las migraciones están en `apps/api/prisma/migrations`. Para una base **nueva**:

```bash
cd apps/api
# usar la conexión del puerto 5432 (session pooler), no la 6543: la 6543 deja colgado `prisma migrate`
DATABASE_URL="postgresql://…:5432/postgres" npx prisma migrate deploy
```

Si `migrate deploy` se cuelga, aplica cada `migration.sql` con `npx tsx prisma/run-sql.ts prisma/migrations/<carpeta>/migration.sql`
y márcala con `npx prisma migrate resolve --applied <carpeta>`.

**Primer administrador:** crea el usuario desde la base o con un script `seed`, asígnale el rol `admin` en la marca
(tabla `UsuarioMarcaRol`) y entra al dashboard. Desde ahí se invita al resto del equipo (§7).

## 6. Actualizar después de cambios

```bash
cd ~/fptecnologi-web && git pull
cd apps/api && npm ci && npx prisma generate && npm run build && touch tmp/restart.txt
cd ../admin && npm ci && npm run build && touch tmp/restart.txt
cd ../web-fptecnologi && npm ci && npm run build && touch tmp/restart.txt
```

(`touch tmp/restart.txt` reinicia Passenger; también sirve el botón *Restart* de cPanel.) Si el cambio incluye una migración nueva,
aplícala antes de reiniciar la API (§5).

## 7. Usuarios e invitaciones

- **Invitar a alguien:** dashboard → **Configuración → Usuarios y equipo → Invitar miembro** → correo + rol. La persona recibe un
  correo con un enlace (vence en 7 días); al abrirlo crea su nombre y contraseña y queda con ese rol en la marca. Si ya tenía cuenta,
  solo se le suma la marca. Desde la pestaña *Invitaciones* se puede **reenviar** o **revocar**.
- **Requisitos para que funcione:** el correo saliente configurado (§2: `SMTP_*` o Resend) y `WEB_ORIGIN` apuntando al dashboard,
  porque el enlace es `WEB_ORIGIN/auth/invitacion?token=…`. Si el correo no sale, la invitación queda creada pero nadie la recibe.
- **Gestionar:** en *Equipo* se cambia el rol, se activa/desactiva la cuenta, se quita de la marca o se restablece su 2FA.
- **Segundo factor:** cada persona entra con contraseña + código por correo. En *Ajustes* puede activar una app autenticadora
  (Google Authenticator/Authy); en el login siempre puede pedir el código por correo como alternativa.
- **Roles:** admin, ventas, comercial, marketing, asesores, soporte, logistica, finanzas, direccion (y `cliente` para compradores).
  El menú del dashboard solo muestra a cada rol los módulos que le corresponden.
- **Cuentas de prueba:** `npx tsx prisma/seeds/usuarios-prueba.ts` crea una cuenta por rol (`dev+prueba-<rol>@…`; las contraseñas quedan en
  `docs/credenciales-prueba.md`, que no se sube a git). **Bórralas antes de abrir al público:** `… --borrar`.

## 8. Problemas frecuentes

| Síntoma | Causa y arreglo |
| --- | --- |
| La app arranca y se cae / "Faltan variables de entorno" | Falta `DATABASE_URL`, `JWT_*` o (en producción) `SWAGGER_*`; revisa los valores y que no empiecen con `change-me` |
| `npm run build` termina con "Killed" | Sin memoria: compila en tu PC (`npm ci && npm run build`) y sube la carpeta `.next` (y `dist` para la API) por el *Administrador de archivos*; en el servidor solo `npm ci --omit=dev` |
| El dashboard dice "Failed to fetch" / CORS | `WEB_ORIGIN` de la API no es exactamente la URL del dashboard (con `https://` y sin `/` al final) |
| El dashboard llama a `localhost:3001` | `NEXT_PUBLIC_API_URL` no estaba definida al compilar: define y vuelve a `npm run build` |
| Las imágenes subidas no se ven | `PUBLIC_API_URL` mal puesta, o `UPLOADS_DIR` sin permisos de escritura |
| El formulario de contacto devuelve 503 | Faltan `LEADS_SUPABASE_URL` / `LEADS_SUPABASE_ANON_KEY` |
| El chat de IA no responde | Falta `GROQ_API_KEY` en la web pública |
| El chat dice "Estoy atendiendo muchas consultas" | Groq devolvió 429: el plan gratis tiene un tope de tokens por minuto para toda la cuenta. Opcional `GROQ_MODEL_RESERVA` (otro modelo de Groq, con su propio cupo) o subir de plan en console.groq.com |
| El log muestra `> next start` y `Local: http://localhost:3000` (en vez de `Web pública escuchando en el puerto …`) y se reinicia una y otra vez, con `Killed` | La app se está levantando con `npm start` (botón *Run JS script → start* o un startup file distinto) y no con `server.cjs`: Passenger no la ve escuchar en su puerto, la da por caída, la mata y la vuelve a lanzar. En *Setup Node.js App* pon **Application startup file: `server.cjs`**, no uses *Run JS script* para arrancarla y pulsa *Restart* |
| El log de la web muestra `Killed` con la app ya en marcha | El hosting mató el proceso por memoria. Prueba `NEXT_IMAGENES_SIN_OPTIMIZAR=1` (las fotos se sirven sin redimensionar en el servidor) y `NODE_OPTIONS=--max-old-space-size=512` en las variables de la app; si sigue, sube el plan de memoria |
| El log muestra `Could not find a production build in the '.next' directory` | La app arrancó sin compilar (o el build se cortó por memoria y no dejó `.next`). Vuelve a desplegar y revisa que `npm run build` termine; si dice `Killed`, ver la fila de arriba sobre el build |
| Error 500 al abrir la tienda o el blog | `HUB_API_URL` / `HUB_MARCA_ID` incorrectos en la web pública |
| No llegan correos (invitaciones, códigos) | Revisa `SMTP_*` / `MAIL_FROM_EMAIL`; en cPanel el remitente debe ser una cuenta del propio dominio |

## 9. Seguridad antes de publicar

- No subas `.env` ni credenciales a git (el repositorio es público). Los `*.example` solo llevan valores de ejemplo.
- Secretos JWT largos y distintos a los de desarrollo; contraseña de `SWAGGER_*` fuerte.
- Elimina las cuentas de prueba (§7) y activa **Dependabot alerts**, **secret scanning** y la protección de la rama `main` en GitHub.
- **Cabeceras de seguridad** (en `next.config.mjs` de cada app): el dashboard no se puede mostrar dentro de otra web (`X-Frame-Options: DENY`); cada web solo dentro de sí misma y del dashboard (`frame-ancestors`, tomado de `DASHBOARD_ORIGIN`; por defecto `https://admin.fptecnologi.com` y `http://localhost:3000`). Si el dashboard cambia de dirección, pon la nueva en `DASHBOARD_ORIGIN` de cada web (varias separadas por coma) o la vista previa del editor quedará en blanco.
- Revisa dependencias con `npm audit` dentro de cada app antes de publicar; Next.js debe ser **16.4.1 o superior** (las 16.0.0–16.4.0 tienen una vulnerabilidad crítica de ejecución remota de código en la optimización de imágenes).
- Haz copias de seguridad de la carpeta `UPLOADS_DIR` (las imágenes subidas no están en git ni en la base de datos).

## Nota Hostinger (App web de Node.js desde GitHub)

- Las tres apps tienen un `prebuild` que instala las herramientas de desarrollo antes de compilar: Hostinger instala con `NODE_ENV=production` y sin ellas el build falla (`prisma`/`tsc` no encontrados).
- **API**: preajuste NestJS, raíz `apps/api`, compilación `npm run build`, salida `dist`, **archivo de entrada `main.cjs`** (lo genera el build; arranca la API ESM). **Dashboard** (`apps/admin`) y **web** (`apps/web-fptecnologi`): preajuste Next.js, `npm run build`; las variables `NEXT_PUBLIC_*` van **antes** del primer build.
- Cada app tiene su `.env.example` con las variables necesarias.
- **Hostinger y el compilador de Next**: su Linux es antiguo (glibc 2.28) y no carga el compilador nativo de Next 16 (pide 2.29): usa el de WASM, que no lee `next.config.ts` ni compila con Turbopack. Por eso `next.config` es `.mjs` y el build es `next build --webpack` (el `dev` sigue con Turbopack). Probado con `NEXT_TEST_WASM=1`.
- La API usa OpenSSL 1.1 en ese servidor: el motor de Prisma se genera para 1.1 y 3.0 y se copia a `dist/generated/prisma`.

## Web de Fimav Perú (`apps/fimav-web`)

Repo espejo **privado** `FP-Tecnologi/fimav-peru` (su raíz es la app). Al ser privado, cPanel → *Git Version Control* necesita una
**deploy key**: en cPanel → *SSH Access → Manage SSH Keys* genera una clave, cópiala en GitHub → `fimav-peru` → *Settings → Deploy keys*
(solo lectura) y clona con `git@github.com:FP-Tecnologi/fimav-peru.git`. Sin SSH: compila en tu PC y sube un `.zip` sin `node_modules`.

| Campo | Valor |
| --- | --- |
| Application root | carpeta clonada (p. ej. `fimav-peru`) |
| Startup file | `server.cjs` |
| Compilación | `npm ci && npm run build` (el `prebuild` instala las devDependencies) |
| Variables | `HUB_API_URL` (URL de la API desplegada), `HUB_MARCA_ID` (id de la marca `fimavperu` en `/public/marcas`), `DASHBOARD_ORIGIN` (URL del dashboard: el CMS lee de aquí los textos actuales) |

Sin `HUB_MARCA_ID` el sitio funciona con los textos por defecto, pero cotizador, contacto y libro de reclamaciones responden 503 (muestran WhatsApp/correo) y lo editado en Administrador → Web Fimav no se ve.

**CMS**: todo el contenido se edita en el dashboard → marca **Fimav Perú** → *Web Fimav* (Inicio, Nosotros, Catálogo, Perú Compras, Contacto, Cotizar, Ajustes del sitio, Textos legales). La web pública es **https://fimavperu.com** y el dashboard **https://admin.fptecnologi.com**: son los valores por defecto, así que el editor funciona sin variables. `NEXT_PUBLIC_WEB_FIMAV_URL` (dashboard, al compilar) y `DASHBOARD_ORIGIN` (web, varios separados por coma) solo hacen falta si alguno cambia de dirección. Si el editor dice que no puede leer la web, revisa que el servidor de Fimav tenga la última versión (ruta `/api/cms/inicio`).
fimavperu.com hoy es WordPress: publica primero en un subdominio (p. ej. `nuevo.fimavperu.com`) y cambia al dominio principal al validar.

## Webs de Kelqa, Imaninki y Quamtu

Mismo esquema que Fimav (repos espejo `kelqa-web`, `imaninki-web` y `quamtu-web`; cada una en su propio hosting cPanel con *Setup Node.js App*,
`server.cjs`, `npm ci && npm run build`). Variables: `HUB_API_URL`, `HUB_MARCA_ID` (id de su marca en `/public/marcas`), `DASHBOARD_ORIGIN` y, opcional,
`CDN_URL` (ver `.env.example` de cada app). Sin `HUB_MARCA_ID` la web sale con sus textos y líneas de respaldo y los formularios responden 503.

- **Kelqa e Imaninki**: líneas de producto desde Ecommerce → Catálogo/Productos, y CMS en *Web Kelqa* / *Web Imaninki* (Inicio, Nosotros, Contacto, Catálogos PDF,
  Textos legales). Los legales son un **borrador**: no aparecen hasta activar «Publicar textos legales» (revísalos con un asesor y carga razón social, RUC y dirección
  en Admin → Marcas antes).
- **Quamtu** es una exportación estática (`out/`, sin Node): sus cambios del CMS solo se ven al recompilar y volver a subir.

## Web de Company IMC (`apps/imc-web`)

Exportación **estática** (sin Node ni API): se compila a `out/` y se sube tal cual. Repo espejo privado: `FP-Tecnologi/imc-web` (se actualiza con
`TMPDIR=/tmp bash scripts/publicar-snapshot.sh imc-web imc-web "Company IMC"`). Diseño: `apps/imc-web/DESIGN.md`.

1. En el espejo (o en el HUB, dentro de `apps/imc-web`): `npm ci && npm run build` → se genera `out/` (con `.htaccess` y `404.html`).
2. Subir **el contenido** de `out/` a la raíz pública del dominio (`public_html` de companyimc.com) por Git Version Control de cPanel, Administrador de archivos o FTP.
   No hace falta *Setup Node.js App*.
3. El `.htaccess` ya fuerza HTTPS, pone cabeceras de seguridad, comprime texto y cachea assets (1 año los de `_next`, 30 días imágenes y logos). Si el dominio final lleva `www`, ajustar la regla de redirección.
4. Sin variables de entorno. El formulario de contacto abre el correo del visitante (`mailto:ventas@companyimc.com`).

Checklist antes de publicar:
- [ ] Confirmar el **teléfono** (brochure +51 984 262 805 vs companyimc.com +51 984 268 0547) en `src/lib/datos.ts` (`EMPRESA`).
- [ ] Reemplazar la foto de Perú Compras por una propia de la sede, o mantener el **crédito CC BY-SA** visible (Wasiwatana).
- [ ] Confirmar que Company IMC puede mostrar los logos de marcas aliadas (HP, Dell, Lenovo, Microsoft, Epson, HPE, Intel, Cisco, Fortinet, Axis).
- [ ] Revisar en celular real (menú, hero, botón flotante) y con `prefers-reduced-motion`.
- [ ] Si el dominio ya tiene WordPress, respaldar antes de reemplazarlo (el sitio actual vive en `companyimc.com/index.html`).

## CRM comercial (`apps/crm`, crm.fptecnologi.com)

App de Node desplegada desde GitHub, como el dashboard (cPanel → Websites & Apps → Node.js → Git repository).

| Campo | Valor |
| --- | --- |
| Repositorio | `https://github.com/FP-Tecnologi/FPTecnologi-HUB.git`, rama `main`, ruta `apps/crm` |
| Node | 22 |
| Build / inicio / salida | `npm run build` / `npm run start` / `.next` |
| Dominio | `crm.fptecnologi.com` |
| Variables (antes de compilar) | `NEXT_PUBLIC_API_URL` (la misma del dashboard), `NEXT_PUBLIC_WEB_PUBLICA_URL=https://fptecnologi.com`, `NODE_OPTIONS=--max-old-space-size=768` |

1. En la API agrega `CRM_ORIGIN=https://crm.fptecnologi.com` y reiníciala (sin esto el navegador bloquea el login por CORS).
2. Cada cambio: subir a `main` y pulsar **Deploy** en cPanel.
3. Prueba: entra con una cuenta comercial y revisa Inicio, Material y Mis tarjetas.
4. Solo cuando funcione: compila el dashboard con `NEXT_PUBLIC_CRM_URL=https://crm.fptecnologi.com`.

## Checklist al desplegar los cambios del 2026-11-06

1. **API (Hostinger)**: actualizar el código y reiniciar. La migración `20261106120000_catalogo_lineas` ya está aplicada en Supabase (si usas otra base, aplícala con
   `npx tsx prisma/apply-migrations.ts 20261106120000_catalogo_lineas` y `npx prisma migrate resolve --applied …`, por el puerto 5432). Si el hosting no es el de la
   base actual, carga el catálogo con `npx tsx prisma/seeds/catalogo-lineas.ts --aplicar` (idempotente; sin la bandera solo simula).
2. **Dashboard**: recompilar (`NEXT_PUBLIC_API_URL` se lee al compilar). Hay pantallas nuevas (Catálogo con ficha de línea, Nosotros, Catálogos PDF y Textos legales de Kelqa/Imaninki).
3. **Cada web** (fptecnologi, fimav, kelqa, imaninki): `git pull` + `npm ci && npm run build` + reiniciar, con `HUB_API_URL` y `HUB_MARCA_ID` definidos.
   `middleware.ts` pasó a `proxy.ts` en el dashboard y en web-fptecnologi (Next 16): sin cambios de configuración.
4. **Comprobar**: abrir `/lineas/pinturas` (Kelqa/Imaninki) y `/catalogo` (Fimav); editar un texto en el dashboard y verlo en la web en menos de 30 s.
5. **Después**: puerto de la base (`:5432` + `connection_limit=5` mide ~5× menos latencia que `:6543`) y CDN solo para archivos — ver `docs/ESTADO-ACTUAL.md` (2026-11-06) y `docs/CDN-CLOUDFLARE.md`.

## Recordatorios del CRM (2026-12-03)

1. La migración `20261203120000_recordatorios` ya está aplicada en la base (2026-12-03).
2. En la API poner `RECORDATORIOS=1` (no ponerlo en desarrollo contra la base real).
3. El programador vive dentro de la API: si el hosting la duerme sin tráfico, los avisos salen cuando vuelve a haber visitas.

## Consulta de RUC y DNI del CRM (2026-12-05)

1. Crear la cuenta en https://decolecta.com/profile y copiar el token.
2. En la API poner `DECOLECTA_TOKEN=<token>`. Sin él, «Buscar en SUNAT/RENIEC» responde que la consulta no está configurada.
3. El plan gratis da 100 consultas al mes; la API guarda cada número 30 días en memoria para no gastar de más.

## Calendario de la agenda (2026-12-05)

No necesita configuración: el enlace `.ics` usa la URL pública de la API. Google Calendar solo lo lee si la API está en una dirección pública con HTTPS.

## Imaninki (imaninki.com): paquete compilado en GitHub (2026-12-14)

Ese hosting no puede instalar ni compilar (NPM Install termina en `Killed`; las apps Node nuevas fallan con código 127), así que **no** se usa «Run NPM Install» ni `build` en el servidor.

1. Cada push a `main` del espejo `imaninki-web` corre `.github/workflows/paquete.yml`, que compila en Linux, prueba el arranque y deja el paquete en la rama `deploy`.
2. cPanel (tema clásico) → Git Version Control → `imaninki-web` (rama `deploy`) → *Update from Remote*.
3. Setup Node.js App → *Restart*. Raíz `imaninki-web`, archivo de inicio `server.cjs`, Node 22, Production.
