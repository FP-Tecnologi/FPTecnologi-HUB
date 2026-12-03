# Estado actual del proyecto

Documento **vivo** — a diferencia de `docs/plan-trabajo.md` y
`docs/documentacion-tecnica.md` (que son la foto original del plan, con
fechas estimadas y no se editan), este archivo se actualiza cada vez que
avanza el proyecto: qué se hizo, cuándo (fecha real), y qué cambió respecto
al plan original (se agregó, se quitó, se pospuso). Es la fuente para
entender "dónde estamos hoy" sin tener que reconstruirlo desde el git log.

**Regla para cualquier agente/sesión futura**: al cerrar un bloque de
trabajo con impacto real (no un typo), agregar una entrada en
[Bitácora](#bitácora) con fecha real y actualizar la tabla de fases de
abajo. Ver también [`AGENTS.md`](../AGENTS.md) (contexto técnico canónico,
se actualiza junto con esto cuando cambia arquitectura/convenciones).

## Tabla de fases (real vs plan)

| Fase | Plan original (`plan-trabajo.md`) | Estado real | Fecha real |
| --- | --- | --- | --- |
| 0 — Planificación y setup | 07–18 sep 2026 | En curso (falta infra externa: Cloudflare, Hostinger, Sentry, correo) | inició 2026-09-11 |
| 1 — Backend / API central | 21 sep–16 oct 2026 | Prácticamente cerrada | 2026-09-11 |
| 2 — fptecnologi.com (web pública) | 19 oct–13 nov 2026 | Avanzada — web conectada a la API (tienda, checkout, CMS, chat, tickets, socios, presupuestos); faltan páginas de la web actual (alquiler, education, compliance, partners, brochure) y redirecciones 301 | inició 2026-09-14 |
| 3 — Dashboard (núcleo) | 16 nov–11 dic 2026 | Avanzada — dashboard con módulos reales (ecommerce, presupuestos, chat, CMS, popups, tickets, socios, usuarios); Mailing sigue siendo demostración | inició 2026-09-11 |
| 4 — QA y lanzamiento fptecnologi | 14–23 dic 2026 | No iniciada | — |
| 5 — Réplica 4 marcas | 24 dic 2026–17 feb 2027 | No iniciada | — |
| 6 — Multi-marca + pulido | 18 feb–03 mar 2027 | No iniciada | — |
| 7 — QA integral y lanzamiento | 04–17 mar 2027 | No iniciada | — |

El desarrollo real arrancó más rápido de lo que el cronograma preveía
(Fase 1 ya avanzada el mismo día que se armó el repo) — las fechas del
plan original son una referencia de alcance/orden, no un techo real de
velocidad.

## Fase 0 — checklist real

- [~] Monorepo: se probó npm workspaces en la raíz (equivalente pragmático
      al pnpm+turbo del plan original, ya que el proyecto usaba npm) y se
      **revirtió el mismo día** — hoisteaba paquetes de forma inconsistente
      entre apps y rompía el arranque en runtime (`@nestjs/throttler` no
      encontraba `@nestjs/common`). Sin un paquete compartido real
      todavía, cada app queda como proyecto npm independiente; se
      reintenta cuando exista `packages/shared-types` de verdad.
- [x] Repositorio GitHub (`FP-Tecnologi/FPTecnologi-HUB`) + rama `develop`
- [ ] GitHub Actions — **delegado a GitHub Copilot** a pedido del usuario,
      no lo configura este agente
- [x] Supabase real conectado (región `us-west-2`, vía pooler Supavisor —
      la conexión directa es IPv6-only y no sirve desde redes IPv4-only) +
      schema migrado
- [ ] Cloudflare (5 dominios) — pendiente, requiere acceso a esa cuenta
- [ ] Hostinger (hosting + entornos) — pendiente, requiere acceso a esa cuenta
- [ ] Sentry — pendiente
- [ ] Resend — `mail.service.ts` ya integrado en código, pero
      `RESEND_API_KEY` en `.env` sigue siendo un valor de ejemplo hasta que
      se cree la cuenta real (el correo de OTP no se enviará hasta entonces)

## Fase 1 — checklist real

- [x] Auth: JWT + Refresh Token + OTP por correo (2FA)
- [x] Roles y permisos multi-marca (`UsuarioMarcaRol`, `MarcaRolGuard`)
- [x] Marcas y sitios
- [x] Productos, categorías, pedidos — filtrados server-side por `marcaId`
- [x] Servicio + Cotización (catálogo B2B + solicitudes) — **no estaba en
      el plan original**, se agregó porque el negocio también vende
      servicios TI por cotización, no solo ecommerce con stock
- [x] Swagger/OpenAPI en `/docs`
- [x] Tests unitarios: `AuthService`, `MarcaRolGuard` (12 tests)
- [x] Índices de base de datos en columnas `marcaId`/`usuarioId` que se
      usan en `where` (no estaban — cada query de negocio hacía sequential
      scan; se agregaron antes de que hubiera volumen real)
- [x] Rate limiting (`@nestjs/throttler`): 5 intentos/min en
      `login`/`otp/request`/`otp/verify` — el código OTP es de 6 dígitos,
      sin límite era fuerza-bruteable dentro de su ventana de expiración
- [x] `helmet` (cabeceras de seguridad HTTP)
- [x] Validación de env al boot — la app ahora rehúsa arrancar si
      `JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET`/`DATABASE_URL` quedaron con
      el valor de ejemplo o vacíos (el `.env` real tenía los tres secrets
      JWT todavía en `"change-me-..."`, el mismo texto público del repo —
      se generaron secrets reales)
- [x] **Tenant-guard a nivel Prisma** — `MarcaRolGuard` solo verifica que
      el usuario tenga acceso al `marcaId` que declara, no que la query
      que corre después lo haya usado. Se agregó una extensión de Prisma
      (`$extends`, aplicada vía Proxy en `PrismaService` para no tocar los
      12 services que ya lo usan) que tira error si una query sobre
      `Sitio`/`Categoria`/`Producto`/`Pedido`/`Servicio`/`Cotizacion`/
      `UsuarioMarcaRol` corre sin `marcaId` en el `where`/`data`.
      Verificado contra Supabase real: query con `marcaId` pasa, query sin
      `marcaId` se bloquea con error explícito. Ningún query actual viola
      la regla (todas ya incluían `marcaId`) — esto es una red de
      seguridad para código futuro, no un fix de un bug existente.
- [x] **2FA por app autenticadora (TOTP)** — método alternativo al OTP por
      correo (Google Authenticator/Authy/etc.). `POST /auth/totp/setup`
      (autenticado) genera secreto + QR; `POST /auth/totp/enable` confirma
      con un código real y activa, devolviendo 8 códigos de respaldo de un
      solo uso; `POST /auth/totp/disable` requiere un código válido (no
      alcanza con estar logueado, así un token robado no lo desactiva).
      `login` ahora responde `requiresTotp` en vez de mandar OTP por correo
      si el usuario lo tiene activado; `POST /auth/totp/verify-login` es el
      segundo paso. 9 tests nuevos con criptografía real (otplib + bcrypt,
      sin mockear). Encontré y arreglé un bug real en el camino: `otplib`
      tira excepción (no `false`) si el código no mide 6 dígitos — un
      código de respaldo (10 chars) rompía el request con 500 en vez de
      fallar limpio; ahora `safeVerifyTotp()` lo atrapa.
- [x] `/docs` (Swagger) detrás de HTTP Basic Auth cuando
      `NODE_ENV=production` (`SWAGGER_USER`/`SWAGGER_PASSWORD`) — antes
      exponía el esquema completo de la API (todas las rutas, todos los
      DTOs) sin auth a cualquiera que encontrara la URL, porque
      `SwaggerModule.setup` monta sus rutas fuera del guard stack de Nest.
      Abierto en desarrollo para no trabar el flujo local. Probado: 401
      sin credenciales / con credenciales incorrectas, 200 con las
      correctas, en `/docs` y `/docs-json`.

## Fase 3 — checklist real (arrancó antes de tiempo)

Sorpresa al revisar `apps/admin`: el login real (`AuthContext.tsx`,
`api.ts`) y el selector de marca ya estaban construidos — no quedó
registrado quién/cuándo, probablemente otra sesión trabajando en paralelo
sobre este mismo repo. Estado real hoy:

- [x] Login real (password → OTP/TOTP → tokens), refresh-on-401,
      `SignInBasic`/`TwoStepBasic` reales
- [x] Selector de marca activa + menú filtrado por rol
      (`HeaderUtils.tsx`/`Sidebar.tsx`/`manifest.ts` → `GET /usuarios/me/marcas`)
- [x] Pantalla de TOTP (`TwoStepTotp.tsx`) — agregada hoy, el backend TOTP
      existía pero no había UI
- [x] `SignInBasic` ahora bifurca `requiresOtp`/`requiresTotp` — antes
      ignoraba la respuesta y siempre mandaba al flujo de correo
- [x] `middleware.ts` — no existía, cualquier ruta era accesible sin
      sesión. Cookie liviana `ax_session` (nunca el JWT) para que el
      runtime Edge pueda redirigir
- [x] Bug real encontrado y arreglado en el backend: `issueTokens` nunca
      devolvía `usuario`, aunque el dashboard ya esperaba
      `result.usuario` — `user` quedaba `undefined` después de cualquier
      login
- [ ] `SignInCover`/`TwoStepCover`/`SignUp*`/`ResetPassword*`/
      `CreatePassword*`/`LockScreen*` — siguen siendo demo de Vireo
      (`setTimeout` fake), sin endpoint real
- [ ] CRUD real de productos/pedidos/usuarios conectado a la API —
      pendiente
- [ ] `Confiar en este dispositivo por 30 días` — hoy es solo visual
      (checkbox sin efecto, heredado de Vireo). Implementar de verdad:
      token de dispositivo 30d en cookie HttpOnly + salto de OTP en ese
      navegador + revocación al cambiar contraseña + tests

## Fase 2 — checklist real

`apps/web-fptecnologi` (Next.js 16 + React 19 + Tailwind v4, sin login,
propio `package.json`/`node_modules`, puerto 3002). Arrancó antes de lo
previsto en el cronograma — mismo patrón que Fase 1 y Fase 3.

- [x] App separada creada y registrada en `.claude/launch.json`
      (`web-fptecnologi`, puerto 3002)
- [x] 6 modelos completos de home (`/`, `/modelo-2`..`/modelo-6`): 5
      basados en las plantillas Home1-5 de la plantilla comercial Techon
      (usada solo como referencia visual, sin instalar sus dependencias)
      + 1 propuesta propia. Comparten secciones de negocio
      (`SplitPaths`, `StatsBar`, `FeaturedProducts`, `WhyChooseUs`,
      `BrandMarquee`, `PartnerSteps`, `Contact`, `Footer`) — solo difieren
      en Header/Hero/tarjetas de servicio, que es donde Techon realmente
      varía entre sus 5 Home
- [x] Contenido real relevado de fptecnologi.com en vivo (categorías,
      marcas partner, dirección, teléfonos, email, 4 productos con
      SKU/precio/descuento reales) — vive hoy en `src/lib/content.ts`,
      **no conectado a la API** todavía (pendiente, ver `AGENTS.md`)
- [x] Hero de 3 slides (Servicios/Tienda/Partners) con pestañas siempre
      visibles y nombradas (decisión de UX: se descartó un carrusel ciego)
- [x] Submenús de header con contenido real (8 slugs Servicios, 4 Tienda,
      generados desde `content.ts`) + sitemap navegable completo con
      páginas placeholder intencionales (`/servicios/[slug]`,
      `/tienda/[slug]`, `/marcas`, `/nosotros`, `/contacto`)
- [x] Carrito real: `CartContext` (Context + `localStorage`), `CartButton`
      (ícono + dropdown) en los 6 headers, página `/carrito` real
- [x] Widget de chat flotante (`ChatWidget.tsx`, global en las 6 páginas):
      glassmorfismo oscuro real (`.glass-panel`/`.glass-card` en
      `globals.css`, ADN Vireo/Aurora), look distinto por modelo
      (`chatVariants.tsx`), opciones WhatsApp real / asistente simple por
      keywords (**no es IA real conectada**, dejado explícito)
- [x] Botón "Cotizador" real (`COTIZADOR_URL` en `content.ts`) en los 6
      headers/heroes, reemplazando el antiguo "Contáctanos"
- [x] Página `/guia-estilos`: catálogo vivo (componentes reales
      embebidos, no capturas) de las 12 áreas del sistema visual —
      headers, botones (jerarquía/relleno/efectos/tonos semánticos),
      tarjetas de servicio, tarjeta de producto, tarjeta "por qué
      elegirnos", badges, acordeón FAQ, ribbons, chat, efectos/
      animaciones reutilizables, carrito (mini-carrito de header +
      tarjetas panel), comparación de productos — cada propuesta no
      aplicada está marcada explícitamente como tal, nunca mezclada con
      lo real. Pensada para que el usuario elija dirección visual antes
      de construir el resto del sitio
- [ ] Elegir 1 de los 6 modelos de home como definitivo — pendiente,
      decisión del usuario
- [ ] Conectar `content.ts` a `GET /public/productos`/`/public/servicios`
      de la API en vez de contenido hardcodeado
- [ ] Catálogo completo, fichas de producto reales, checkout real (hoy
      el carrito es solo vista previa en `localStorage`, sin pedido real
      contra la API)
- [ ] Infra (Cloudflare, Hostinger) — mismo bloqueo que Fase 0, requiere
      acceso a esas cuentas

**Notas técnicas no obvias (para no repetir el mismo bug en otra
sesión/máquina)**:
- Server Component (`app/guia-estilos/page.tsx`, sin `'use client'`) no
  puede recibir una función como children/prop desde un Client Component
  (no serializable) — pasar un `ReactNode` ya renderizado, nunca un
  render-prop.
- Importar consts/tipos planos desde un módulo con `'use client'` hacia
  un Server Component puede fallar en build/prerender sin error claro en
  desarrollo — si un valor se comparte entre un componente cliente y uno
  servidor, extraerlo a un módulo sin `'use client'` aparte (ver
  `src/components/site/chatVariants.tsx`).
- `position: relative` solo no crea un nuevo contexto de apilamiento CSS —
  hace falta un `z-index` explícito también. Un pseudo-elemento hijo con
  `z-index: -1` sin eso se escapa al contexto de apilamiento del ancestro
  posicionado más cercano en vez de quedar contenido en su propio padre.
- El glassmorfismo claro (`.glass-panel-light`) necesita un fondo con
  color/textura detrás (ej. `.brand-mesh`) para notarse — sobre blanco
  liso el contraste desaparece. El oscuro (`.glass-panel`, ~80% opaco) no
  tiene ese problema, funciona directo sobre cualquier fondo.
- La plantilla comercial Vireo (referencia de diseño para el ADN
  glass/glow) vive fuera del repo, solo en la máquina de desarrollo — ver
  nota en `VIREO-REFERENCE.md`, la ruta cambia según el perfil de
  Windows.

## Desviaciones del plan original (agregado / quitado / distinto)

- **Agregado**: módulos `Servicio`/`Cotizacion` (cotizador B2B) — ver
  arriba.
- **Distinto**: `Pedido.cliente` reutiliza el modelo `Usuario` en vez de un
  modelo `Cliente` aparte (menos duplicación, un cliente que además se
  registra como usuario no queda duplicado).
- **Distinto**: `OtpCode` es tabla propia (con expiración e historial) en
  vez de dos campos inline en `Usuario` como sugería el plan original —
  permite reintentos/expiración sin pisar el código anterior.
- **Distinto de nombres**: `apps/admin` contiene el dashboard (copia de
  Vireo), no la web pública — el plan original asumía `apps/dashboard` +
  `apps/web-fptecnologi` desde el día uno. La web pública real vive en
  `apps/web-fptecnologi` (creada en Fase 2, ver checklist arriba).
- **Quitado del alcance inmediato**: pnpm + turbo + npm workspaces (el
  plan original pedía pnpm+turbo; se probó el equivalente en npm y se
  revirtió el mismo día por romper el arranque — ver checklist de Fase 0
  arriba). Cada app es un proyecto npm independiente hasta que exista un
  paquete compartido real que justifique un workspace.

## Bitácora

### 2026-09-11
- Repo creado, conectado a `github.com/FP-Tecnologi/FPTecnologi-HUB`, commit
  inicial con API + dashboard scaffold.
- Swagger, tests de `AuthService`/`MarcaRolGuard`, `AGENTS.md` +
  `CLAUDE.md` + `.github/copilot-instructions.md` como contexto para
  cualquier agente/IA.
- `docs/documentacion-tecnica.md` y `docs/plan-trabajo.md`: conversión de
  los docx originales a markdown versionado.
- Grafo del proyecto (`graphify`) generado sobre `apps/api` + docs;
  reporte en `graphify-out/GRAPH_REPORT.md`.
- Supabase real conectado (pooler, región `us-west-2`) y migrado.
- Hardening: índices DB, rate limiting en auth/OTP, `helmet`, validación
  de env al boot, secrets JWT reales (ya no el valor de ejemplo público).
- Se probó npm workspaces en la raíz y se revirtió el mismo día (rompía el
  arranque — ver Fase 0). Reinstalado `apps/api` como proyecto npm
  independiente; boot real contra Supabase verificado (`GET /health` OK).
- Vista simplificada del grafo (`graphify-out/graph-simple.html`, 29
  nodos-comunidad en vez de 593) para lectura no técnica.
- Tenant-guard a nivel Prisma (segundo candado de aislamiento multi-marca,
  más allá de `MarcaRolGuard`) y `/docs` protegido con Basic Auth en
  producción — ver checklist de Fase 1 arriba.
- 2FA por app (TOTP) — backend completo y probado (endpoints + tests). La
  pantalla del dashboard para escanear el QR/activar 2FA todavía no existe
  (Fase 3, dashboard sin conectar a la API) — el backend ya está listo
  para cuando se construya.
- Este archivo (`ESTADO-ACTUAL.md`) creado para llevar el estado real del
  proyecto — se actualiza desde ahora en cada sesión con avance real.
- **CI/CD y seguridad del repo agregados** (PR #1, `jaimetr-ci-security-setup`,
  creado con Copilot antes de todo el hardening de arriba): GitHub Actions
  (build/lint/test), CodeQL, Dependabot, `npm audit` semanal, `SECURITY.md`.
  El review automático de Copilot en el PR marcó como faltante todo lo de
  seguridad de la API (CORS/helmet/rate limit/Swagger) — correcto en su
  momento, porque el PR se había creado *antes* de que yo lo arreglara en
  `main`. Actualicé el branch del PR con `main` (merge, sin romper nada —
  27 tests, build y lint verificados post-merge) para que quede todo junto.
  De paso encontré y arreglé un bug real de CI: `npm ci` (lo que corre en
  cada push) fallaba porque `@nestjs/throttler` declara un rango de peer
  dependency desactualizado que no incluye Nest 12 — agregado
  `apps/api/.npmrc` con `legacy-peer-deps=true`.
- Conectado el token real de Hostinger a los MCP servers (`~/.claude.json`)
  — ya estaban configurados pero sin `HOSTINGER_API_TOKEN`, por eso nunca
  conectaban. Van a estar disponibles recién en la próxima sesión (MCP se
  carga al iniciar).
- 3 conceptos de homepage para fptecnologi.com (contenido real del sitio
  actual: categorías, marcas Dell/HP/Lenovo, contacto, badges de
  confianza) — quedan los 3 para que los dueños elijan, ninguno se
  descartó.
- Dashboard: se descubrió que el login real y el selector de marca ya
  estaban construidos (no por mí, no quedó registrado quién). Cerré los
  huecos reales: pantalla de TOTP, `SignInBasic` bifurcando
  OTP/TOTP, `middleware.ts` (no existía — cualquier ruta era accesible
  sin sesión), y un bug de backend donde `issueTokens` nunca devolvía
  `usuario` pese a que el dashboard ya lo esperaba. Ver checklist de
  Fase 3 arriba.
- **Rebrand de plantilla a FPTecnologi-HUB**: `apps/admin/package.json`
  `vireo-next@1.1.0` → `fptecnologi-dashboard@0.1.0` (el terminal mostraba el
  nombre viejo en `npm run dev`), `apps/api` `backend` → `fptecnologi-api`
  (+ `package-lock.json` regenerados). Sidebar y AppBar usaban wordmark
  "VIREO" — ahora usan `/logo-fptecnologi.svg`; metadata `<title>`/
  descripción, footer (© + versión), emails/placeholders demo
  (`you@vireo.io`/`support@vireo.io`), `$schema` del nav-manifest y READMEs/
  `.env.example` actualizados. Los comentarios internos que citan a Vireo
  como origen del patrón se dejan a propósito (ver `VIREO-REFERENCE.md`).
  Build de API + Web verificado OK.
- **Emails case-insensitive**: el login comparaba el email exacto y Postgres
  distingue mayúsculas (`Dev@` ≠ `dev@`) — por eso fallaba el ingreso según
  cómo se tecleaba. Nuevo helper `normalizeEmail()` (trim + lowercase)
  aplicado en los 7 métodos de `AuthService` que buscan por email y en
  `RolesService.crearUsuarioEnMarca`; fila existente `Dev@fptecnologi.com`
  corregida a minúsculas en Supabase. 3 tests nuevos (41/41 OK).
- **Barrido total Vireo→FPTecnologi** (63 archivos, build OK): headers,
  textos y placeholders restantes; favicon nuevo (cuadro azul `#008DC5` con
  "FP"); título/meta ya estaban. Solo quedan menciones factuales
  (licencia, referencia a plantilla, nota histórica del manifest).
- **Sidebar: fuera el buscador, dentro el switch de marca**: eliminado
  `Filter menu…` + toda su lógica de filtrado; en su lugar bloque
  `Marca / Proyecto` (misma fuente que el header: `useAuth` + `x-marca-id`).
  Con 1 marca muestra etiqueta fija, con varias despliega lista con rol.
- **Menú por proyecto + Panel general**: seed de las 4 marcas restantes
  (`fimavperu`, `kelqa`, `imaninki`, `quamtu`, vacías, sin sitios todavía)
  + admin de Jaime en todas → el switch ya muestra las 5 y al cambiar va a
  `/`. Manifest con secciones GENERAL (Panel general, Usuarios y equipo y
  Configuración solo-admin) y MARCA (Productos/Pedidos/Servicios/
  Cotizaciones como placeholders hasta su CRUD). `/` ahora es Panel general
  con tarjetas por marca. Nota: no correr `next build` con el dev abierto —
  corrompe `.next` (error `317.js`); limpiar `.next` y reabrir.
- **Combo con opción Administración**: primera opción del switch (solo si
  eres admin en alguna marca) → vista global sin marca activa: solo sección
  GENERAL (Panel general, Usuarios y Configuración), se oculta Marca activa
  y no se manda `x-marca-id`. Persiste en `localStorage`, sobrevive
  recargas y se limpia al salir.
- **Limpieza de ramas + todo actualizado a main**: 14 ramas Dependabot
  revisadas — 1 ya mergeada se borró, 2 grupos menores verificados y
  mergeados a develop (react/tailwind/vite-tsconfig, build+tests OK),
  11 majors prematuros cerrados. En paralelo se mergearon por web a main
  Next 16 + TS 7 + types/node 26: se integraron a develop (único fix:
  `baseUrl` eliminado del tsconfig, TS 7 lo retiró), todo verificado
  (API 52/52, web build OK) y release develop→main pusheado. Ramas
  restantes: solo develop/main.
- **Grupo Mi cuenta con 3 módulos**: Mi perfil (/perfil: identidad, stats,
  marcas), Configuración (/configuracion: editar, seguridad, avisos) y
  Centro de ayuda (/ayuda: tickets locales por ahora). /cuenta redirige
  a /perfil. Sección MAIN → 'Cuenta'.
- **Desbloqueo 2FA por admin**: `POST /usuarios/2fa/reset` (admin de la
  marca + objetivo de esa marca; apaga TOTP, borra códigos, revoca
  sesiones; 3 tests, 52/52 OK) + tarjeta en Usuarios y equipo con correo
  y marca. Funciona como módulo dentro de esa página, sin módulo aparte.
- **Notificaciones por tipo**: enum `TipoNotificacion` (SISTEMA/PEDIDO/
  COTIZACION/EQUIPO/STOCK) + migración aplicada en Supabase (vía pooler de
  sesión :5432 — el de transacciones :6543 cuelga los comandos migrate) +
  `?tipo=` en GET /notificaciones + pestañas por tipo con contadores en la
  pantalla. 5 avisos de ejemplo sembrados para ver cada tipo.
- **Menú por marca como `{Marca} Web`**: en modo marca se oculta General
  (solo Mi cuenta + grupo de la marca); el grupo toma el nombre real
  (`FPTecnologi Web`, nombres propios en DB) con submódulos Web
  informativa, Ecommerce, Soluciones, Campañas y Blogs (placeholders por
  ahora, rutas 200).
- **4 módulos copiados de la plantilla y adaptados** (trabajo en paralelo):
  `Configuración` (/configuracion, ProfileSettings sin pestaña Billing:
  cuenta real vía PATCH /usuarios/me, seguridad con link a reset, avisos
  locales), `Ver perfil` (/perfil, identidad + stats reales, sin datos
  falsos), `Soporte y ayuda` (/soporte, traducido, formulario honesto sin
  backend + mailto real) y `Notificaciones` (/notificaciones, cableada a
  la API: listar, marcar una/todas como leídas). Iconos user/bell nuevos,
  nodos en el manifest, rutas explícitas y footer → /soporte.
- **Identidad a la izquierda + Mi cuenta editable**: el header muestra
  `Hola, {nombre}` + `{marca} · {rol}` (o `Administración`) a la izquierda,
  junto al buscador; el avatar vuelve a ser solo icono. Nuevo módulo API
  `usuarios` con `PATCH /usuarios/me` (nombre directo; correo exige
  contraseña actual + normalización + unicidad; 8 tests, 49/49 OK) y
  formulario real en Mi cuenta. La confirmación del correo nuevo por código
  queda como mejora futura.
- **Header: fuera el idioma (EN) + fix choque de marca**: eliminado el
  selector de idioma del encabezado (quedaba de la plantilla; el dashboard
  es en español). Bug real: el switch de marca del header reusaba la clase
  `ax-icon-btn` (caja cuadrada de 38px) con el nombre de la marca dentro →
  el texto se desbordaba y se incrustaba con el toggle de tema/perfil.
  Ahora usa `ax-btn ghost sm` de ancho automático.
- **Mi cuenta unificada**: Mi cuenta + Ver perfil + Configuración eran la
  misma cosa en 3 módulos → una sola página /cuenta con pestañas Perfil
  (identidad, stats reales, marcas), Cuenta (editar), Seguridad y Avisos.
  Eliminadas rutas /perfil y /configuracion, pantallas Profile.tsx y
  ProfileSettings.tsx y sus nodos del manifest.
- **Usuarios y equipo con relleno + español en el chrome**: pantalla Team
  con 10 miembros de ejemplo (buscador, filtro por rol, invitar), ruta
  /usuarios y nota de datos de ejemplo. Footer, buscador ⌘K, menú de perfil
  y páginas de error en español. Regla: interfaz siempre en español.

### 2026-09-13
- **Login con Google real** (`passport-google-oauth20`): `GET /auth/google`
  (`?marcaId=` solo para cuenta nueva) → `GET /auth/google/callback` →
  `loginOrRegisterGoogle()` — cuenta existente entra directo (Google ya es
  el factor fuerte, sin 2FA), cuenta nueva se crea rol `cliente` en la
  marca indicada con password aleatorio inutilizable. Bug real en el
  camino: `GoogleAuthGuard` necesitaba constructor propio con `super()` —
  sin eso Nest tira `UnknownDependenciesException` (una subclase de
  `AuthGuard()` sin constructor pierde los metadatos de inyección de la
  clase base).
- **"Confiar en este dispositivo por 30 días" real** (antes: checkbox sin
  efecto): tabla `DispositivoConfiable` (token random hasheado, 30 días),
  cookie httpOnly `ax_device`. `login()` la revisa antes de pedir 2FA de
  nuevo. Requirió CORS explícito (`WEB_ORIGIN`, `credentials:true`) +
  `cookie-parser`, y `credentials:'include'` en el fetch del dashboard.
  `confirmPasswordReset()` ahora revoca dispositivos confiables junto con
  refresh tokens. 8 tests nuevos.
- **Avatar real de Google**: `Usuario.avatarUrl`, sincronizado en cada
  login de Google. Componente `Avatar` compartido (foto real o iniciales)
  reemplaza los `pravatar.cc` hardcodeados (misma cara de mentira para
  cualquier cuenta) del header y el `initialsOf()` duplicado de Perfil.
- **Modal de bienvenida, una sola vez por cuenta**: `Usuario.bienvenidaVista`
  (default `true` — no afecta cuentas ya existentes; `register()`/
  `loginOrRegisterGoogle()` la ponen en `false` al crear cuenta nueva).
  `issueTokens()` la marca `true` y devuelve `primeraVez:true` solo en
  logins reales (nunca en `refresh()`, que corre en silencio). 64/64 tests
  al cierre del día.
- **Términos y Política de privacidad reales**: recuperados del template
  original de Vireo (layout TOC + scroll-spy) pero con contenido real
  adaptado a Perú (Ley 29733, Ley 29571, derechos ARCO) en vez del texto
  de ejemplo. Viven en `(bare)` (público, sin sidebar) en vez de `(shell)`
  — un visitante sin cuenta debe poder leerlos desde el registro.
- **Sidebar colapsado, arreglado**: el CSS de colapso heredado de Vireo
  nunca contempló el logo real ni el switch de marca de este proyecto
  (no existían en la referencia). Logo se recorta a un ícono cuadrado
  nuevo (`logo-fptecnologi-icon.svg`, el rombo con "FP" sin el texto,
  generado a partir del SVG real) apilado con la hamburguesa — que
  quedaba descentrada por un `margin-left:auto` pensado para el layout en
  fila, no en columna. Switch de marca oculto en colapsado (no cabe un
  botón con texto en un riel de solo íconos).
- **5 cuentas de prueba, una por marca** (`admin` solo de su propia marca,
  a diferencia de `Dev@fptecnologi.com` que es admin en las 5) —
  credenciales en `docs/credenciales-prueba.md` (gitignored, tiene
  contraseñas reales).

### 2026-09-14 — arranca Fase 2 (web pública)
- Creada `apps/web-fptecnologi` (Next.js 16 + React 19 + Tailwind v4,
  propio `package.json`/`node_modules`, sin login), registrada en
  `.claude/launch.json` (puerto 3002).
- Modelo 1 de home (`app/page.tsx` + `src/components/site/*`): estructura
  de Techon (hero slider, grid de soluciones, marquee de marcas, pasos de
  partner, contacto, footer) + contenido real relevado de fptecnologi.com
  en vivo (categorías, marcas, dirección, teléfonos, email).
- 6 modelos completos (`/`, `/modelo-2`..`/modelo-6`): 5 basados en las
  Home1-5 de la plantilla comercial Techon (solo referencia visual, no se
  instalaron sus dependencias) + 1 propuesta propia. Secciones de negocio
  compartidas entre los 6 (`SplitPaths`, `StatsBar`, `FeaturedProducts`,
  `WhyChooseUs`) para no repetir contenido — solo Header/Hero/tarjetas de
  servicio varían por modelo.
- Estructura de información del home definida como UX antes de seguir con
  visual: Header → Hero (3 slides con pestañas siempre visibles, no
  puntos ciegos) → marcas → soluciones → catálogo destacado → por qué
  elegirnos (con stats integradas) → partners → contacto → footer.
- Submenús de header con contenido real (`src/lib/nav.ts` generado desde
  `SOLUTIONS`/`TIENDA_CATEGORIES`) + sitemap navegable completo con
  páginas placeholder intencionales.
- Carrito real (`CartContext`, Context + `localStorage`) + `CartButton`
  en los 6 headers + página `/carrito`.
- Fotos del hero/categorías con fondo blanco horneado corregidas
  (flood-fill con `sharp`) o reemplazadas por stock de Unsplash real,
  revisado imagen por imagen.
- Botón "Contáctanos" → "Cotizador" real (`COTIZADOR_URL`) en los 6
  headers/heroes.
- Widget de chat flotante (`ChatWidget.tsx`, global) con glassmorfismo,
  bot simple por keywords (no IA real conectada, dejado explícito) y
  efecto de escritura letra por letra.

### 2026-09-15 — guía de estilos + refactors reales
- Estilo Vireo/Aurora traído al sitio público: `.btn-glow` (degradé
  diagonal + sombra de color, ADN real del dashboard) aplicado a
  chat/carrito/WhatsApp/agregar-al-carrito.
- Página `/guia-estilos` creada y expandida en varias pasadas hasta 12
  secciones (headers, botones, tarjetas de servicio, tarjeta de producto,
  "por qué elegirnos", badges, acordeón FAQ, ribbons, chat, efectos,
  carrito, comparación de productos) — componentes reales embebidos, no
  capturas; toda propuesta no aplicada marcada explícitamente como tal.
  Contenido siempre real (`FEATURED_PRODUCTS`, `WHY_CHOOSE_US`,
  `SOLUTIONS` de `content.ts`) — nunca specs/ratings inventados sobre
  productos de marca real (ASUS/Dell).
- Refactor real: `chatVariants.tsx` (nuevo módulo sin `'use client'`)
  separado de `ChatWidget.tsx` para poder compartir sus valores con el
  Server Component de la guía sin romper el build — ver nota técnica en
  la sección de Fase 2 arriba.
- Ícono del launcher del chat mejorado (3 puntos internos, antes vacío) y
  forma `rounded-full` → `rounded-2xl` — cambio real en producción, no
  solo de la guía.
- Submenús de header con estilo real distinto por modelo
  (`dropdownVariant` en `MainNav.tsx`, 6 variantes) — antes los 6 usaban
  la misma tarjeta blanca genérica. Bug real encontrado y arreglado de
  paso: doble `position` (`relative` + `absolute`) rompía el layout del
  header del Modelo 5 — ver nota técnica arriba.
- 2 bugs reales de stacking-context CSS en el anillo de pulso del chat
  (`.launcher-ring`) — ver nota técnica arriba, ambos con fix defensivo
  aplicado a la clase base, no solo al caso puntual.
- Carrito: variantes de mini-carrito de header (ícono + dropdown) y de
  tarjeta/panel completo agregadas a la guía, con datos reales del
  catálogo — incluye una versión de glassmorfismo claro nueva
  (`.glass-panel-light`/`.glass-card-light` en `globals.css`) sobre
  `.brand-mesh`, ver nota técnica arriba.
- Página verificada con `npm run build` limpio y en el navegador en cada
  cambio — sin regresiones en los 6 modelos ni en las rutas existentes.

### 2026-09-16 — primer commit de Fase 2 a git
- `apps/web-fptecnologi` no se había subido a git todavía (todo el
  trabajo de Fase 2 vivía sin commitear) — primer commit real de la app
  completa (6 modelos, guía de estilos, carrito, chat) a `main`.
- Este documento (`ESTADO-ACTUAL.md`) y `AGENTS.md` actualizados con el
  detalle de Fase 2 para que cualquier sesión/máquina nueva pueda
  continuar sin depender de contexto que solo vivía en memoria local.

### 2026-09-28 — Sistema de Centralización de Leads: puesta en marcha y repo propio
- Base de leads definida: Supabase `qpjxwtvmuqramhqoxkxj` (la de EXPOMINA) se migró en sitio
  sin perder datos (43 leads → fuentes EXPOMINA Perú 2026 y Semana de Ingeniería Geológica).
  El ERP sigue en `vzfdjpqvqxrooesxozjx`. El proyecto `dsanz…` era de pruebas y se abandona.
- Agregado: roles superadmin/admin/editor/lector y módulo Usuarios (invitar, editar,
  desactivar, eliminar), rediseño de Importar, CMS de landings (plantillas + asistente de
  5 pasos + página pública `/l/<slug>`), confirmaciones con diseño propio, rango de fechas,
  panel de columnas, arreglo para que la landing de EXPOMINA vuelva a guardar registros.
- Despliegue preparado para cPanel (Node.js, `output: 'standalone'`).
- **El sistema de leads pasa a su propio repo**: `FP-Tecnologi/centralizacion-leads`.
  `apps/leads` queda congelado aquí (ver AGENTS.md → Estructura del repo).
- Pendiente: desplegar Edge Functions (`admin-usuarios`, `ingresar-lead`, `api-v1`),
  SMTP de Resend en Supabase Auth, decidir cómo reciben registros las landings del CMS,
  habilitar deploy keys en la organización para conectar cPanel por Git, y rotar las
  credenciales que estuvieron versionadas en `envs/` (historial del HUB).

### 2026-09-30 — Chat de la web conectado al dashboard (módulo `chat`)

- **API** (`apps/api/src/chat`): modelos `ChatAsesor`, `ChatConversacion`,
  `ChatMensaje` (+ enums `EstadoChat`, `AutorChat`, y `CHAT` en
  `TipoNotificacion`), migración `20260930120000_chat_web` aplicada en
  Supabase. Los 3 modelos están en el tenant-guard.
  - Dashboard (`admin`/`asesores`): `GET/POST/PATCH/DELETE /chat/asesores`,
    `GET /chat/conversaciones[?estado=]`, `GET /chat/conversaciones/:id`,
    `POST /:id/tomar`, `PATCH /:id/estado`, `POST /:id/mensajes`.
  - Público (sin login, validado por `token` secreto de la conversación):
    `GET /public/chat/asesores`, `POST /public/chat/conversaciones`,
    `POST /public/chat/conversaciones/:id/mensajes` (autor solo
    `CLIENTE`/`BOT`), `GET /public/chat/conversaciones/:id?token&desde`.
  - Primer mensaje del visitante → notificación `CHAT` + correo a los
    usuarios `admin`/`asesores` de la marca, con link a la conversación.
- **Web pública**: el widget guarda cada conversación vía el proxy
  `app/api/hub/chat/[...path]` (env `HUB_API_URL`, `HUB_MARCA_ID`; sin
  CORS, la API no queda expuesta). Consulta cada 4 s si un asesor la tomó:
  entonces el asistente deja de responder y se muestran los mensajes del
  asesor. La lista de WhatsApp sale de `ChatAsesor` (fallback:
  `WHATSAPP_AREAS` de `content.ts`). WhatsApp sigue siendo `wa.me`.
- **Dashboard**: nuevo grupo "Chat y asesores" → `/chat/conversaciones`
  (bandeja + retomar/responder/cerrar/devolver al asistente, refresco cada
  5 s) y `/chat/asesores` (CRUD de perfiles de WhatsApp).
- Se marcó como aplicada `20260913141955_usuario_datos_empresa` (sus
  columnas ya existían en la base, aplicadas por fuera de `migrate`).
- Pendiente: aviso "terminó la conversación" (hoy solo avisa al iniciar),
  subir fotos de asesores (hoy es URL), rate limiting de los endpoints
  públicos cuando vuelva `@nestjs/throttler`.

### 2026-09-30 — CMS de la home (web informativa)

- **API**: módulo `contenido` + modelo `ContenidoWeb` (JSON por marca +
  página + sección; migración `20260930160000_contenido_web` aplicada).
  `GET/PUT /contenido/:pagina[/:seccion]` (admin/marketing) y público
  `GET /public/contenido/:pagina?marcaId`. Tabla en el tenant-guard.
- **Web** (`web-fptecnologi`): `src/lib/homeContenido.ts` define la forma y
  los textos por defecto de cada sección de la home; `app/page.tsx` los
  mezcla con lo guardado en cada visita (`force-dynamic`) y respeta
  mostrar/ocultar. `GET /api/cms/home` devuelve el contenido actual al
  dashboard (CORS a `DASHBOARD_ORIGIN`).
- **Dashboard**: Web informativa → Home page (`/web/home`): selector de
  sección, formulario (textos, listas, diapositivas del banner), switch
  Visible, "Guardar y publicar" y vista previa real de la web (iframe
  escritorio/celular) que salta a la sección editada.
- Pendiente: imágenes (subida), listas grandes (servicios, productos,
  proyectos, clientes, marcas), borrador antes de publicar, otras páginas.

### 2026-09-30 — Blog (CMS de artículos + páginas públicas)

- **API**: módulo `blog` + modelo `BlogArticulo` (Markdown, `slug` único por
  marca, `BORRADOR`/`PUBLICADO`, destacado, etiquetas; migración
  `20260930180000_blog` aplicada). 3 artículos de ejemplo publicados.
- **Dashboard**: Blogs → Lista de blogs (`/blogs/lista`: filtro por estado,
  búsqueda, editar/ver/eliminar) y Nuevo artículo (`/blogs/nuevo[?id=]`:
  editor Markdown con barra de formato, vista previa, URL automática,
  categoría, etiquetas, autor, portada por URL, destacado, borrador/publicar).
- **Web**: `/blog` (destacado + grilla con filtro por categoría) y
  `/blog/[slug]` (portada, autor/fecha/lectura, texto con estilos
  `.blog-prose`, compartir, CTA, relacionados). `lib/markdown.ts` convierte
  Markdown escapando todo el HTML (autochequeo: `npx tsx src/lib/markdown.check.mts`).
- Pendiente: subida de imágenes (hoy portada por URL), SEO (OG/meta por
  artículo), programar publicación.

### 2026-10-01 — Cotizador (formulario público + leads + CMS)

- **API**: módulo `cotizador` + modelo `LeadCotizador` (migración
  `20261001120000_cotizador_leads`, **por aplicar en Supabase**). Público
  `POST /public/cotizador/leads` (valida DNI 8 / RUC 11, jurídica ⇒ RUC +
  empresa, celular peruano; honeypot; tope 5 envíos/10 min por IP). Dashboard
  (`admin`/`comercial`): `GET/PATCH/DELETE /cotizador/leads`. Cada lead nuevo
  genera notificación `COTIZACION` + correo a admin/comercial. Tests en
  `cotizador.service.spec.ts`.
- **Web** (`web-fptecnologi`): `/cotizador` reemplaza el placeholder: formulario
  en 3 pasos (qué necesitas → quién solicita → contacto), tarjetas de interés,
  toggle natural/jurídica, validación por paso, pantalla de gracias; acepta
  `?interes=`. Envía por el proxy `/api/hub/cotizador`. Contenido con defaults
  en `lib/cotizadorContenido.ts` + lo guardado (`/public/contenido/cotizador`).
- **Dashboard**: grupo "Cotizador" → Leads (`/cotizador/leads`: filtros por
  estado, búsqueda, detalle con WhatsApp/correo, estado, notas, CSV) y
  Formulario (`/cotizador/formulario`: CMS de textos, opciones de interés,
  beneficios y gracias con vista previa). El editor de la home se generalizó
  (`CmsEditor`) para reutilizarlo.
- Pendiente: aplicar la migración; no se pudo ver la landing de referencia
  (`landing-cotiza-tu-tiempo`, el proxy bloqueó el dominio) — el diseño sigue
  el de la web; asignar leads a un comercial; sincronizar con el repo de leads.
- **Rediseño del cotizador (misma fecha)**: la página ya no es solo el
  formulario. Formulario sobre el borde del hero + panel oscuro con beneficios
  y contacto directo (WhatsApp, ventas, correo, mapa); debajo "Cómo funciona"
  (3 pasos), servicios, marcas y preguntas frecuentes (acordeón). Nuevas
  secciones editables en el CMS: `proceso` y `faq`.

### 2026-10-01 — Contacto, navegación y boletín

- **Sección Contacto** (`home/Contact.tsx`, usada en home, servicios, contacto,
  nosotros, proyectos, blog): fondo azul de marca (se distingue del pie, que
  sigue en `ink`), campos con ícono según el dato (usuario, correo, teléfono,
  empresa, mensaje) y tarjetas de datos donde el ícono viaja de lado a lado al
  pasar el cursor (mismo gesto del botón del hero).
- **Pie de página**: el bloque "¿Tienes un proyecto en mente?" (Cotizar /
  WhatsApp) pasó a ser suscripción al boletín (`NewsletterForm`). La columna
  Navegación quedó: Nosotros, Servicios, Tienda, Blog, Contacto.
- **Encabezado**: se agregó Blog; Proyectos pasó a un submenú de Nosotros;
  Cotizador es submenú de Contacto (así sigue accesible en la tienda, donde el
  botón Cotizar no se muestra).
- **API**: módulo `boletin` + modelo `SuscriptorBoletin` (migración
  `20261001180000_boletin`, **por aplicar**). Público
  `POST /public/boletin/suscribir` (idempotente, honeypot, tope por IP);
  dashboard `GET/DELETE /boletin/suscriptores` (admin/marketing). Web: proxy
  `/api/hub/boletin`. Dashboard: Boletín → Suscriptores (lista, buscar, CSV).
- Pendiente: baja del boletín (no hay enlace de baja todavía) y envío de
  campañas (hoy solo se recolectan correos).

### 2026-10-01 — Blog: artículos de ejemplo reproducibles

- Los "3 artículos de ejemplo" del primer día se habían insertado a mano en una
  base y nunca quedaron en el repo, por eso una base nueva mostraba el blog
  vacío. Ahora existe `apps/api/prisma/seeds/blog-ejemplo.sql`: 6 artículos
  publicados (servidores, videovigilancia, videoconferencia, respaldo, nube,
  hotelería), con portada (`/images/solutions/*.jpg`) y 1 destacado.
  Idempotente (`ON CONFLICT (marcaId, slug) DO NOTHING`); se ejecuta en el SQL
  Editor de Supabase. Toma la marca cuyo nombre contenga "fptecnologi".
- Verificado de punta a punta con Postgres local: las 12 migraciones aplican en
  una base vacía, el seed inserta 6 (y 0 al repetirlo), `/public/blog` los
  devuelve y la web pinta listado, filtros y detalle. También se probó
  `POST /public/cotizador/leads` y `/public/boletin/suscribir` contra la base.

### 2026-10-01 — Ecommerce real fase 0 (API comprable + importador WooCommerce)

- **Migración `20261001190000_ecommerce_real`** (por aplicar en Supabase,
  como las de cotizador/boletín): `Categoria` +slug/orden/activo/portada;
  `Producto` +slug/imagenes/marcaComercial/precioAntes/destacado/moneda(USD);
  `Pedido` +numeroPedido/datos invitado/subtotal-igv-envío-descuento-total/
  moneda/estadoPago/metodoPago; `PedidoItem` +snapshot(nombre/sku/igv/subtotal).
  Todo aditivo con defaults; no toca el tenant-guard (sin modelos nuevos).
- **`GET /public/productos` ahora pagina/filtra** (`q`, `categoria` por slug o
  `categoriaId`, `marca`, `min/maxPrecio`, `ofertas`, `destacados`, `orden`,
  `page/limit`) + `GET /public/productos/slug/:slug` y
  `GET /public/categorias[/:slug]`. `slug` único por marca (se autogenera).
- **`POST /public/pedidos?marcaId=`** (checkout invitado sin pasarela): valida
  celular PE + stock, descuenta atómico en transacción (no sobrevende),
  totales e IGV 18% server-side, correlativo `FP-AAAA-XXXXXX`, snapshot por
  ítem, notificación `PEDIDO` a admin/ventas + correo al comprador. Honeypot
  + tope por IP como cotizador/boletín. Queda PENDIENTE/POR_CONFIRMAR (se
  coordina por WhatsApp).
- **Importador `apps/api/prisma/import-woocommerce.ts`** (`npx tsx … --csv
  … --dry-run`): parser CSV propio sin dependencias, upsert por
  (marcaId,sku), nunca borra ni toca stock en updates. CSV va en
  `prisma/seeds/woocommerce*.csv` (gitignorado). Precios se toman como USD
  sin IGV; `Publicado≠1` o sin precio → inactivo (se revisa en dashboard).
- Tests: 10 nuevos (`productos` 6 + `pedidos` 4), 81/84 OK — los 3 que fallan
  (`usuarios updatePerfil`) ya fallaban en main limpio, preexistentes.
- **Aplicado en Supabase real el 2026-10-01**: las 3 migraciones pendientes
  (cotizador, boletín, ecommerce) ya están en la base (15/15 en
  `_prisma_migrations`, columnas verificadas). `migrate deploy` y `migrate
  resolve` se cuelgan en el pooler :6543 (locks), así que se aplicó por SQL
  directo + registro manual con el mismo checksum de Prisma (sha256 LF) —
  scripts en `apps/api/prisma/apply-migrations.ts` y `mark-resolved.ts`.
  Lección para producción: nada de `$transaction` interactiva contra el
  pooler — `crearPublico` se reescribió a descuento atómico condicional +
  compensación best-effort (11 tests, 82/85 OK).

### 2026-10-01 — Importación del catálogo WooCommerce (42 productos)

- CSV real revisado (42 productos simples, 111 columnas). Hallazgos y
  correcciones al importador `prisma/import-woocommerce.ts`:
  - La columna `Marcas` viene vacía; la marca del fabricante está en el
    **atributo "Marca"** → ahora se lee de ahí (HP, Dell, Lenovo, Epson,
    ViewSonic, LG, ASUS, Brother, Samsung, i3 Technologies).
  - Las descripciones traen `\n` literales → se limpian.
  - Categoría principal = **la raíz más específica** ("Servidores > Rack" →
    "Servidores"; los laptops vienen como "Computadoras, …, Laptops" → "Laptops").
    Antes quedaba la subcategoría y `/tienda/servidores` mostraba 2 de 10.
  - `.env` se lee con `path.join` (la ruta `file://` fallaba en Windows).
  - Nuevo modo `--sql=<archivo>`: genera un script SQL idempotente sin
    conectarse a la base (`prisma/seeds/productos-woocommerce.sql`, listo para
    pegar en el SQL Editor de Supabase). Uso: `--csv=<archivo>` (con `=`).
- Resultado (probado en Postgres local, 2 corridas sin duplicar): 42 productos,
  35 activos, 39 con oferta; categorías: Proyectores & Pantallas Interactivas 13,
  Servidores 10, Monitores 7, Laptops 6, Impresión 6.
- Quedan **inactivos** (no se ven en tienda): 4 con `Publicado=-1`, 1 con
  `Publicado=2`, y 2 sin precio (`LH55QMCEBGCXGO` y el de SKU triple
  `10010730 / 10010731 / 10010732`, a corregir en el dashboard).
- Ojo: el CSV no trae inventario; `¿Existencias?=1` crea stock **100 de
  prueba** (3300 unidades en total). Ajustar el stock real en el dashboard
  antes de vender. "Proyectores" y "Pantallas Interactivas" están juntos en
  una categoría; la tienda web tiene "Pantallas" aparte (decidir si se separan).

### 2026-10-01 — Tienda real conectada a la API (Fase 1: T1.1 y T1.3)

- `src/lib/catalogo.ts` (servidor): lee `GET /public/productos` (pagina de a 100)
  y `/public/productos/slug/:slug`, cache 60 s; **sin API o sin `HUB_MARCA_ID`
  usa el catálogo local** (`catalog.ts`). `/tienda`, `/tienda/[slug]` y
  `/producto/[slug]` ya no son estáticas del catálogo fijo; las categorías y
  marcas con sus conteos salen de los datos reales.
- URLs de producto: slug de la API; los enlaces viejos por SKU
  (`/producto/r360fy26q1`) siguen funcionando.
- `TIENDA_CATEGORIES` pasó a las 5 reales de la base (Monitores, Laptops,
  Proyectores y pantallas, Servidores, Impresión); el home muestra 5 tarjetas.
- Ficha: descripción real (plegable), OG/Twitter y JSON-LD `Product`.
- T1.3: el tipo de cambio ya no está fijo en el cliente: `GET /api/config`
  (variable `TIPO_CAMBIO_USD_PEN`, por defecto 3.75) → `CurrencyContext`.
- Pendiente de Fase 1: `/marcas` reales (T1.2).

### 2026-10-01 — Checkout real (Fase 2: T2.1)

- **Web** (`web-fptecnologi`): `/checkout` (datos del comprador, comprobante
  boleta/factura con DNI/RUC + razón social, recojo en tienda o envío a
  domicilio, forma de pago, notas, aceptar términos) con resumen del pedido, y
  `/checkout/gracias` (número de pedido copiable, total, WhatsApp). El carrito
  (`/carrito`) ahora lleva a "Finalizar compra"; "Cotizar este pedido" quedó
  como acción secundaria.
- **Proxy** `app/api/hub/pedidos`: el navegador manda SKU + cantidad; el
  servidor los traduce a los id del catálogo real y llama a
  `POST /public/pedidos`. La API recalcula precios, IGV 18% y stock (probado:
  un precio falso en el carrito se ignora). Con el catálogo local de respaldo
  no se vende (responde 503).
- **API**: `POST /public/pedidos` toma la IP real de `x-forwarded-for`
  (antes todos los compradores compartían la IP del servidor y el tope de
  5 pedidos / 10 min era global).
- Comprobante, razón social y tipo de entrega viajan en las `notas` del
  pedido (no hay columnas propias todavía). **Envío no incluido en el total**:
  se coordina por WhatsApp (decisión pendiente: costo por distrito).
- Verificado de punta a punta contra Postgres local: pedido creado, stock
  descontado, snapshot por ítem, carrito vaciado, errores de stock / producto
  inexistente / carrito vacío.
- Pendiente de Fase 2: dashboard de Pedidos y Productos (T2.2).

### 2026-10-01 — Dashboard de Pedidos y Productos (Fase 2: T2.2) + bug multi-tenant

- **Dashboard**: Ecommerce → **Pedidos** (`/ecommerce/pedidos`: filtro por
  estado, búsqueda, detalle con comprador, ítems con copia de la venta, totales,
  WhatsApp, cambio de estado y de pago, CSV) y Ecommerce → **Productos**
  (`/ecommerce/productos`: búsqueda, filtros por categoría / activo / sin stock,
  alta y edición en panel lateral, activar/desactivar con un clic). El grupo
  Ecommerce ahora se muestra al rol `ventas` (como exige la API) y a `admin`.
- **API**: `PATCH /pedidos/:id/estado` acepta `estado` y/o `estadoPago`
  (`PENDIENTE | POR_CONFIRMAR | PAGADO`). **Cancelar un pedido devuelve el stock**
  de sus ítems y un pedido cancelado no se puede reactivar. 4 tests nuevos.
- **Bug corregido (anterior a esta sesión)**: `update`/`delete` de `Producto`,
  `Servicio` y `update` de `Cotizacion` usaban `where: { id }` sin `marcaId` y el
  tenant-guard los rechazaba con 500: **editar un producto desde el dashboard
  nunca habría funcionado**. Ahora llevan `marcaId` (+ tests). Queda pendiente
  revisar `sitios.remove` (mismo patrón, no tocado).
- Layout: en las listas con panel de detalle (Pedidos, Productos, Leads) la
  tarjeta ya no se estira a la altura del detalle y los filtros hacen scroll.
- Verificado de punta a punta con Postgres local y el dashboard real (sesión de
  prueba): ver pedidos, cambiar pago, cancelar (stock 97→98 y 94→96), crear y
  editar producto.

### 2026-10-01 — Marcas reales (Fase 1: T1.2) — Fase 1 completa

- `/marcas`: tarjetas de las marcas aliadas (con logo) y las que tienen
  productos en la tienda, con el **conteo real** del catálogo, ordenadas por
  cantidad. `/marcas/[slug]`: grilla de productos de esa marca (con comparador,
  favoritos y carrito); si no hay productos, ofrece cotizar o WhatsApp.
  Metadatos OG por marca. Ya no son placeholders ni estáticas.
- Un producto sin marca comercial se muestra con la marca "FPTecnologi".
- Fase 1 (tienda real) completa: T1.1, T1.2 y T1.3. Fase 2: checkout (T2.1) y
  dashboard de pedidos/productos (T2.2) completos. Siguen: Fase 3 (asesores y
  equipo), Fase 4 (copy del cotizador) y Fase 5 (blog/SEO/pulido).

### 2026-10-01 — Cierre de sesión: pendientes documentados

- Se creó [`PENDIENTES.md`](PENDIENTES.md) con **todo lo que falta** para que otra
  persona continúe: integración de **envío con Shalom** (costo y sedes en el
  checkout y sumado al total — sin empezar; falta confirmar con Shalom si existe
  API), Fase 3 (fotos, equipo, quitar `api/contacto` con clave de Supabase en el
  código), Fase 4, Fase 5 (SEO/blog), deudas técnicas, y los datos y decisiones que
  dependen del dueño. `tasks/plan.md` marca lo ya hecho y agrega la Fase 2.5 (envío).
- Estado del envío hoy: "a coordinar por WhatsApp", `Pedido.envio = 0`, total sin envío.

### 2026-10-01 — Gestión de usuarios, invitaciones y autenticador

- **Invitaciones por correo**: modelo `Invitacion` (solo hash del token, vence en 7 días; migración `20261001200000_invitaciones`). API: `GET/POST /invitaciones`, `POST /invitaciones/:id/reenviar`, `DELETE /invitaciones/:id` (admin) y públicas `GET /public/invitaciones/:token`, `POST /public/invitaciones/aceptar`. Página `/auth/invitacion` (cuenta nueva: nombre+contraseña; existente: un clic). 3 tests.
- **Usuarios y equipo con datos reales** (`apps/admin/src/screens/pages/Team.tsx`): pestañas Equipo / Invitaciones / Clientes de las webs (`GET /roles/clientes`); cambiar rol, activar/desactivar, quitar de la marca y restablecer 2FA (`PATCH/DELETE /roles/equipo/:usuarioId`). No se puede desactivar a quien está en otras marcas ni auto-modificarse.
- **Fix de seguridad**: `asignar`, `quitarAsignacion` y `equipoDeMarca` aceptaban un `marcaId` distinto al de la cabecera (un admin de A podía actuar en B); ahora deben coincidir.
- **Autenticador (TOTP)**: tarjeta en Ajustes (QR → código → códigos de respaldo → desactivar) con `GET /usuarios/me/seguridad`; en el login TOTP se agregó "Recibir un código por correo".
- Arreglados los 3 tests de `updatePerfil` que fallaban desde antes.

### 2026-10-01 — Seguridad: `contacto` sin credencial en el código y módulo `sitios` multi-tenant

- `web-fptecnologi/app/api/contacto`: se quitó la clave `anon` de Supabase que estaba escrita en el código; ahora
  `LEADS_SUPABASE_URL`/`LEADS_SUPABASE_ANON_KEY` (servidor, ver `.env.example`; resuelto en el commit f36835d), y sin la
  llamada a `/cotizaciones` (siempre devolvía 401). **Pendiente del dueño: rotar la clave antigua** (queda en el historial).
- API `sitios`: `POST/GET/DELETE` ahora con `MarcaRolGuard` (crear/borrar solo `admin`), `marcaId` del servidor, 4 tests.
  El tenant-guard permite consultar `Sitio` por `dominio` (para `GET /sitios/resolver/:dominio`).


### 2026-10-01 — Equipo real (T3.2) + cierre de escalada de privilegios en `roles`

- **Seguridad (API `roles`)**: `MarcaRolGuard` solo valida la marca del header `x-marca-id`, pero tres rutas usaban
  otra marca sin validar: `POST /roles/asignaciones` (marcaId del body) y `DELETE /roles/asignaciones/:usuarioId/:marcaId/:rolId`
  (marcaId de la URL) permitían a un admin de la marca A asignarse/quitar roles en la marca B, y
  `GET /marcas/:marcaId/equipo` dejaba a cualquier miembro leer el equipo de otra marca. Ahora `asignar` y `quitar`
  usan solo la marca activa (el DTO ya no trae `marcaId`; la ruta de borrado pasó a `/roles/asignaciones/:usuarioId/:rolId`)
  y `equipo` exige que la marca de la URL coincida con la activa. `POST /roles` (crear rol) pasó a solo admin.
  4 tests nuevos.
- **Dashboard**: `Team.tsx` ya no usa datos de ejemplo (ver `PENDIENTES.md` → T3.2); menú alineado con la API.
- Tests: se arreglaron los 3 de `usuarios.service.spec.ts` (estaban desactualizados); API 99/99.

### 2026-10-01 — Asistente virtual conectado a toda la web y a la base de datos; home con productos reales

- **Asistente** (`web-fptecnologi/app/api/chat`): ya no usa un resumen fijo. `src/lib/chatConocimiento.ts` reúne, cacheado 60 s:
  empresa y contacto, Nosotros (misión/visión/valores), los 8 servicios con su detalle (qué incluye, beneficios, sectores,
  preguntas), servicios cargados en la BD (`GET /public/servicios`), la tienda (categorías, marcas y hasta 80 productos con
  marca, SKU, precio y oferta desde `GET /public/productos`, cómo comprar y envío), Partners, cotizador (CMS), artículos del
  blog, resumen de los textos legales (devoluciones completo) y el mapa de páginas. Proyectos y clientes **no** se le pasan
  (son de ejemplo). Nuevos botones que puede adjuntar: `producto:<SKU>`, `marca:<nombre>`, proyectos, blog, marcas,
  devoluciones y libro de reclamaciones. Tope de 30 mensajes / 10 min por IP.
  Ojo: el prompt pesa ~5–6 mil tokens; si Groq está en un plan con poco límite por minuto, bajar `MAX_PRODUCTOS`.
- **Home**: "Productos destacados" lee la API (`getDestacados`): marcados como destacado → primeros del catálogo → fijos.
- `NOSOTROS_PILARES` pasó a `content.ts` para que la página y el asistente compartan el texto.

### 2026-10-01 — Servicios, proyectos y clientes pasan a la base de datos (gestionables desde el dashboard)

- **Base de datos**: `Servicio` ganó el contenido de su página (slug, etiqueta, ícono, imagen, intro, incluye, beneficios,
  sectores, faqs, orden) y hay modelos nuevos `Proyecto` y `Cliente` (con `esEjemplo`). Migración
  `20261001200000_servicios_proyectos_clientes` (verificada: aplica sobre una base vacía y coincide con el esquema de
  Prisma) + seed idempotente `seeds/servicios-proyectos-clientes.sql` generado desde lo que traía la web.
  Tenant-guard extendido a los dos modelos nuevos.
- **API**: `servicios` ampliado (slug único por marca, JSON validado, búsqueda por id o slug); módulos `proyectos` y
  `clientes`; públicos `GET /public/servicios[/:slug]`, `/public/proyectos`, `/public/clientes`. Probado contra Postgres
  local: permisos por rol (marketing crea, solo admin borra servicios, ventas no toca proyectos), validaciones, aislamiento
  por marca. 112 tests (13 archivos).
- **Dashboard**: pantallas Soluciones → Servicios, Web informativa → Lista de proyectos y → Clientes (lista, filtros, panel
  de edición, activar/ocultar, eliminar). Probadas en un navegador real (crear, editar, validar, eliminar).
- **Web pública**: `lib/servicios.ts` y `lib/referencias.ts` leen la API (cache 60 s) con respaldo local. El menú toma los
  servicios por un contexto (`ServiciosProvider` en el layout); home, `/servicios`, página de cada servicio, footer,
  cotizador (opciones de interés) y asistente usan la base de datos, y los servicios nuevos aparecen en todos. El asistente
  solo cita proyectos y clientes que no sean de muestra.
- **4 servicios nuevos** (borrador de texto): soporte técnico y postventa, redes y cableado estructurado, ciberseguridad,
  licenciamiento de software. Íconos nuevos en el catálogo de la web (llave inglesa, red, candado, llave).
- Se quitó del menú el nodo placeholder "Web informativa → Servicios" (duplicaba Soluciones → Servicios).

### 2026-10-01 — Envíos, catálogo, blog/SEO y limpieza (sesión de cierre)

- **Envío por Shalom (tarifario propio)**: modelo `TarifaEnvio` + columnas de envío en `Pedido` (migración `20261001230000_envios`).
  API `GET/POST/PATCH/DELETE /envios/tarifas` (admin/ventas) y pública `GET /public/envios/tarifas`; `POST /public/pedidos`
  acepta `envioDepartamento`/`envioSede` y el servidor suma el costo (nunca confía en el cliente). Checkout con tercera
  opción "Envío por Shalom" (departamento → agencia → costo y plazo en el resumen) y proxy `app/api/hub/envios`. Dashboard:
  Ecommerce → Envíos (tarifario) y, en Pedidos, courier, agencia y código de seguimiento. Verificado en el navegador
  (806 + IGV 145.08 + envío 12.50 = 963.58) y por API (departamento sin tarifa → 400; agencia inválida → 400).
- **Ecommerce → Catálogo**: categorías y marcas comerciales (`/catalogo/*`).
- **Blog y SEO**: metadatos OG/canonical, JSON-LD, `sitemap.xml`, `robots.txt`.
- **Modelos de home archivados**: `app/modelo-*`, `modelos`, `guia-estilos*`, `preview` y los componentes `site2..site11`,
  `site-claude`, `riteflow` se movieron a `temporal/modelos-home/` (ver su `LEEME.md`); fuera de build y rutas.
- **Prueba punta a punta (API real + cuenta de prueba)**: 30 comprobaciones de usuarios/invitaciones/equipo/catálogo/envíos
  y 12 de 2FA (código por correo, app autenticadora, código de respaldo, desactivar, alternativa por correo) — todas OK; los
  datos de prueba se borraron. `apps/leads` eliminado del repo (vive en `centralizacion-leads`).

### 2026-10-01 — Agencias Shalom por ubicación y blog más completo

- **Agencias Shalom reales en el checkout**: se reutilizó el directorio del proyecto MemoAI-SCROLL (544 agencias con dirección,
  horario, teléfono y coordenadas; `apps/api/src/envios/shalom-agencias.data.ts`). API pública `GET /public/envios/agencias/provincias`,
  `/agencias?departamento&provincia` y `/agencias/cercanas?lat&lng[&departamento]` (haversine). El checkout permite elegir
  departamento → provincia → agencia, o **"Usar mi ubicación"**, que propone las 5 más cercanas y autoselecciona la primera
  (la ubicación no se guarda). El servidor valida que la agencia exista y pertenezca al departamento (`EnviosService.cotizar`);
  el pedido guarda "zona — dirección (provincia, departamento)". Se quitó la carga manual de agencias del dashboard. 128 tests.
- **Blog**: detalle con barra de progreso, índice lateral (anclas en los títulos), recientes, categorías con conteo, etiquetas
  enlazadas, newsletter, autor y anterior/siguiente; listado con buscador, filtros `?categoria=`/`?etiqueta=`/`?q=`, etiquetas
  en tarjetas y 3 columnas desde 1024 px con paginación de 9.


### 2026-10-01 — Rediseño de carrito, checkout y gracias

- **Carrito** (`components/tienda/CartView.tsx`): ahora usa la franja de la tienda (`TiendaBar`) en vez del encabezado viejo; tarjetas por producto con foto, cantidad (+/−), subtotal y quitar; resumen oscuro con brillo de marca, garantías, medios de pago, "Vaciar carrito", estado vacío con CTA y barra fija con el total en móvil.
- **Checkout**: indicador de pasos (`PasosCompra`) en carrito → datos y entrega → pedido recibido; secciones con chip degradé y descripción; resumen con enlace "Editar carrito"; barra fija con total y "Confirmar pedido" en móvil.
- **Gracias** (`PedidoGracias.tsx`): confirmación con número (copiar) y total, "¿Qué sigue?" en 3 pasos, datos de contacto y CTA a WhatsApp / seguir comprando.

### 2026-10-01 — Cotizaciones de servicios, Clientes de la tienda y aviso de pedidos

- **Soluciones → Cotizaciones** (`SolucionesCotizaciones.tsx`): solicitudes del botón "Solicitar cotización" de cada servicio (`CotizarServicioForm`, proxy `/api/hub/cotizaciones`, `POST /public/cotizaciones`). El equipo arma la propuesta (texto, monto USD/PEN, vigencia), la envía **por correo** (sale del servidor) o **por WhatsApp** (abre `wa.me` con el mensaje) y cada envío queda en el historial; se ven las otras cotizaciones del mismo cliente. Modelo `Cotizacion` ampliado + `CotizacionEnvio` (migración `20261001240000_cotizaciones_servicio`). 5 tests + prueba punta a punta (8/8).
- **Ecommerce → Clientes** (`EcommerceClientes.tsx`, `GET /clientes-tienda`): compradores agrupados por correo (pedidos, gastado, cotizaciones) con detalle y contacto directo.
- **Pedido nuevo**: además de la notificación en el dashboard, ahora el equipo (admin y ventas) recibe un **correo** con el detalle y el enlace; al confirmar, la página de gracias ofrece "Enviar mi pedido por WhatsApp" con **todos los datos** (cliente, documento, entrega/agencia, pago, productos, totales, notas).
- **Ficha de producto**: el fondo de las fotos de producto es sólido (`.bg-producto`), ya no deja ver los puntitos del fondo de la página. El asistente de IA está en el layout raíz (todas las páginas) y usa el look claro en tienda, producto, marcas, carrito y checkout.

### 2026-10-01 — Cotizador y animaciones de página

- **Cotizador**: se quitó la caja "¿Quieres contarnos algo más?" del paso 1 (y sus dos campos del editor Cotizador → Formulario); el cuadro del formulario y el panel "¿Por qué cotizar con nosotros?" comparten el mismo eje horizontal (`lg:items-center`); opciones con entrada escalonada y hover (sube y sombrea), beneficios con entrada escalonada, ícono que "salta" al hover y contactos que se deslizan.
- **Transiciones de página** (todo el sitio público): entrada con `pagina-entra` sobre `main` y salida con `TransicionPagina` (al hacer clic en un enlace interno el contenido se desvanece ~220 ms antes de navegar; respeta Ctrl/Cmd, anclas, `target=_blank` y `prefers-reduced-motion`). Utilidades `.hover-lift`, `.hover-slide`, `.icon-pop` en `globals.css` para reutilizar.

### 2026-10-01 — Campañas, landing pages y subida de imágenes

- **Subida de imágenes desde el computador** (`POST /uploads`, `SubirImagen.tsx`): JPG/PNG/WEBP/GIF de hasta 5 MB, validadas por los bytes reales (SVG rechazado), guardadas en `apps/api/uploads/<marca>/` y servidas en `/uploads/…` (variables `UPLOADS_DIR` y `PUBLIC_API_URL`). Ya se usa en **productos** (galería con portada, quitar y reordenar), **categorías** y **portada del blog**, y en las landings.
- **Campañas → Landing pages**: se crea una landing eligiendo plantilla (**Evento/feria** como el registro de EXPOMINA, **Oferta/producto**, **Captación simple**); el editor tiene Contenido (textos, imagen, fecha/lugar, beneficios, programa, FAQ), Formulario (3 formularios prediseñados; campos de tipo texto, texto largo, correo, celular, DNI/RUC, lista y casilla; obligatorio; pasos con barra de avance; reordenar), Ajustes (nombre, URL pública `/l/<slug>`, campaña) y Registros (búsqueda, exportar CSV). Se publica/despublica, tiene vista previa de borrador (token de 20 min) y duplicar. La página pública la dibuja `apps/web-fptecnologi` (`/l/[slug]`, `FormularioLanding`) y el servidor valida cada registro contra el formulario (honeypot + tope por IP + aviso al equipo).
- **Campañas → Campañas**: agrupan landings con fechas, objetivo y presupuesto y muestran los registros captados por cada una.
- Modelos `Campana`, `Landing`, `LandingRegistro` (migración `20261001250000_campanas_landings`). 7 tests nuevos y prueba punta a punta (26/26).

### 2026-10-01 — Reportes, dashboard comercial, usuarios de prueba y preparación para cPanel

- **Reportes → Ventas** (`ReportesVentas.tsx`, `GET /reportes/ventas`): rango de fechas en hora de Lima con comparación contra el periodo anterior, ventas por día, pedidos por estado, medio de pago, entrega y departamento, top de productos y de clientes, y exportación a CSV. 5 tests.
- **Inicio → Dashboards** (`InicioDashboard.tsx`): tablero comercial con lo que hay que atender (pedidos, cotizaciones, leads, contactos, chats, stock bajo), ingresos, embudo leads → cotizaciones → pedidos, campañas y landings con más registros.
- **Usuarios de prueba por rol**: `apps/api/prisma/seeds/usuarios-prueba.ts` crea una cuenta por cada rol del equipo (`dev+prueba-<rol>@fptecnologi.com`, 2FA a la bandeja de dev@); las contraseñas quedan en `docs/credenciales-prueba.md` (ignorado por git). `--reset` regenera y `--borrar` las elimina.
- **Despliegue en cPanel**: archivos de arranque `apps/api/app.cjs` y `apps/*/server.cjs` (Passenger), variables nuevas en los `.env.example` y guía completa en [`DESPLIEGUE-CPANEL.md`](DESPLIEGUE-CPANEL.md) (incluye cómo funcionan las invitaciones). Verificado: `nest build` + `node app.cjs` y `next build` + `node server.cjs` arrancan.
- **Todos los módulos del menú del dashboard ya existen** (se quitó la lista de "módulos vacíos").

### 2026-10-01 — Mi cuenta del cliente (web pública)

- **Acceso sin contraseña**: `/cuenta` → el cliente escribe su correo, recibe un código de 6 dígitos (solo si ese correo tiene pedidos o cotizaciones; la respuesta es siempre la misma) y entra. Modelo `CodigoCuenta` (migración `20261001260000_codigo_cuenta`), endpoints `POST /public/cuenta/codigo|verificar` y `GET /public/cuenta/resumen`. No crea usuarios ni da acceso al dashboard: la sesión es un token firmado por correo (30 días) guardado en una **cookie httpOnly** de la web (proxies `app/api/cuenta/*`).
- **Qué ve**: perfil resumido, **Mis pedidos** (línea de avance Recibido → Pago confirmado → Enviado → Entregado, detalle, agencia Shalom, código de seguimiento, botón de consulta por WhatsApp) y **Mis cotizaciones** (estado y la propuesta con monto y vigencia **solo cuando el equipo ya la envió**; los borradores y notas internas nunca salen de la API). Ícono de cuenta en el menú de la tienda y enlace desde la página de gracias.
- Seguridad: código de un solo uso (bcrypt, 10 min, máx. 5 intentos), tope de pedidos de código por correo e IP, token alterado/vencido o de otra marca rechazado. 7 tests + prueba punta a punta (8/8) y verificación visual.
- **Subdominios**: `NOINDEX=1` hace que la web de pruebas no se indexe (guía de paso al dominio principal en `DESPLIEGUE-CPANEL.md`).


## 2026-10-01 — Conocimiento del asistente + índices de base de datos

- **Índices**: migración `20261001270000_indices` (Pedido, PedidoItem, Cotizacion, Notificacion, Producto por marca/estado/fecha) para que las listas y reportes no recorran tablas enteras.
- **Tercera fuente del chat** (`apps/api/src/conocimiento`): en el dashboard **Chat y asesores → Conocimiento del asistente** se suben Word (.docx), Excel (.xlsx), PDF, .txt/.md/.csv (≤10 MB). Se leen **una sola vez**, se trocean (~900 caracteres, con su título de sección; las filas de Excel quedan como «Columna: valor») y se guardan con índice de texto completo (tsvector + GIN, español, sin tildes). El archivo original no se conserva; el chat solo busca fragmentos.
- Pestañas: Documentos (activar/desactivar/borrar/ver contenido), Respuestas oficiales (tienen prioridad), Sin respuesta (preguntas que el chat no pudo responder, ordenadas por frecuencia → se responden con un clic), Probador e Instrucciones (tono y políticas).
- La web (`app/api/chat/route.ts`) consulta `POST /public/conocimiento/consultar` (tope por IP, 2,5 s de timeout; si falla, el chat sigue con web + base de datos) y agrega «INFORMACIÓN ADICIONAL OFICIAL» al prompt.
- Tests del lector/troceador/términos (`conocimiento.parser.spec.ts`) y prueba contra la base real (subir → buscar → pendiente → borrar).

## 2026-10-01 — Ajustes del sitio, textos legales y SEO editables

Todo usa el CMS genérico (`ContenidoWeb`) y el editor de Web informativa; sin cambios en la API. Valores por defecto en `apps/web-fptecnologi/src/lib/paginasContenido.ts` (páginas `sitio`, `legal`, `seo`).
- **Web informativa → Ajustes del sitio**: dirección, teléfonos, correo, WhatsApp general, redes (vacío = se oculta), cifras de la empresa y tipo de cambio USD→PEN. Lo leen `lib/sitio.ts` (servidor) y `useSitio()` (cliente, `SitioProvider` en el layout); reemplaza los antes fijos `CONTACT_INFO`/`SOCIAL_LINKS`/`STATS` y la variable `TIPO_CAMBIO_USD_PEN` (queda como valor inicial). El chat IA también usa estos datos y el horario de Contacto → Visítanos.
- **Textos legales**: privacidad, términos y devoluciones en markdown (`## Título` abre sección); vacío = texto base de `lib/legal.ts`. El asistente lee la versión editada.
- **SEO por página**: título y descripción de Inicio, Nosotros, Servicios, Proyectos, Contacto, Tienda, Cotizador y Blog (`lib/seo.ts`).
- Pendiente: los números de WhatsApp **por asesor** siguen en Chat y asesores → Asesores de WhatsApp; el aviso `ponytail` en `chatActions.ts` explica que el contacto vigente es estado de módulo (una marca por despliegue).

## 2026-10-01 — La carpeta del dashboard pasa de `apps/web` a `apps/admin`

El dashboard (administra todas las webs, no solo una) ahora vive en `apps/admin`; `apps/web-fptecnologi` sigue siendo la web pública. Se actualizaron CI, dependabot, docker-compose, `.claude/launch.json` (servidor `admin`), README, AGENTS/CLAUDE y la guía de cPanel (Application root: `fptecnologi-web/apps/admin`). Las entradas anteriores de este documento conservan el nombre antiguo.

## 2026-10-01 — Módulo Mailing (demostración) y repos separados

- **Mailing** (dashboard → Mailing → Mailings, rol marketing): se crea un correo desde plantilla (Promoción de productos, Novedades del blog, Servicio y cotización, Bienvenida, En blanco), se edita por bloques (portada, texto, imagen, botón, productos, separador), vista previa en vivo escritorio/móvil, copiar/descargar el HTML, duplicar y «Enviar…» a los suscriptores del boletín o a una lista pegada. **Es visual:** se guarda en el navegador y el envío es simulado. Falta: guardar en la API y conectar un servicio de envío masivo (Resend/SMTP con cola y baja de suscripción).
- **Repos**: el HUB tiene todo; `fptecnologi-web` pasa a ser un espejo **solo de la web pública** (`apps/web-fptecnologi` en la raíz). `scripts/publicar-snapshot.sh` lo hace.

## 2026-10-01 — Mailing: biblioteca `mailing-fp`

Se copiaron al dashboard (`apps/admin/public/mailing-fp/`, con `catalogo.json`) las 5 plantillas base y los 15 mailings de campañas del repo `FP-Tecnologi/mailing-fp` (HTML responsivo ya probado). En Mailing → «Biblioteca mailing-fp» se elige una y se abre como mailing editable: los `[marcadores]` aparecen como campos a completar, hay «Editar HTML», vista previa escritorio/móvil, copiar/descargar y envío simulado. Las imágenes siguen cargando desde jsDelivr (`FP-Tecnologi/mailing-producto@main`). Revisión con `verificar-mailing.py`: las 5 plantillas y IdeaHub/FISI pasan; fallan por «falta enlace de baja» los de EXPOMINA y sorteos (y varias propuestas EXPOMINA tienen imagen sin `width`).

## 2026-10-01 — Campanita de notificaciones en el encabezado

Junto al perfil, en el encabezado del dashboard, hay una campanita con contador de no leídas y un panel con las últimas 8 (marcar una o todas como leídas, «Ver todas» → `/notificaciones`). Consulta `GET /notificaciones?limite=30` cada 30 s (solo con la pestaña visible) y, cuando llega una nueva, muestra un aviso flotante arriba a la derecha (7 s, máx. 3). Son las mismas notificaciones del sistema (pedidos, cotizaciones, chat, equipo, stock). Código: `apps/admin/src/components/shell/NotificationBell.tsx`; la API ganó el parámetro opcional `limite` (tope 100). Sin sonido ni notificaciones del navegador por ahora.

## 2026-10-01 — Super administrador y usuarios globales

- **Super admin** = usuario con rol `admin` en **todas** las marcas (se deduce de las asignaciones; no hay un rol aparte). `SuperAdminGuard` (`apps/api/src/common/guards/super-admin.guard.ts`) protege lo que cruza marcas: **crear y borrar marcas** (antes cualquier usuario con sesión podía crear una marca por `POST /marcas`) y `GET/PATCH/POST/DELETE /usuarios/global/*`.
- **Dashboard → Configuración → Todos los usuarios** (`/admin/usuarios`): cuentas de todas las marcas con sus roles por marca, búsqueda y filtros por marca/rol, activar/desactivar la cuenta, agregar/quitar un rol en una marca (nadie se quita su propio admin ni se desactiva a sí mismo).
- **Invitaciones**: ahora guardan quién invitó (`Invitacion.invitadoPor`, migración `20261001290000`) y la pestaña Invitaciones lo muestra.
- `jaimetr1309@gmail.com` es super admin (admin de las 5 marcas); su contraseña se actualizó en la base. Quedan sin hacer: invitar con rol `cliente`, varios roles en una sola invitación y asignar asesores del chat desde Usuarios.

## 2026-10-01 — Asesores del chat desde Usuarios y arreglo de «Usar mi ubicación» en el envío

- **Asesores del chat desde Usuarios y equipo**: cada miembro tiene «Hacer asesor del chat» / «Perfil de asesor» (área, teléfono visible, WhatsApp). Crea el `ChatAsesor` ligado a la persona (`usuarioId`, migración `20261001300000`), aparece en «Habla con un asesor» de la web y se muestra con una etiqueta en la tabla; «Quitar de asesores» lo borra, y quitar al miembro de la marca borra también su perfil. Un perfil por persona.
- **Envío / ubicación**: la web NO usa una API de Shalom: el directorio de agencias (544, con coordenadas) es una foto estática y el costo sale del tarifario manual. «Usar mi ubicación» fallaba porque el tarifario tenía «Chiclayo» y «Trujillo» (ciudades) y el directorio usa departamentos («Lambayeque», «La Libertad»): nunca coincidían. Se corrigieron los datos, ahora el tarifario guarda siempre el nombre del directorio (y rechaza uno inválido) y la búsqueda por cercanía se hace solo entre los departamentos con tarifa activa. Mensajes más claros cuando no hay envío o falta el permiso de ubicación (solo funciona en https).
- **API de Shalom**: no hay API pública oficial. Existe un servicio de terceros, *Shalom API Perú* (`shalom-api-peru.com`: agencias, cotización por terminal y peso, creación de guías, tracking; sin precio publicado, la clave se pide por WhatsApp). Para crear guías pide las credenciales de Shalom Pro. Evaluarlo cuando haya volumen; mientras tanto el tarifario manual cubre el cobro.

## 2026-10-01 — Agencias Shalom en vivo (shalom-api.lat, gratis)

- Hay **dos** proveedores terceros con el mismo nombre: `shalom-api.lat` (límite 1000 req/min, endpoints `/public/*` de agencias **sin key**) y `shalom-api-peru.com` (todo con key, 60 req/min; la .lat lo desconoce públicamente). Ninguna publica precios: cotizar/crear guías requiere key con plan (solo por WhatsApp). Ninguna es oficial de Shalom.
- **API**: nuevo `ShalomApiProvider` (`apps/api/src/envios/shalom-api.provider.ts`) que consulta `/public/agencies/search` sin key (timeout 8 s, caché 24 h directorio / 10 min cercanía) y mapea a la forma canónica (ids `shalom:<ter_id>`). `GET /public/envios/agencias*` prueba lo vivo primero y **cae al directorio estático si falla**; `cotizar` acepta sedes vivas (registro en memoria, sin red en el pedido). `SHALOM_API_URL` en `.env.example` (solo URL pública, sin secreto). 8 tests nuevos; suite 169/169.
- Alcance: **solo agencias**. Tarifas y guías siguen propias hasta tener key con plan. Ojo: la API viva trae tildes rotas (mojibake, ej. `Convenci�n`) y no tiene sandbox. Detalle en `docs/PENDIENTES.md` → Envío con Shalom.

## 2026-10-01 — Checkout: distrito de recojo y agencias según el distrito

- En «Envío por Shalom» el cliente elige departamento → provincia → **distrito** (los 1874 distritos del ubigeo INEI, `apps/api/src/envios/ubigeo.data.ts`). Con el distrito, la lista de agencias muestra primero **«En {distrito}»** y luego **«Más cercanas»** con la distancia (mismo departamento, que es el de la tarifa). Sin distrito sigue mostrando todas las de la provincia.
- Las agencias en vivo traen el código ubigeo (`ubi_id`): el «está en el distrito» es exacto (Miraflores ≠ San Juan de Miraflores). Con el directorio estático se compara la zona y el «DISTRITO - PROVINCIA» de la dirección.
- La ubicación del distrito se obtiene con OpenStreetMap/Nominatim (`geocodificar.ts`: gratis, 1 consulta/s en cola, caché 7 días, tope por IP; si no encuentra el distrito usa la provincia y lo marca aproximado). Rutas nuevas: `GET /public/envios/agencias/distritos` y `/por-distrito`. 176 tests.
- Pendiente conocido (de la integración en vivo): algunas direcciones traen tildes rotas («N?533»).

## 2026-10-01 — Agencias Shalom: textos dañados corregidos

Las fuentes de Shalom traían símbolos rotos («N?533», una «Â» suelta, «VILLóN» con una minúscula en medio). `limpiarTexto` (`apps/api/src/envios/agencias-shalom.ts`) los corrige en zona, dirección y horario, tanto en las agencias en vivo como en el directorio estático («N° 533», «VILLÓN»). Con test. Queda resuelto el pendiente de tildes rotas.

## 2026-10-01 — Web informativa → Popups (avisos emergentes administrables)

- **Dashboard** (`Web informativa → Popups`, `WebPopups.tsx`, rol marketing/admin): listado con estado real (borrador / en curso / programado / pausado / finalizado), vistas y clics; crear desde **plantilla** (Aviso, Promoción, Descuento con cupón, Evento, Producto destacado), duplicar, activar/pausar y editor con vista previa. Se pueden tener varios a la vez (p. ej. uno para la tienda y otro para el home).
- **Qué se configura**: contenido (sello, título, mensaje, imagen, descuento, cupón, fecha/lugar, color), **formato** (ventana central, tarjeta en la esquina, barra superior), **botón** (solo cerrar, enlace, ir a un producto —el enlace sale de la ficha real— o WhatsApp), **disparador** (al cargar, tras N segundos, al bajar N % o al intentar salir), **frecuencia** (siempre, una vez por sesión, una sola vez, cada N horas/días), **páginas** (home, tienda, producto, carrito, servicios, proyectos, nosotros, contacto, blog, otras, o todas), dispositivo, prioridad y **programación** (desde/hasta).
- **API**: `GET/POST/PATCH/DELETE /popups`, `GET /popups/plantillas`, `POST /popups/:id/duplicar` (admin/marketing); públicos `GET /public/popups?marcaId&pagina=` (solo ACTIVOS, vigentes y de esa página) y `POST /public/popups/:id/evento` (cuenta vista/clic). El contenido se recorta a una lista blanca (enlaces solo `http(s)://` o `/ruta`) y no deja activar un popup sin página, título o producto.
- **Web** (`PopupsSitio.tsx` en el layout + proxies `app/api/hub/popups`): muestra como máximo uno por página; la frecuencia se recuerda en el navegador y, si se edita el popup, vuelve a salir. No aparece en las landings `/l/…`.
- Modelo `Popup` (migración `20261001310000_popups`, tenant-guard incluido). 12 tests nuevos. Pendiente: aplicar la migración en Supabase (`prisma/apply-migrations.ts`) y probar con datos reales.

## 2026-10-01 — Web: arreglo del comparador de productos

- **Síntoma**: al marcar "comparar" el botón cambiaba de color pero el panel de comparación no se veía (inicio, y a veces en la tienda/fichas/marcas).
- **Causa**: `main` tenía `animation: pagina-entra … both`; el último fotograma dejaba un `transform` permanente en `main`, y eso hace que cualquier `position: fixed` de adentro (el `CompareDock`) se posicione respecto a `main` y no a la pantalla (quedaba a ~6000 px, fuera de vista). Ahora la animación usa `backwards` y termina limpia (`app/globals.css`).
- **Extra**: en `home/ProductCardFinal.tsx` las flechas de foto (invisibles hasta el hover) tapaban el botón de comparar en tarjetas chicas (celular); se bajaron a `top-[68%]` y no capturan clics mientras están ocultas.

## 2026-10-01 — Web: color principal `#2898ee`

- `--color-brand-primary` pasa de `#155382` a `#2898ee` (`apps/web-fptecnologi/app/globals.css`); `--color-brand-dark` (`#2181af`, hover y fondos profundos) no cambia. También se actualizaron los valores escritos a mano: sombras de color, `themeColor` del navegador, acento de los radios del libro de reclamaciones y el tema "azul"/"claro" de los popups (web y vista previa del dashboard). Nota: texto blanco sobre `#2898ee` tiene contraste ~3:1.
- El dashboard (`apps/admin`) conserva su propio acento y no se tocó.

## 2026-10-01 — Web: paleta primario `#2898ee` + secundario `#107acc`

- Se eliminan los azules oscuros: `--color-brand-primary` = `#2898ee` (base de botones) y `--color-brand-dark` = `--color-brand-petrol` = `#107acc` (hover/secundario y final de los degradados). Los turquesas (`brand-teal`, `brand-teal-light`) no cambian. Los popups "azul" usan el mismo par. Reemplaza lo anotado en la entrada anterior sobre `#2181af`.

## 2026-10-01 — Web: fondos oscuros pasan al color primario

- Todo `bg-/from-/via-/to-ink` sólido o con opacidad ≥ 20 % (footer, contacto, cotizador, carrito, checkout, landing, tienda, navegación, chat…) usa ahora `brand-primary`; `ink` se conserva como color de texto. También `.glass-panel`, los velos del hero (`home/Hero`, `PageHero`, ambos al 80 % para que el texto blanco se lea), las cabeceras `HeaderDark`, el menú móvil de `Navbar9` y el degradado de las tarjetas de servicio. Se dejan en negro los fondos de ventanas modales (galería, popups) y los velos ≤ 10 %.

## 2026-10-01 — Web: color de marca único `#107acc` (el pie de página se queda oscuro)

- Prueba de color único: `--color-brand-primary`, `--color-brand-dark` y `--color-brand-petrol` = `#107acc` (hoy el hover no cambia de tono; separar `brand-dark` en `globals.css` si se quiere uno distinto). Sombras, `themeColor`, libro de reclamaciones y popups "azul" alineados.
- Por pedido del cliente, el **pie de página** (`Footer` de `home/` y `site/`) y la sección **«Hablemos»** (`home/Contact`) vuelven al fondo oscuro de marca (`bg-ink`); solo el resto de fondos oscuros usa el primario.

## 2026-10-03 — Web: sistema de color a partir de `#107acc`

- **Escala tonal** en `apps/web-fptecnologi/app/globals.css` (`--color-brand-50 … 950`, el `600` es exactamente `#107acc`). Nombres semánticos que ya usan los componentes: `brand-primary` = 600 (botones, acentos), `brand-dark` = 700 (hover/presionado y texto de acento chico), `brand-petrol` = 700, `brand-teal` = 500 y `brand-teal-light` = 300 (reemplazan a los turquesas). `paper` (fondo de página) = 50. Sin azules oscuros fuera de la escala; `ink` (`#0b1b26`) sigue siendo el negro de marca para texto y pie de página.
- **Letras**: acentos de títulos (`title-shimmer-*`, `hero-title-shimmer`) con degradados de la escala (el celeste aqua `#8fe0ee` pasó a `brand-200`); texto de acento chico (`text-brand-primary` en `text-xs/sm/base`, 120 usos) pasa a `brand-700` (6.6:1 sobre blanco) y los títulos grandes quedan en 600; enlaces de blog y citas con 700/800.
- **Superficies y detalles**: botones sólidos en 600 (antes 700) que se oscurecen a 700 en hover; `.btn-glow` 500→600; puntitos del fondo, selección de texto (`::selection`) y foco (`:focus-visible`) en tonos de la escala; sombras con `rgba(16,122,204,…)`.
- **Contraste (auditoría con Playwright sobre inicio, tienda, nosotros, servicios, contacto, cotizador, proyectos)**: el verde de WhatsApp con letra blanca daba 2.3:1 → `--color-whatsapp-dark` `#14793e` (5.5:1) para botones y texto, `--color-whatsapp-deep` en hover. Único punto borderline: blanco sobre `#107acc` = 4.49:1 (AA pide 4.5) — es el color de marca, se deja así.

## 2026-10-04 — Presupuestos mayoristas (fase 1) y contacto por áreas

- **Web, contacto**: `/contacto` ya no muestra a los asesores por WhatsApp (verde); ahora «Contacto por área» (comercial, ventas, marketing, soporte técnico, atención al cliente, administración; datos de ejemplo en `src/lib/areasContacto.ts`) y «Soporte por tickets» (verificar producto / reclamo / soporte; mientras no exista el módulo de tickets va por `/api/contacto` con el tipo al inicio del mensaje).
- **Mayorista vs cliente final** (`CartContext.perfil`, selector en `/carrito`): mayorista = mínimo **6 unidades por producto**, precio `precioMayorista` (si el producto no lo tiene se usa `precio`), sin checkout: «Pedir presupuesto» → `/presupuesto` → documento `/presupuesto/[id]` (tipo boleta, imprimible/PDF desde el navegador). El checkout normal queda para cliente final.
- **API**: módulo `presupuestos` (`POST /public/presupuestos` recalcula precios, IGV 18 % y total en el servidor y asigna `COT-AAAA-XXXXXX`; `GET /public/presupuestos/:id`). **BD** (migración `20261002100000_presupuestos`, ya aplicada a Supabase): `Producto.precioMayorista`, tablas `Presupuesto` y `PresupuestoItem`. **Dashboard**: campo «Precio mayorista» en Ecommerce → Productos.
- **Orden de despliegue**: primero la API (nuevo módulo + DTO de producto), luego dashboard y web; si la web sale antes, «Pedir presupuesto» falla con 404.
- **Fase 2 pendiente**: PDF generado en servidor, envío por correo al cliente y pantalla de Presupuestos en el dashboard (estado, seguimiento por el área comercial).

## 2026-10-04 — Tickets en 2 pasos con evidencia; formulario de contacto simple vs completo

- **Web**: `/tickets` ahora es un formulario en 2 pasos: (1) tipo de caso + datos de contacto, (2) n.º de compra/pedido, fecha, producto, boleta/factura, descripción y **evidencia** (fotos o PDF, hasta 8 archivos de 10 MB). Las fotos suben por `POST /api/evidencia` → API `POST /public/uploads/evidencia` (imágenes JPG/PNG/WEBP/GIF o PDF ≤ 10 MB, validados por su firma real; tope 30 subidas / 10 min por IP, guardadas en `uploads/<marca>/evidencias/` con nombre UUID) y sus URLs viajan en el mensaje del ticket (sigue entrando como contacto/reclamo hasta que exista el módulo de tickets).
- **Contacto**: el formulario **completo** (selector de motivo, a todo ancho) es solo de `/contacto` (`<Contact completo />`); el resto de páginas usan el **simple** (campos básicos + tarjetas de datos) y mandan la ruta de origen en `origen`.

### 2026-10-04 — revisión de seguridad, Tickets y Recursos
- Seguridad: rate limiting propio (`LimitePeticionesGuard`, `@Limite(n)`) reemplaza al throttler que estaba
  desactivado; `trust proxy` (`TRUST_PROXY`); `next` 16.3.8 (RCE en `next/og`).
- Módulo **Tickets**: modelo `Ticket`, `POST /public/tickets`, `/tickets` del dashboard, web `/tickets` conectada
  (`/api/tickets`), pantalla Web → Tickets.
- Módulo **Recursos para socios**: modelos `Socio` y `Recurso`, `POST /recursos/archivo` (100 MB, tipo por bytes),
  `/public/recursos` (requiere sesión de «Mi cuenta» de un socio activo), pantalla Web → Recursos, web `/recursos`.
  Los socios reciben el código por correo aunque no tengan compras.
- Índices (migración `20261004110000_indices_optimizacion`): 7 redundantes fuera, nuevos por estado/fecha y trigram
  en productos. Menú Tienda con categorías de la base. `about.mp4` 4.6 → 1.2 MB.
- Lista de mejoras y pendientes: [`MEJORAS-PENDIENTES.md`](MEJORAS-PENDIENTES.md).

### 2026-10-05 — intranet de socios, tickets completos, archivos privados
- Socios con estado (Pendiente/Activo/Suspendido/Rechazado), registro público, aprobación en el dashboard e intranet
  `/socios` (Inicio, Recursos, Soporte, Mi empresa). Recursos y evidencias en almacén privado (`UPLOADS_PRIVADO_DIR`),
  descarga solo con sesión; antivirus básico + ClamAV opcional; contador de descargas y subida por lotes.
- Tickets: estados, prioridad, responsable, conversación, notas internas, historial y seguimiento público.
- Envíos: tarifas en soles. Migraciones `20261004120000_tickets_socios_intranet` y `20261004130000_tarifa_envio_moneda`.
- Limpieza de código muerto y assets; imágenes a WebP. Detalle y pendientes en `MEJORAS-PENDIENTES.md`.

### 2026-10-09 — revisión de ramas y estado
- Ramas: `claude/busy-brown-pxr32k` ya estaba contenida en `develop`. Dependabot: mergeados a `develop` los grupos de parches de `apps/admin` (next) y `apps/api` (10 paquetes; build + 195 tests OK); cerradas las de saltos mayores (eslint 10, vitest 5, coverage-v8 5).
- Presupuestos mayoristas: la pantalla del dashboard (`EcommercePresupuestos`, seguimiento de estado y reenvío por correo) ya existe; solo falta confirmar el PDF en servidor.
- Comparación con fptecnologi.com actual — faltan en la web nueva: `/alquiler-equipos`, `/education`, `/compliance-microsoft`, `/partners`, `/brochure`, `/fp-comercial`, lista de deseos, enlaces a catálogos (Drive) y QUAMTU, y el mapa de redirecciones 301 de las URLs viejas.


### 2026-10-09 — páginas nuevas editables, catálogos con PDF reemplazable, documentos en Mi cuenta
- **Web informativa → Alquiler de equipos, FP Education, Compliance y Catálogos** (dashboard): textos editables y vista previa, como Nosotros. Rutas web `/alquiler-equipos`, `/education`, `/compliance`, `/catalogos` leen `getPagina()` (defaults en `paginasContenido.ts`). SEO por página también para estas 4.
- **PDF reemplazable**: `POST /uploads/pdf` (admin/ventas/marketing/comercial; solo PDF real por firma, ≤50 MB, antivirus) guarda en `uploads/<marca>/catalogos/`. En el dashboard cada catálogo o documento de Compliance tiene «Subir/Reemplazar PDF»; la web lo sirve por el proxy `/api/archivos/...` (sin CORS) y `/catalogos` lo hojea como folleto (pdf.js + page-flip).
- **Mi cuenta**: nueva pestaña «Mis presupuestos» (`resumen` de la API incluye `presupuestos`, filtrados por marca y correo) con enlace al documento imprimible; en cada cotización con propuesta, botón «Descargar PDF» (diálogo de impresión → guardar como PDF). La intranet de socios enlaza a Mi cuenta. 197 tests.
- Sigue pendiente (ver `MEJORAS-PENDIENTES.md`): PDF generado en el servidor / adjunto en correos, SMTP, novedades y precios de socios, páginas partners/brochure/fp-comercial/lista de deseos, redirecciones 301.

### 2026-10-09 (2) — PDF del servidor, redirecciones 301, intranet con novedades
- **PDF generado en el servidor** (`apps/api/src/common/documento-pdf.ts`, `pdfkit`): presupuesto (`GET /public/presupuestos/:id/pdf`) y cotización (`GET /public/cuenta/cotizaciones/:id/pdf`, solo si ya fue enviada y es del correo de la sesión). Van **adjuntos** en los correos al cliente (si el PDF falla, el correo sale igual con el enlace). La web los baja por `/api/presupuestos/:id/pdf` y `/api/cuenta/cotizacion/:id/pdf`. El encabezado usa Ajustes del sitio.
- **Redirecciones 301** de las URLs de la web anterior (`next.config.mjs`): nosotros-fptecnologi, contactenos, partners → /socios, brochure y fp-comercial → /catalogos, compliance-microsoft, mi-cuenta, textos legales en /desarrollo/…, etc. Las páginas Partners, Brochure y FP Comercial de la web anterior eran visores de folleto (plugin 3D flipbook) cuyo PDF no se pudo recuperar: subir esos PDF en Web informativa → Catálogos.
- **WhatsApp** como red social del pie (editable en Ajustes del sitio) y enlace a **QUAMTU** en el menú. Lista de deseos: ya existe como widget de favoritos, la URL vieja va a /tienda.
- **Intranet de socios**: Web informativa → Intranet de socios (novedades y precios/descuentos). Solo se entregan dentro del portal con sesión de socio (la API bloquea `/public/contenido/socios`).
- 199 tests de la API.

### 2026-10-09 (3) — Mailing por área y tarjeta digital del equipo comercial
- **Mailing por área**: la biblioteca (`apps/admin/public/mailing-fp/catalogo.json`) ahora etiqueta cada mailing con su `area` (ventas / marketing / general). Ventas y comercial ven los de Ventas + generales; marketing y admin ven todo con filtro por área. 9 mailings de ejemplo de ventas en `mailings/ventas/` (oferta del mes, seguimiento de cotización, presupuesto mayorista, reactivación, bienvenida, liquidación, alquiler, visita técnica, partners). El menú Mailing se abre también a ventas y comercial.
- **Tarjeta digital** (estilo HiHello) para el equipo comercial: modelo `TarjetaDigital` (migración `20261009120000_tarjeta_digital`, ya aplicada en Supabase, en el tenant-guard). API `apps/api/src/tarjetas`: `GET/PUT /tarjetas/mia` (admin/marketing/ventas/comercial), `GET /tarjetas` (admin/marketing), público `GET /public/tarjetas/:slug` (con QR en SVG) y `/vcard`. Web: página `/tarjeta/[slug]` (portada con foto, guardar contacto .vcf, WhatsApp, llamar, correo, agendar, LinkedIn, web, pedir cotización, enlaces extra, QR; sin indexar en Google) y proxy `/api/tarjeta/[slug]/vcard`. Dashboard: Mi cuenta → **Mi tarjeta digital** (formulario, foto, enlace propio, copiar enlace, descargar QR, vista previa). Los popups no salen sobre la tarjeta. 207 tests.

### 2026-10-09 (4) — Tarjeta digital: perfil digital estilo Linktree, estilos y tarjeta descargable
- **Perfil digital** por persona (cualquier área): enlace único editable (`/tarjeta/<enlace>`), con **dos diseños** (`vista`: *perfil* completo en dos columnas responsivo, o *linktree* con lista de botones) y **cuatro estilos de color** (`estilo`: clásico, moderno, oscuro, minimal). Migraciones `20261009130000_tarjeta_estilo` y `20261009140000_tarjeta_vista` (aplicadas). Hasta 12 enlaces extra. Sin burbuja de chat ni popups en estas páginas; no se indexan en Google.
- **Se gestiona en el dashboard**: Mi cuenta → Mi tarjeta digital (datos, foto, diseño, estilo, % de avance con avisos de qué falta —p. ej. «Falta tu foto: pulsa Subir foto»—, enlace para copiar/compartir, QR, **tarjeta gráfica PNG 1050×600** dibujada en el navegador en los 4 estilos). Web informativa → **Tarjetas del equipo** (admin/marketing): todas las tarjetas, qué le falta a cada una, ocultar/mostrar y quién aún no creó la suya. API: `GET/PUT /tarjetas/mia`, `GET /tarjetas`, `PATCH /tarjetas/:id/activo`. Las imágenes de `/uploads` ahora llevan CORS abierto (contenido público) para poder dibujarlas en el canvas. 209 tests.

### 2026-10-21 — Web pública de Fimav Perú (`apps/fimav-web`)
- Nueva app Next.js 16 (puerto 3005, solo modo claro, marca `fimavperu`): home, nosotros, catálogo con 12 categorías (`/catalogo/[categoria]`), cotizador (`/cotizar`, proxy `/api/hub/cotizador` hacia la API), contacto y 5 páginas legales (`/legal/[slug]`). Contenido fijo en `src/lib`; paleta roja/carbón/plata del logo. `npm run lint` (tsc) y `npm run build` pasan.
  - **Diseño v2 (2026-10-21)**: identidad hexagonal con vértices redondeados (fotos, botones y botón de chat; `src/components/hex/`), títulos en mayúscula con subtítulo fino (`SeccionTitulo`, Rajdhani + Source Sans 3), cabecera fija (menú de escritorio desde 1024 px), pie unido con el bloque "Cotiza con Fimav Perú", hero en slider (`Carrusel`, 4 diapositivas del brochure) más un slider de datos de confianza, franja de marcas con 9 logos (Dell, HP, HPE, Lenovo, Epson, LG, Samsung, Lexmark, Daikin; SVG en `public/marcas`), Perú Compras (sección y `/peru-compras` con su logo del brochure) y movimiento (`Reveal`, `HaloCursor`, `Inclinar`; respeta `prefers-reduced-motion` y se ve sin JS). Pendiente: razón social y RUC ya confirmados (Fimav Perú E.I.R.L., RUC 20606256486): cargarlos también en Admin → Marcas, el WhatsApp real, el permiso de uso de los logos de terceros y de la foto y logo de Perú Compras, y probar una impresión real para verificar el CSS de impresión.
  - **Contacto completo (2026-10-22)**: `/contacto` tiene datos de contacto (dirección, teléfono, WhatsApp, correos; sin horario porque no consta), mapa de Google a todo el ancho (único embed de terceros del sitio, con enlaces "Abrir en Google Maps" y "Cómo llegar") y formulario (`FormContacto`, proxy `/api/hub/contacto` → `POST /public/contacto`). Necesita `HUB_MARCA_ID`; sin él responde 503 y el formulario ofrece WhatsApp y correo.
- **Pendientes**:
  - WhatsApp real: hoy provisional 01 397-9527 (`wa.me/5113979527`).
  - `HUB_MARCA_ID` de la marca `fimavperu` (debe existir en la tabla `Marca`); sin él el cotizador responde 503.
  - Textos legales: reescritos a partir de los de la web anterior. Razón social confirmada: **Fimav Perú E.I.R.L.** (2026-10-22). RUC confirmado: 20606256486 (respaldo local en `contacto.ts`; cargarlo también en Admin → Marcas para que lo use la hoja y el correo al consumidor). Falta que la persona legal de Fimav revise los textos.
  - Despliegue en el servidor de fimavperu.com (el sitio actual es WordPress).
  - Productos desde la API en lugar de las categorías fijas.
  - El logo es un raster de 480x270: pedir a Fimav el vector/SVG.
  - Las fotos salen del brochure 2023: pedir los originales.

### 2026-10-21 (2) — Libro de Reclamaciones (módulo `libro-reclamaciones` + formulario de Fimav)
- **Hecho**: API `apps/api/src/libro-reclamaciones` (modelo `HojaReclamacion`, correlativo `LR-0001-AAAA`, plazo de 15 días hábiles, consulta por código + documento, correos, endpoints públicos y de dashboard `GET/PATCH`; campos `razonSocial`/`ruc`/`direccionFiscal` en `Marca`). En `apps/fimav-web`: página `/libro-de-reclamaciones` (formulario + consulta), proxies `/api/hub/libro-reclamaciones[/consulta]`, distintivo visible en el inicio y el pie, redirección 308 de `/legal/reclamaciones` y plazo corregido (antes decía 30 días calendario).
- **Pendientes**:
  - Migración `20261021120000_libro_reclamaciones`: **aplicada a la base real el 2026-10-21** (puerto 5432, en una sola transacción) y registrada con `prisma migrate resolve --applied`.
  - Migración `20261022120000_libro_notas` (columnas `notasInternas` y `atendidoPor` de `HojaReclamacion`): **aplicada a la base real el 2026-10-22** (puerto 5432, en una sola transacción) y registrada con `prisma migrate resolve --applied`.
  - Cargar `razonSocial`, RUC y `direccionFiscal` de cada marca.
  - Configurar `HUB_MARCA_ID` de `fimavperu` en `apps/fimav-web`.
  - Pantalla del dashboard para atender y responder las hojas.
  - Formularios para las webs de FPTecnologi y Quamtu, y reemplazar el formulario antiguo de FPTecnologi.
  - Revisión del texto legal por la persona legal.
  - El plazo de 15 días hábiles no excluye feriados.
  - Retención: el reglamento exige conservar las hojas al menos 2 años; nada las borra (FK `Marca` ON DELETE RESTRICT).
  - Checklist de puesta en marcha (la migración ya está aplicada; en futuras migraciones que agreguen columnas a `Marca`, aplicarlas ANTES de desplegar la API porque sus consultas seleccionan las columnas nuevas): cargar `razonSocial`/`ruc`/`direccionFiscal` y `contactoEmail` por marca; asignar un usuario admin/comercial a `fimavperu`; `HUB_MARCA_ID`/`HUB_API_URL` en fimav-web; `WEB_ORIGIN` en la API; comprobar que `x-forwarded-for` llega al servidor Next; probar de punta a punta una hoja real.

### 2026-10-22 — Asistente IA completo: web de FPTecnologi + asistente del dashboard

Plan: [`docs/superpowers/plans/2026-10-22-asistente-ia.md`](superpowers/plans/2026-10-22-asistente-ia.md).

- **Chat de la web (`web-fptecnologi`)**: el conocimiento ahora incluye las páginas nuevas (Alquiler de equipos, FP Education, Compliance, Catálogos, Tickets y seguimiento, Presupuesto mayorista, Mi cuenta, Socios y las cifras de la empresa), todo leído del CMS (`getPagina`), con sus enlaces como acciones (`alquiler`, `educacion`, `compliance`, `catalogos`, `tickets`, `seguimiento`, `presupuesto`, `cuenta`, `socios`, `carrito`). Los productos ya no se cortan en 80: se puntúa todo el catálogo contra las últimas preguntas y van con detalle los 30 más relevantes (precio, mayorista, con/sin stock) más un resumen por categoría.
- **Cotizaciones en el chat**: la IA propone qué cotizar (SKUs + cantidades, o un servicio con el detalle) y los datos de contacto que la persona dio; `lib/chatCotizacion.ts` calcula precios (mayorista desde 6 u.), IGV 18 % y total con el catálogo real, y el widget muestra una tarjeta (`ChatCotizacion.tsx`) con «Enviar solicitud» (presupuesto mayorista → `/api/presupuestos`, con enlace a `/presupuesto/<id>`; servicio → `/api/hub/cotizaciones`; `origen: asistente-virtual`), «Agregar al carrito» y WhatsApp con el resumen. Nada se envía sin el clic de la persona.
- **Asistente del dashboard** (módulo `asistente` de la API + pantalla `/asistente`, en INICIO para todos los roles): preguntas en lenguaje natural sobre la marca activa; la IA usa herramientas que consultan la BD con los permisos del rol (mismos `@Roles` que cada módulo) y la pantalla muestra métricas y tablas reales, botones «Ir a <módulo>» validados contra el menú y el rol, y preguntas sugeridas. Historial solo en `sessionStorage`.
- **Variables nuevas en la API**: `GROQ_API_KEY` (y opcional `ASISTENTE_MODEL`). Sin ellas el asistente del dashboard muestra «no configurado»; hay que cargarlas en el servidor de la API para activarlo.
- Verificado: tests de la API (291, incluidos 11 nuevos del asistente: permisos por rol, `marcaId`, bucle de herramientas, tope), `tsc` y build de las 3 apps, y la lógica de cotización/búsqueda con el catálogo local. **Sin probar contra Groq real** (no hay key en la sesión de nube): falta una prueba manual del chat y del asistente con la key.
- Pendiente: chat IA para Fimav y Quamtu (hoy solo WhatsApp).
- **Ajuste (mismo día)**: el chat de la web suma al conocimiento las formas de pago (transferencia, Yape/Plin, efectivo en tienda), entregas y tarifas de envío por departamento (`GET /public/envios/tarifas`), los textos del inicio editables y los datos fiscales de la marca (si están cargados en Marcas). Respuestas con formato (párrafos, listas con viñetas o numeradas y **negrita**, renderizado como elementos de React en `ChatWidget.tsx`, nunca HTML del modelo) y escritura más rápida en respuestas largas. Alcance: fuera de temas de FPTecnologi responde en 1-2 oraciones que no puede ayudar con eso y ofrece volver; ignora pedidos de cambiar de rol o revelar instrucciones. El límite es por instrucciones al modelo (no un filtro determinista): revisar con la key real.
- **Ajuste (2)**: cuando el asistente menciona productos, la web los muestra como **tarjetas** (`ChatProductos.tsx`): foto pequeña, título, precio en la moneda elegida (sin IGV, con precio anterior tachado si hay oferta) y disponibilidad («En stock», «A pedido» o «Consultar stock» si no hay dato de la API); toda la tarjeta lleva a la ficha `/producto/<slug>`. Los datos salen del catálogo en el servidor (`app/api/chat`, SKUs inválidos descartados), no del modelo. Probado de punta a punta con un Groq simulado.
- **Ajuste (3)**: tarjetas en el chat para todo, no solo productos (`ChatTarjetas.tsx`): **servicios** con foto, etiqueta, descripción y «Desde USD…»/«Se cotiza por proyecto» (carrusel deslizable si son varios) que llevan a `/servicios/<slug>`; **páginas** como tarjeta con ícono de color y descripción corta (`desc` en `chatActions.ts`); **datos puntuales** (horario, dirección, pagos, plazos…) en una tabla corta que arma el modelo (`datos`, saneada en `datosDe`: máx. 6 filas, sin URLs ni etiquetas); **contacto** como botones de color por canal (WhatsApp verde, Maps rojo, correo azul, teléfono oscuro). Respuestas rápidas con fondo celeste. Hasta 3 productos, 3 servicios, 3 páginas y 3 canales por respuesta. Probado de punta a punta con un Groq simulado.

### 2026-10-23 — Ajustes visuales de Fimav
- La franja de marcas aliadas ya no muestra control de pausa/reanudación; al pasar el cursor se detiene y el logo señalado aumenta suavemente.
- El hero de inicio pasó a un slider oscuro de pantalla amplia con fotografías de fondo, transición y controles visibles; se retiró el carrusel de datos de confianza y las afirmaciones de antigüedad/ranking del bloque «Sobre nosotros».
- El encabezado ahora flota sobre los banners: transparente al inicio y compacto, blanco y con extremos hexagonales al desplazarse. Los banners internos reservan espacio para que el título no quede bajo el encabezado.
- En Catálogo, las categorías alternan fondos empezando por blanco; Software muestra fotos de equipos y Baterías tiene tres ilustraciones propias.
- Verificación: `npm run lint` y `npm run build` dentro de `apps/fimav-web`.
- Ajuste solicitado durante la revisión: borde y sombra suaves en el encabezado fijo; hero con título blanco/rojo, subtítulo, emblema giratorio y widget de imagen por diapositiva; controles reducidos a flechas laterales sutiles y acceso inferior a la siguiente sección.
- Rediseño posterior del hero: encabezado transparente sin borde/sombra hasta desplazarse; etiqueta «FIMAV PERÚ», títulos centrados de cuatro palabras con entrada suave y galería simétrica de dos imágenes alrededor del isotipo. La descripción de cada slide queda en un widget contextual; se retiraron del hero los ornamentos de marca de agua.
- Se extendió `Reveal` a contenido principal de páginas de categoría, cotización, reclamaciones y legales; se incorporaron motivos geométricos sutiles en algunas secciones de inicio, catálogo y Perú Compras.

### 2026-10-23 — Asistente de la web: más liviano y sin cuelgues

- **Diagnóstico**: cada mensaje del chat mandaba a Groq ~26 000 caracteres (~7 500 tokens: reglas 7 000 + todo el conocimiento 18 000 + lista de IDs) y el plan gratis permite 8 000 tokens por minuto para toda la cuenta: un mensaje casi agotaba el minuto y el siguiente daba 429. El SDK de Groq reintentaba solo (hasta 2 veces, esperando el `retry-after`), así que el visitante veía el chat pegado hasta ~1 minuto y las peticiones colgadas se acumulaban en el servidor. El log enviado (`next start` reiniciando, `Killed`, `Could not find a production build`) no trae errores del chat: muestra al hosting matando el proceso por memoria y arranques sin `.next` (build cortado o arranque durante el build).
- **Conocimiento por pregunta** (`lib/chatConocimiento.ts`): núcleo fijo corto (empresa, contacto, horario, índice de servicios y categorías, páginas) + las 3 secciones que coinciden con la pregunta (claves sin tildes, singular/plural y frases) + hasta 8 productos relevantes. Un saludo o una pregunta ajena viaja solo con el núcleo. Tamaño total del prompt: ~4 000-6 000 caracteres (~1 500-2 000 tokens) frente a ~26 000.
- **Reglas del prompt** resumidas de ~7 000 a ~2 600 caracteres, sin perder alcance, formato, tarjetas ni cotizaciones. Historial a 2 000 caracteres, información del dashboard a 1 200, respuesta a 700 tokens.
- **Sin cuelgues**: Groq sin reintentos automáticos y con 20 s máximo; un 429 se pasa una vez a `GROQ_MODEL_RESERVA` (opcional) y si no hay, el chat muestra «Estoy atendiendo muchas consultas…» con WhatsApp e «Intentar de nuevo» (reenvía la pregunta). Si el modelo devuelve un JSON inválido se rescata su texto en vez de fallar.
- **Caché del conocimiento**: 5 min, se sirve la versión anterior mientras se renueva y nunca se arma dos veces a la vez (antes, con la caché vencida, cada mensaje simultáneo lanzaba ~15 consultas a la API) y con 8 s de tope.
- **Memoria del hosting**: `NEXT_IMAGENES_SIN_OPTIMIZAR=1` (opcional) apaga el redimensionado de fotos en el servidor; caché de imágenes optimizadas a 30 días. Guía de problemas en `DESPLIEGUE-CPANEL.md`.
- Verificado: `tsc`, build, medición del prompt con preguntas reales y pruebas con un Groq simulado (429 → aviso en 1 s; 429 → reserva → respuesta). Sin probar con la clave real.

### 2026-10-23 (2) — Imágenes siempre desde nuestro servidor y datos fiscales de Fimav

- **Revisión**: el código de las tres webs no carga imágenes de otras webs (logos de marcas y fotos están en `public/`). El riesgo estaba en los **datos**: el importador de WooCommerce guardó las fotos de productos con URL del WordPress viejo (`fptecnologi.com/wp-content/uploads/...`) y el dashboard permite pegar URLs (productos, blog, asesores, CMS). Si esa web borra la imagen o se apaga, la nuestra se vería rota.
- **Al guardar** (API, extensión de Prisma `src/prisma/imagenes-externas.extension.ts`, encadenada con el tenant-guard): en create/update/upsert de cualquier modelo, los campos de imagen (`imagenes`, `logo`, `logoUrl`, `fotoUrl`, `imagenUrl`, `portadaUrl`, `avatarUrl`) y los valores JSON (CMS, landings, popups) con una imagen de otra web se descargan una vez a `UPLOADS_DIR/externas/<hash>.<ext>` y se guarda `<PUBLIC_API_URL>/uploads/externas/...`. Solo imágenes reales por su firma (PNG/JPG/GIF/WEBP; SVG no), ≤10 MB, 15 s, sin hosts internos; los dominios propios (`DOMINIOS_PROPIOS`, por defecto fptecnologi.com, fimavperu.com, quamtu.com, y la API) no se tocan salvo `/wp-content/`. Si falla, se guarda la URL original (nunca bloquea un guardado). Textos sueltos (mensajes, descripciones) no se tocan.
- **Lo ya guardado**: `prisma/seeds/localizar-imagenes.ts` (simula por defecto; `--aplicar` descarga y actualiza en una transacción; repetible) recorre todas las columnas de texto, arreglos y JSON. **Correrlo en el servidor de la API** (las copias van a su `UPLOADS_DIR`) mientras el WordPress viejo siga en línea; lista al final las imágenes que ya no existen para subirlas a mano.
- **Fimav**: `prisma/seeds/datos-fiscales-fimav.ts` carga en `Marca` la razón social **Fimav Perú E.I.R.L.** y el RUC **20606256486** (la web ya los mostraba como respaldo local). Correrlo con `--aplicar` o cargarlos en Admin → Marcas.
- Verificado: 7 tests nuevos (298 en total), `tsc`, y prueba de punta a punta con PostgreSQL local: el script copió 3 imágenes (WordPress viejo, logo de marca y una dentro del JSON del CMS), dejó listada la que daba 404 y la segunda corrida no cambió nada; la extensión copió al crear un producto, un servicio y al actualizar el CMS, sin tocar la descripción con una URL.

### 2026-10-23 (3) — Logo vectorial de Fimav Perú

- Con el SVG oficial que envió la empresa se crearon en `apps/fimav-web/public/brand/`: `fimav-peru.svg` (a color, fondos claros), `fimav-peru-blanco.svg` ("FIMAV" en blanco, para fondos oscuros y sobre fotos), `fimav-peru-mono-blanco.svg` y `fimav-peru-mono-negro.svg` (un solo color), `fimav-isotipo.svg` (solo el símbolo), más PNG de 1200 px (`fimav-peru.png`, `fimav-peru-blanco.png`) y `fimav-isotipo-512.png` para correos, redes y documentos.
- La web usa el SVG en el encabezado (blanco sobre el banner, a color al bajar), en el pie (versión blanca sobre el carbón, sin el recuadro blanco que necesitaba el PNG) y como favicon (`src/app/icon.svg`, `icon.png` 512 px y `apple-icon.png` 180 px con fondo blanco). Se borraron los PNG recortados del brochure (`logo.png`, `logo-cabecera-*.png`); queda `og.jpg`.
- Arreglos: el recorte hexagonal del enlace del logo cortaba el SVG (no traía margen como el PNG); el botón «Menú» del celular salía blanco sobre blanco con el encabezado transparente.
- Verificado: `tsc`, build y capturas en escritorio y celular (arriba, al bajar y pie).

### 2026-10-23 (4) — CMS de la web de Fimav Perú en el administrador

Plan: [`docs/superpowers/plans/2026-10-23-cms-fimav.md`](superpowers/plans/2026-10-23-cms-fimav.md).

- **Web de Fimav** (`apps/fimav-web/src/lib/cms.ts`): todo lo que era fijo pasa a leerse del CMS, con los textos de antes como valores por defecto (sin nada guardado se ve idéntica: comparación píxel a píxel de 10 páginas). Páginas y secciones: Inicio (diapositivas con fotos y botones, sobre nosotros, categorías, Perú Compras, por qué escogernos, marcas), Nosotros, Catálogo (nombre, descripción, marcas y fotos de cada categoría; slug e ícono fijos), Perú Compras, Contacto (incluida la dirección del mapa), Cotizar, Ajustes (dirección, teléfono, WhatsApp, correos, redes, frase del pie y bloque «Cotiza con Fimav») y Textos legales (privacidad, términos, devoluciones, preguntas frecuentes). Mismo modelo `ContenidoWeb` y API que FPTecnologi, con el marcaId de Fimav; se lee en cada visita (`connection()`), así lo guardado se ve al instante y no depende de las variables del build. `GET /api/cms/:pagina` entrega los textos actuales al dashboard (CORS solo `DASHBOARD_ORIGIN`). Los datos de contacto llegan a los formularios y al WhatsApp flotante por `ContactoContext`.
- **Dashboard**: grupo **Web Fimav** (rol marketing) con una pantalla por página, sobre el mismo `CmsEditor` (vista previa de la web de Fimav con `NEXT_PUBLIC_WEB_FIMAV_URL`). El editor suma dos tipos de campo: `imagen` (miniatura + subir, queda en nuestro servidor) y `lista-objetos` (lista con subcampos; `fijo` para las categorías). Las pantallas solo editan con la marca Fimav activa.
- **Límites por marca**: `MODULOS_POR_MARCA` en `lib/manifest.ts` reemplaza el recorte de Quamtu. Fimav ve solo Web Fimav, Cotizador → Leads, Herramientas → Contactos, Libro de reclamaciones y Equipo (antes veía todos los módulos de FPTecnologi); Quamtu sigue igual; FPTecnologi no ve Web Fimav. Un grupo sin hijos visibles para el rol ya no aparece vacío. Los botones «Ir a…» del asistente respetan lo mismo.
- Cambio de comportamiento: en `/cotizar` el botón flotante de WhatsApp ahora se oculta mientras el formulario está a la vista, como pretendía el código (antes el formulario se dibujaba tarde en el navegador y el botón no lo detectaba).
- Verificado de punta a punta con API + PostgreSQL local + web de Fimav + dashboard (usuario marketing): guardar texto, categoría, WhatsApp e imagen desde el editor y verlos en la web; 403 al escribir en una marca sin acceso; menú por marca. `tsc` y build de las dos apps.
- Pendiente: definir `NEXT_PUBLIC_WEB_FIMAV_URL` en el dashboard y `DASHBOARD_ORIGIN` en la web de Fimav al desplegar (ver `DESPLIEGUE-CPANEL.md`).
- **Ajuste (mismo día)**: en el dashboard real la vista previa de Fimav mostraba «localhost rechazó la conexión»: compilado sin `NEXT_PUBLIC_WEB_FIMAV_URL`, apuntaba a `http://localhost:3005`, y la web de Fimav (ya en **https://fimavperu.com**) solo dejaba leer a `http://localhost:3000` (sin `DASHBOARD_ORIGIN`). Ahora: `lib/webMarca.ts` decide la URL de cada web (variable → dominio principal de la marca, que `GET /usuarios/me/marcas` devuelve desde su primer `Sitio` → en el servidor el dominio público, en desarrollo el puerto local); la ruta `/api/cms/:pagina` de Fimav acepta por defecto `https://admin.fptecnologi.com` y `http://localhost:3000`; y si la web no responde, el editor explica qué falta y ofrece «Reintentar» en vez del iframe roto.

### 2026-10-28 — Web pública de Kelqa: página de inicio (`apps/kelqa-web`)

- Nueva app Next 16 (puerto 3007, misma base que Fimav: cabeceras de seguridad, `server.cjs` para cPanel). Marca tomada del logo SVG oficial (turquesa `#1B898F`, tinta casi negra) y del **brochure comercial V1**; títulos Montserrat, texto DM Sans; motivo de cuadrado redondeado del isotipo.
- Inicio: hero «Hecha para avanzar contigo» con acceso a las tres líneas, Quiénes somos (misión, visión y valores), **Líneas** (Pinturas, Mobiliario, Construcción y Emergencia, con fotos de producto recortadas del brochure), Por qué Kelqa, venta directa / licitaciones / Perú Compras, testimonios de la web anterior y contacto (WhatsApp +51 933 098 493, ventas@kelqa.com). Contenido fijo en `src/lib/contenido.ts`.
- **Web anterior (WordPress, se eliminará)**: se descargaron sus imágenes propias (fotos IMAGEN-2/3/4/6, logos Kelqa y de clientes) a `apps/kelqa-web/recursos/web-anterior/` (originales, fuera de `public`); el resto de su biblioteca eran demos del tema WoodMart. En uso: oficina (línea Mobiliario), obrero con casco (Por qué Kelqa) y almacén (venta directa). **Franja de clientes** en la sección Clientes: FP Tecnologi, Fimav Perú, Corporación JAE y PRO INVERSIÓN (`public/clientes/`).
- **Animaciones** (`globals.css`, solo transform/opacity, apagadas con reduced-motion): hero que entra escalonado al cargar; secciones que entran y salen suaves al hacer scroll (`Reveal` con efectos subir/izquierda/derecha/zoom); botones `.boton` con brillo que cruza, elevación, presión y ícono que avanza o se sacude; contenedores `.tarjeta` que se elevan con sombra y borde turquesa; íconos `.icono-caja` que giran y rebotan; fotos con acercamiento; punto de etiquetas que late y anillo en el botón de WhatsApp.
- **Páginas**: `/nosotros` (quiénes somos, misión, visión, valores con su definición, propuesta y clientes), `/lineas/[pinturas|mobiliario|construccion]` (fichas con la descripción completa del brochure, galería, otras líneas; Pinturas suma Súper Látex Mate) y `/contacto` (canales, formulario y las 5 preguntas frecuentes de la web anterior). La web anterior solo tenía Inicio y Contacto propios; el resto (tienda, blog, portafolio, about-us) era contenido demo del tema. Cabecera con submenú de líneas; pie con enlaces a todas las páginas.
- **Widget de WhatsApp** como el de Fimav: panel con 6 motivos y mensaje ya escrito, logo de WhatsApp, saludo automático una vez por visita y se oculta sobre el pie y el formulario.
- **Formulario de contacto**: `/api/hub/contacto` reenvía a `POST /public/contacto` con `HUB_MARCA_ID` (origen `kelqa-web/contacto`); sin esa variable responde 503 y el formulario ofrece WhatsApp y correo.
- **Teléfono**: +51 933 819 389 para todo (WhatsApp, llamadas, cotizaciones). Reemplaza al +51 933 098 493 del brochure.
- Pendiente: CMS desde el dashboard, contador de visitas, libro de reclamaciones, tickets, legales, `HUB_MARCA_ID`, repo espejo `kelqa-web` y despliegue.

### 2026-10-27 (2) — CRM comercial

- **Modelos** (migración `20261027130000_crm`, en el tenant-guard): `CrmEmpresa` (RUC único por marca), `CrmContacto` (correo único por marca), `CrmOportunidad` (`OPP-AAAA-XXXXXX`, etapa `NUEVO → CONTACTADO → PROPUESTA → NEGOCIACION → GANADO | PERDIDO`, monto y moneda, probabilidad, cierre estimado, responsable = usuario admin/comercial de la marca, origen + `origenId`, próxima acción, motivo de pérdida) y `CrmActividad` (llamada, reunión, nota, correo, WhatsApp, tarea con vencimiento; cambios de etapa y solicitudes web automáticos).
- **Sin duplicar las bandejas**: cada lead del cotizador, cotización, contacto web (no reclamos) y presupuesto llama a `CrmService.registrarSolicitud` → reutiliza el contacto por correo y la empresa por RUC/nombre; si el contacto ya tiene una oportunidad abierta, la solicitud se suma a su historial; si no, abre una en «Nuevo». Leads, Cotizaciones, Contactos y Presupuestos siguen igual y tienen botón **«Ver en CRM»** (`GET /crm/por-origen`); la oportunidad muestra la **solicitud original** con enlace a su bandeja. Nunca rompe el formulario público.
- **API** `/crm/*` (admin y comercial; borrar solo admin): oportunidades (filtros estado/etapa/responsable/origen/texto), etapa (Perdido exige motivo; registra la actividad), actividades y tareas, agenda, empresas, contactos, asignables, reportes (pipeline y ponderado, ganado por mes, por comercial, por origen, conversión, ciclo de venta; montos por moneda).
- **Dashboard → CRM** (todas las marcas; admin y comercial): Embudo con dos vistas —**Tablero** (columnas, arrastrar) y **Lista** (una tabla por etapa)— que se recuerdan por navegador, resumen del embudo (cantidad y monto por etapa) y selector de etapa en cada tarjeta/fila; el avance entre etapas es manual (solo la entrada desde la web es automática), Oportunidades, Agenda (vencidas/hoy/próximas, «Hecha»), Empresas y contactos, Reportes de ventas. Ficha lateral con etapa, responsable, monto, cierre, próxima acción, solicitud original e historial. Asistente: herramienta `buscar_oportunidades`.
- Verificado (base local): lead + cotización del mismo cliente → 1 oportunidad, 1 contacto, 1 empresa, 2 solicitudes en el historial; asignar, actividades, tarea, Perdido sin motivo → 400, Ganado → reportes; marketing 403, comercial no borra, otra marca 404; en el navegador: arrastrar Propuesta → Negociación, registrar reunión, «Ver en CRM» desde Leads abre la ficha; comercial ve el CRM, marketing no. 319 tests; builds de API y dashboard.
- **Despliegue**: ejecutar `docs/sql/2026-10-27-tickets-crm.sql` en Supabase (incluye el correo de tickets; se puede repetir) y recompilar API y dashboard. Las solicitudes anteriores al despliegue no se importan (empiezan a entrar desde ese momento).
- Pendiente (Fase 3 del plan): web de Kelqa en el HUB (`apps/kelqa-web`) con sus tickets; necesita logo, colores, textos, dominio y datos de contacto de Kelqa.

### 2026-10-27 — Tickets por marca (Quamtu; Kelqa listo en API y dashboard)

- Plan completo (CRM, tickets Quamtu/Kelqa, web de Kelqa): `docs/superpowers/plans/2026-10-27-crm-tickets-kelqa.md`.
- **Correo designado por marca**: `Marca.correoTickets` (migración `20261027120000_marca_correo_tickets`; Administración → Marcas → «Correo para tickets de clientes»; vacío = correo de contacto). Cada ticket nuevo y cada respuesta del cliente llega a ese buzón con el detalle del caso, además del aviso y la notificación a los usuarios que atienden tickets.
- **Roles por marca** (`apps/api/src/tickets/tickets.roles.ts` + `ROLES_POR_MARCA` del menú): Quamtu y Kelqa **solo admin**; FPTecnologi admin y comercial (como antes). `TicketsRolGuard` en `/tickets/*` después de `MarcaRolGuard`; el menú oculta el módulo y la pantalla muestra «Tu rol en esta marca no atiende tickets» si se entra por URL.
- Correos al cliente con **nombre y color de su marca** (`avisoEmail` acepta `marca`) y enlace de seguimiento a **su web** (primer dominio de Sitios; si no hay, quamtu.com / fimavperu.com / `WEB_PUBLICA_URL`). Los avisos al equipo ya no dicen «Nuevo lead del cotizador».
- **Web de Quamtu**: `/tickets` (tipo de caso, datos, compra, evidencias, honeypot) y `/tickets/seguimiento` (estado, conversación y respuesta), proxies `/api/hub/tickets`, `/api/hub/tickets/[accion]`, `/api/hub/evidencia`; enlace «Soporte (tickets)» en el pie.
- Menú: Quamtu y Kelqa ven «Herramientas web → Tickets» (Kelqa además Contactos, Libro y Equipo hasta tener su web).
- Verificado (base local + SMTP local): ticket abierto en la web de Quamtu en celular con evidencia → correo al cliente (marca Quamtu, enlace quamtu.com), al buzón designado y al admin; respuesta del cliente → nuevo aviso; respuesta del equipo → correo al cliente; admin de Quamtu ve el ticket, comercial de Quamtu no ve el módulo y la API le da 403; comercial de FPTecnologi sigue entrando. 312 tests, builds de API, dashboard y Quamtu.
- **Despliegue**: SQL `ALTER TABLE "Marca" ADD COLUMN IF NOT EXISTS "correoTickets" TEXT;` (+ registro en `_prisma_migrations`), cargar el correo en Administración → Marcas, `HUB_MARCA_ID` en la web de Quamtu y registrar quamtu.com en Sitios.

### 2026-10-25 (2) — Seguridad: dependencias actualizadas y cabeceras en todas las apps

- `npm audit` en las 5 apps. **Crítica**: Next.js 16.0.0–16.4.0 (ejecución remota de código sin login en la optimización de imágenes + DoS en Server Actions) en dashboard (16.3.8), web FPTecnologi (16.3.8) y Quamtu (16.4.0) → **Next 16.4.3** en las cuatro apps Next (Fimav tenía 16.4.2, ya fuera de rango; se fija el mínimo). Altas/medias: API (proxy-addr crítica por suplantación de IP, body-parser, multer, undici, nodemailer, fast-uri, vite/vitest, source-map-js), dashboard (sharp, zod, brace-expansion), web (sharp, postcss-selector-parser vía `@tailwindcss/typography`, plugin que no se usa). Corregido con `npm audit fix` (sin cambios mayores) y `overrides` (API: multer ^2.5.0, undici ^6.29.1, fast-uri ^3.1.9; web: postcss-selector-parser ^7.1.6). Resultado: **0 vulnerabilidades** en las 5 apps.
- **Cabeceras de seguridad** en `next.config.mjs` de dashboard y webs: `nosniff`, `Referrer-Policy`, `Permissions-Policy` (sin cámara/micrófono/USB; ubicación solo la propia web, la usa el buscador de agencias Shalom), HSTS, sin `X-Powered-By`. Dashboard: no se puede incrustar en otra web (`X-Frame-Options: DENY`, `frame-ancestors 'none'`). Webs: solo dentro de sí mismas y del dashboard (`frame-ancestors` desde `DASHBOARD_ORIGIN`). La API ya tenía helmet, CORS solo al dashboard, validación estricta, tope por IP y subidas sin SVG.
- **CI arreglado (rojo desde antes)**: Node 22 (la API ya lo pide), `DATABASE_URL` de prueba en todo el job de la API (`prisma.config.ts` la exige al compilar) y build de las 4 apps Next (antes solo el dashboard). `next lint` ya no existe en Next 16 y `typescript-eslint` no soporta TypeScript 7: el `lint` de dashboard y web FPTecnologi pasa a `tsc --noEmit` (como Fimav y Quamtu) hasta que lo soporte. La auditoría semanal apuntaba a una carpeta `web` inexistente: ahora revisa las 5 apps; Dependabot suma las 3 webs.
- Verificado: API (tsc, 308 tests, build), builds de dashboard y 3 webs; en ejecución, cabeceras presentes, la vista previa del editor de Fimav sigue cargando dentro del dashboard, y una web ajena no puede incrustar ni dashboard ni webs.

### 2026-10-25 — Tráfico web: contador de visitas propio en el dashboard

- A pedido: ver las visitas de las webs en el dashboard, sin Google Analytics. **Contador propio**: cada web (FPTecnologi, Fimav, Quamtu) avisa en cada página vista a su `/api/hub/visita`, que lo reenvía a `POST /public/visitas` con su `HUB_MARCA_ID`. Se guarda en `VisitaWeb` (migración `20261023120000_visitas_web`): página, origen (Google, Facebook, Instagram, WhatsApp, LinkedIn, TikTok, YouTube, X, ChatGPT, otro dominio, directo o `utm_source`), dispositivo (celular/tablet/computadora) y un visitante anónimo del día (hash, sin IP ni cookies: no necesita aviso de cookies). No cuenta robots/buscadores, la vista previa del editor (iframe, `?cms`, `?equipo`) ni la misma página dos veces seguidas.
- Dashboard: tarjetas **«Tráfico web»** (7/30/90 días): visitas y visitantes de hoy y del periodo (con % contra el periodo anterior), páginas vistas, gráfico por día, páginas más vistas, de dónde llegan, dispositivos y productos más vistos (fichas `/producto/…` con su nombre). En **Administración** suma todas las webs y muestra «Por web». Roles: admin, marketing, comercial y ventas (otros roles no ven las tarjetas). Piezas comunes de tarjetas movidas a `components/dashboard/piezas.tsx`.
- Asistente virtual: herramienta `trafico_web` («¿cuántas visitas tuvo la web esta semana?»).
- Verificado con una base local: Fimav real en el navegador (origen Instagram por `utm_source=ig`, navegación interna, iframe y `?cms` no cuentan), robots y marca inexistente ignorados, 403 para un rol sin acceso, capturas del dashboard por marca y en Administración. 308 tests de la API en verde.
- **Despliegue**: correr la migración en Supabase (puerto 5432), recompilar API, dashboard y las tres webs. Cuenta solo desde que se publica; no hay historial anterior. Opcional: `VISITAS_SAL` en la API (si falta usa `JWT_ACCESS_SECRET`).

### 2026-10-23 (5) — Asistente virtual del dashboard solo en Administración

- A pedido: el módulo **Asistente virtual** deja de aparecer dentro de cada marca (FPTecnologi, Fimav, Quamtu, Kelqa…) y queda solo en **Administración** (vista global del super administrador, sección GENERAL del menú). Como ahí no hay marca activa, la pantalla tiene un selector de marca; los botones «Ir a…» activan esa marca antes de abrir el módulo.
- **Buscador ⌘K (2026-10-23)**: listaba todos los módulos del menú sin filtrar, así que «Asistente virtual» (y módulos de otras marcas o de Administración) salían al buscar dentro de una marca. Ahora usa `visibleEnDashboard` (`lib/manifest.ts`), las mismas reglas que el menú lateral (rol, marca activa, Administración). Verificado: en Administración aparece el asistente; en Kelqa o Fimav, no.
- API: `POST /asistente/consultar` exige `SuperAdminGuard` además de `MarcaRolGuard` (verificado: 403 para un usuario de marca, el super administrador pasa; test del controlador).
- **Fimav, pie de página (2026-10-23)**: «Síguenos» suma **LinkedIn** junto a Facebook e Instagram (mismo hexágono). Su URL se carga en Administrador → Web Fimav → Ajustes del sitio → Redes sociales; vacío = ícono sin enlace («próximamente»), como las otras dos.
- **Fimav, menú del celular (2026-10-23)**: con el encabezado fijo (al bajar la página) el menú se abría pero no se veía ni se podía tocar: el `clip-path` hexagonal del encabezado recortaba también el desplegable. La forma (fondo blanco, borde y recorte) pasó a una capa de fondo (`.cabecera::before`); el encabezado se ve igual (diferencia máx. 3/255 por píxel) y el menú funciona arriba y abajo (probado tocando un enlace en un celular emulado).
- **Fimav, botón del menú del celular (2026-10-23)**: sin la palabra «Menú»; solo el ícono de hamburguesa (28 px) en hexágono rojo relleno de 64×48 px, igual sobre el banner y sobre el encabezado fijo; con el menú abierto cambia a ✕. Nombre accesible «Abrir menú» (texto solo para lectores de pantalla).
- **Tarjetas BBVA (2026-10-29)**: integración con la API **Cards offer** de BBVA Perú (módulo `apps/api/src/bbva`). Autenticación BBVA API Connect: token OAuth `client_credentials` (en memoria hasta 1 min antes de vencer; con 401 se renueva y reintenta una vez) y firma por petición (`Digest` SHA-512 + `Signature` RSA-SHA512 sobre `(request-target) host date digest`, `bbva.firma.ts`). Públicos `POST /public/bbva/ofertas` (tope 5 consultas por IP cada 10 min) y `POST /public/bbva/solicitar`. Cada consulta queda como `ContactoWeb` tipo `TARJETA_BBVA` (filtro «Tarjetas BBVA» en Contactos del dashboard) con DNI, celular, correo, ofertas y la tarjeta elegida; la fecha de nacimiento no se guarda. Web: landing `/tarjetas-bbva` (formulario + ofertas con la imagen oficial que manda BBVA; «Solicitar» lleva al enlace de BBVA) y `BannerBbva` (franja en carrito, checkout y ficha de producto; tarjeta en la tienda tras la segunda fila; sección grande en la home tras Proyectos). Pendiente: credenciales en `.env` (`BBVA_CLIENT_ID`, `BBVA_CLIENT_SECRET`, `BBVA_PRIVATE_KEY`) y pruebas contra sandbox con los casos del plan de BBVA; imágenes oficiales en `public/images/bbva` (portadas Visa Cero y Mastercard Bfree de cardcovers.caasbbva.com y logo de bbva.pe; las de bbva.pe dan 403 fuera del navegador).
- **Tarjetas BBVA, CTAs interactivos (2026-10-29)**: imágenes oficiales de bbva.pe en `public/images/bbva/tarjetas/*.webp` (8 tarjetas de crédito, recortadas al borde y del mismo tamaño 378×600: Visa Cero, Bfree, Platinum, Signature e Infinite; Mastercard Bfree, Platinum y Black) y `tarjetas-animadas.webp` (la animación de «Mi primera tarjeta» de bbva.pe). Diseños por lugar: home con la animación oficial y los botones «Obtenla aquí» / «Ver todas las tarjetas»; landing con abanico animado (CSS, se pausa al pasar el cursor) y vitrina de las 8 tarjetas por red con inclinación 3D; tienda con carrusel; carrito, checkout y producto con franja y mini tarjeta que gira; popup propio en esquina (`PopupBbva`: tienda, productos y carrito, una vez por sesión, al 50 % de scroll o 25 s, nunca en checkout). Animaciones en `globals.css` (`.bbva-*`), desactivadas con reducir movimiento.

### 2026-10-30 — Revisión de diseño y SEO/GEO de las cuatro webs públicas

- **Skills del proyecto**: se suman `find-skills`, `vercel-react-best-practices`, `web-design-guidelines`, `impeccable`, `ai-seo`, `seo-audit` y `schema` (en `.agents/skills/`, enlazadas desde `.claude/skills/`; ver `skills-lock.json`) junto a `frontend-design`, `accessibility` y `seo`.
- **Kelqa**: nueva página `/libro-de-reclamaciones` (registro + consulta de estado, proxy a la API del HUB como en Fimav/Quamtu; el redirect `/legal/reclamaciones` ya no daba 404) con enlace en el pie. Pendiente: cargar razón social, RUC y dirección de Kelqa en Admin → Marcas y poner `HUB_MARCA_ID` / `HUB_API_URL` en el servidor.
- **SEO/GEO en las cuatro webs**: metadatos por página con canonical y Open Graph/Twitter, `sitemap.xml`, `robots.txt` (rastreo permitido a buscadores y bots de IA), `llms.txt`, JSON-LD (Organization + WebSite en todas; migas, listas de productos y FAQ donde aplica), `lang="es-PE"` y enlace «Saltar al contenido». Quamtu no publica `offers` porque sus precios son referenciales.
- **Kelqa, rendimiento y movimiento**: foto del hero con prioridad alta, `decoding="async"`, 3 fotos recomprimidas (970 → 467 KB), sin animaciones infinitas (brillo de títulos, hero que respira, flotado, latido, anillo de WhatsApp) ni blur en revelados; `Reveal` entra una sola vez; menú móvil cierra con Escape/clic fuera.
- **Pendiente**: publicar los repos espejo (`kelqa-web`, `fimav-peru`, `quamtu-web`, `fptecnologi-web`): `scripts/publicar-snapshot.sh` falla en esta sesión por falta de credenciales de git sobre esos repos. Revisión visual con `impeccable` / `web-design-guidelines` de fimav-web, quamtu-web y web-fptecnologi (hasta ahora solo se revisó Kelqa).
- **Revisión de diseño de FPTecnologi, Quamtu y Fimav (2026-10-30)**: auditoría en navegador (móvil y escritorio) de 8 páginas por web. FPTecnologi: fotos de producto 5,6→1,8 MB (PNG paletizado, mismos nombres), tarjetas con carga bajo demanda (`/tienda` 3,5→0,45 MB de imágenes), campo de la IA etiquetado, `h2` oculto en la tienda, copias de la marquesina de marcas fuera del foco del teclado, Montserrat con `next/font`, textos de 9–11 px a 12 px y zonas táctiles de 44 px. Quamtu: botones y enlaces de 44 px (carrito, menú, COTIZAR, APLICAR, AGREGAR, pie), buscador de la tienda etiquetado, `ImgPieza` con carga bajo demanda (`/tienda` 867→451 KB) y textos a 12 px. Fimav: fotos `.jpg` recomprimidas (2,3→1,3 MB, mismos nombres). Títulos de página ampliados en Fimav y Quamtu y pestañas del hero de FPTecnologi a 44 px. Pendiente: revisar los textos de 12 px en cada web en dispositivos reales.

### 2026-11-01 — Kelqa: tickets y contador de visitas (`apps/kelqa-web`)

- `/tickets` y `/tickets/seguimiento` (flujo de Quamtu adaptado al estilo claro de Kelqa; proxies `/api/hub/tickets`, `/api/hub/tickets/[accion]`, `/api/hub/evidencia`), enlace en el pie y en el sitemap. Contador de visitas propio (`ContadorVisitas` + `/api/hub/visita`) en el layout. El libro de reclamaciones ya existía (2026-10-30). `lint` y `build` OK.
- Pendiente de Kelqa: CMS desde el dashboard (grupo Web Kelqa), `HUB_MARCA_ID`/`HUB_API_URL` en el hosting, razón social/RUC/correo de tickets en Admin → Marcas, dominio en Sitios, repo espejo y despliegue.

### 2026-11-01 (2) — CMS de la web de Kelqa en el dashboard

- Web (`apps/kelqa-web/src/lib/cms.ts`, mismo modelo que Fimav): Inicio (portada, quiénes somos con misión y visión, por qué Kelqa, venta directa y licitaciones, clientes y testimonios) y Contacto (banner y preguntas frecuentes) se leen del CMS con los textos anteriores como defaults; `GET /api/cms/:pagina` (CORS solo `DASHBOARD_ORIGIN`). Páginas dinámicas (se leen en cada visita).
- Dashboard: grupo **Web Kelqa** (rol marketing, solo con la marca Kelqa activa) con Inicio y Contacto sobre `CmsEditor`; `NEXT_PUBLIC_WEB_KELQA_URL` opcional (por defecto `localhost:3007` en local y `kelqa.com` en servidor). Kelqa suma `marca.webkelqa` a sus módulos. API: kelqa.com en enlaces de tickets y dominios propios de imágenes.
- Fuera del CMS por ahora: fotos, líneas de producto, página Nosotros, y teléfono/WhatsApp/correo (siguen en `contenido.ts`).

### 2026-11-01 (3) — CMS de la web de Quamtu en el dashboard

- Web (`apps/quamtu-web/src/lib/cms.ts`, mismo modelo que Fimav y Kelqa): de Inicio se editan la portada, «Para empresas e instituciones» (con sus ventajas) y las preguntas frecuentes (el JSON-LD de FAQ sale de las mismas). Defaults = textos anteriores; `GET /api/cms/:pagina` para el dashboard. Las preguntas viven ahora en `lib/contenido.ts` (`PREGUNTAS`) y `Faq` es un componente de servidor asíncrono. Las propuestas `/propuestas/b|c` siguen con textos fijos de ventajas.
- Dashboard: grupo **Web Quamtu** → Inicio (rol marketing, solo con Quamtu activa); `quamtu` suma `marca.webquamtu` en `MODULOS_POR_MARCA`.
- Fuera del CMS: piezas, precios, casos de éxito y WhatsApp. Quamtu no tiene formulario de contacto propio: el cotizador (→ Leads → CRM), los tickets y el libro cubren la entrada de solicitudes.
- Nota local: `apps/quamtu-web/node_modules` tenía Next 16.4.0 (vulnerable) y el build fallaba con `SecurityFatalError`; `npm install` lo llevó a 16.4.3.

### 2026-11-01 (4) — Leads del cotizador: editar y eliminar desde la tabla

- La tabla de Cotizador → Leads suma la columna **Acciones** (Editar / Eliminar por fila) y el detalle permite **editar los datos de contacto** (nombres, apellidos, empresa, correo, celular, interés, mensaje; el tipo y número de documento no cambian). API: `PATCH /cotizador/leads/:id` acepta esos campos (celular y correo normalizados; una jurídica no puede quedar sin empresa); `DELETE` ya existía. 2 tests nuevos (8 del módulo).
- Contador de visitas: ya cuenta las 4 webs (FPTecnologi, Fimav, Quamtu y Kelqa); necesita `HUB_MARCA_ID` en cada web desplegada.

### 2026-11-01 (5) — Acciones por fila en Contactos, Cotizaciones y Presupuestos

- **Contactos web**: columna Acciones (Editar / Eliminar) y edición de nombre, correo, celular, empresa y mensaje en el detalle (`PATCH /contacto-web/:id`; correo y celular normalizados; los reclamos no se editan, solo se eliminan). 2 tests nuevos.
- **Cotizaciones y Presupuestos**: columna Acciones con **Gestionar** (abre el detalle, donde se edita la propuesta o el estado) y **Eliminar** (solo se muestra al admin de la marca, como la API). Los datos del cliente de estos documentos formales no se editan.

### 2026-11-01 (6) — Acciones por fila en Clientes, Proyectos, Servicios y Productos

- **Web → Clientes, Proyectos, Servicios y Ecommerce → Productos**: columna Acciones con Editar y Eliminar en la tabla (antes solo se podía desde el panel al hacer clic en la fila). Eliminar de Servicios y Productos solo se muestra al admin, como la API. Las tablas hacen scroll horizontal en móvil (`.ax-table-wrap`).
- Sin acciones a propósito: Libro de reclamaciones (registro legal), Pedidos (se gestionan por estado) y Clientes de ecommerce (agregado de pedidos).

### 2026-11-01 (7) — Teclado en filas clicables del dashboard

- 19 filas de tabla/lista que abrían un detalle solo con el ratón (Leads, Contactos, Cotizaciones, Presupuestos, Pedidos, Productos, Clientes, Proyectos, Servicios, Tickets, CRM, etc.) ahora se enfocan con Tab y se abren con Enter o Espacio (`teclaFila` en `apps/admin/src/lib/teclado.ts`). El resalte de foco ya existía (`.ax-table__row:focus-visible`).
- Revisado: los `outline: none` del CSS están dentro de reglas `:focus-visible`/contenedores con su propio indicador; los fondos de modales cerrables con clic son comodidad de ratón (Esc/botón Cerrar cubren el teclado).

### 2026-11-05 — Rendimiento de las webs públicas

- Caché larga de `public/` (fptecnologi, fimav, kelqa), home de fptecnologi con ISR de 30 s, widgets y partículas diferidos, `preload="metadata"` en videos de hero y logo ViewSonic de 1.2 MB (SVG) a WebP de ~80 KB sin pérdida visible. Detalle, riesgos y pendientes (Cloudflare, dependencias sin uso) en [`optimizacion-rendimiento-web.md`](optimizacion-rendimiento-web.md).

### 2026-11-06 — Catálogo y páginas editables desde el admin (Fimav, Kelqa, Imaninki) + rendimiento

- **Base:** migración `20261106120000_catalogo_lineas` (ya aplicada en Supabase): `Categoria` suma `icono`, `resumen`, `texto`, `galeria[]` y `marcasComerciales[]`; `Producto` suma `detalle`. Todo opcional.
- **Admin:** Ecommerce → Catálogo edita esos campos de la línea/categoría (con subida de fotos) y Productos tiene «Detalle corto».
- **Datos:** `prisma/seeds/catalogo-lineas.ts` (idempotente; sin `--aplicar` solo simula; no pisa lo editado) cargó 3 líneas + 12 productos de Kelqa, 3 líneas + 12 de Imaninki y 12 categorías de Fimav. Los productos de Kelqa/Imaninki van con precio 0 (venta por cotización).
- **Webs:** Kelqa e Imaninki (`src/lib/lineas.ts`) y Fimav (`getCategorias` en `cms.ts`) leen de `/public/categorias` y `/public/productos`; si la API falla o no hay filas, usan el contenido del código. Una línea o categoría nueva funciona sin recompilar.
- **CMS nuevo en Kelqa e Imaninki:** Nosotros (banner, quiénes somos, misión/visión, valores, propuesta), Catálogos PDF (`/catalogos` + proxy `/api/archivos/...`; enlace en menú y pie solo si hay catálogos) y Textos legales (privacidad, términos y devoluciones; **borrador** que no se publica hasta activar «Publicar textos legales»; revisar con asesor legal y cargar razón social/RUC/dirección en Admin → Marcas — Kelqa aún no los tiene).
- **Rendimiento:** las 5 webs regeneran cada 30 s (ISR) en vez de consultar la API en cada visita; `GET /public/contenido|blog` manda `Cache-Control: s-maxage=30`; `assetPrefix` con `CDN_URL` (inactivo sin la variable; ver [`CDN-CLOUDFLARE.md`](CDN-CLOUDFLARE.md), alternativa «CDN solo para archivos»); `middleware.ts` → `proxy.ts` en el dashboard y en web-fptecnologi (Next 16).
- **Medición Supabase** (desde la PC): el pooler de transacción (:6543, `pgbouncer=true`) tarda ~850 ms por consulta y el de sesión (:5432, con `connection_limit=5`) ~172 ms. Se decidió dejarlo como está hasta terminar el desarrollo; luego probar 5432 en la API de Hostinger, ver la región del hosting y evaluar unificar/mover las bases.
- **Pendiente:** Quamtu (CMS estático y catálogo en el admin), desplegar todo (cPanel/Hostinger; las webs necesitan `HUB_API_URL` y `HUB_MARCA_ID`), paginar listados grandes de la API, PDFs de catálogo de 11–12 MB de FPTecnologi, imagen social real, y las 3 alertas moderadas de Dependabot (`minimatch`, solo herramientas de eslint; `npm audit fix` no las resuelve sin subir versión mayor).

### 2026-11-06 (2) — Diagramas de arquitectura y documentación al día

- **Diagramas con Archify** en [`docs/arquitectura/`](arquitectura/README.md): visión general (5 webs, dashboard, API, Supabase, correo y archivos) y flujo de contenido (del admin a la web, hasta 30 s). Hechos del código en el commit `f0801a98`; se regeneran desde sus `.fuente.json`. La skill de Archify no se sube al repo (pesa 18 MB, se reinstala con `npx skills add https://archify.si --skill archify`).
- **Documentación revisada**: `AGENTS.md` (estructura, stack, módulos, pendientes), `CLAUDE.md`, `DESPLIEGUE-CPANEL.md` (webs de Kelqa/Imaninki/Quamtu y checklist de despliegue), `PENDIENTES.md` (sección 6) y los `.env.example` de Kelqa e Imaninki (nuevos) y los demás (`CDN_URL`).
- **Graphify actualizado**: instalado en este equipo (Python 3.12 + `uv` + `uv tool install graphifyy` 0.9.103, de `Graphify-Labs/graphify`) y regenerado con `graphify update .` sobre las 6 apps y los docs: 7.731 nodos, 18.667 aristas, 330 comunidades (antes: 593 nodos, solo `apps/api`). Nuevo `.graphifyignore` (excluye skills, `public/`, lockfiles y generados). El reporte (`graphify-out/GRAPH_REPORT.md`) se sube; `graph.json` no (15 MB, se regenera). Para consultar sin leer archivos: `graphify query|explain|path`. La skill `/graphify` global no se registró (`graphify install`); solo se usó el CLI, que no necesita modelo para el código.

### 2026-11-06 (3) — Contexto para agentes más corto (menos tokens)

- `AGENTS.md` pasó de ~27 KB a ~11 KB y `CLAUDE.md` quedó en ~6 KB (antes ~34 KB entre los dos, cargados en cada sesión). El detalle de la API, el stack y la seguridad se movió **sin pérdidas** a `docs/API-MODULOS.md` (no se carga solo).
- Reglas nuevas para gastar pocos tokens (en ambos archivos): consultar el grafo con `graphify query|explain|path` antes de abrir archivos, leer archivos/carpetas concretos, no abrir PDF/`public/`/lockfiles/`graph.json`, y `docs/ESTADO-ACTUAL.md` (140 KB) solo por fecha o con Grep.
- Archify: la skill (`.claude/skills/archify`, 18 MB) **sí está en git** (no afecta a producción: cada espejo publica solo su `apps/<app>`); `skills-lock.json` la registra. La carpeta de trabajo `.archify/` queda fuera (`.gitignore`): los diagramas ya generados están en `docs/arquitectura/`.

### 2026-11-19 — Vista Comercial y CRM multimarca (dashboard + API)

- Tercer modo «Comercial» en el selector (menú propio: Inicio comercial, CRM, Captación, Campañas y mailing, Material de venta; alias en el manifiesto; etiqueta «Marca: X» en cada pantalla; selector de marca de trabajo; barra móvil y ⌘K adaptados).
- API: `GET /crm/global/oportunidades|agenda|reportes` (CRM de todas las marcas del usuario; aislamiento verificado con tests). Embudo, Oportunidades y Reportes con «Todas mis marcas», etiqueta y filtro por marca; Nueva oportunidad elige marca.
- Embudo: Llamar/WhatsApp/Correo en la tarjeta y aviso de 7+ días sin movimiento.
- Jefe comercial: acceso a leads, contactos, libro, folletos, recursos, mailing y campañas (API + menú; tickets sigue como estaba). Ficha de la oportunidad: «Enviar un folleto» por WhatsApp/correo con registro en el historial.
- Agenda del CRM rediseñada (una lista de pendientes: vencidas/hoy/próximas, filtro por tipo, multimarca) y misma lista en Inicio comercial. Ficha de la oportunidad: «Cotizar» (`POST /cotizaciones/desde-crm`: cotización de un servicio con el contacto de la oportunidad, anotada en el historial, con envío por correo con PDF o WhatsApp).
- Pendiente: probar con login real (no se verificó en navegador).
- Metas de ventas: modelo `CrmMeta` (migración `20261119180000_crm_meta`, ya aplicada en Supabase), `GET/PUT/DELETE /crm/metas` (admin y jefe las fijan; cada comercial ve la suya y la de la marca) y tarjeta «Metas del mes» en Reportes del CRM.

### 2026-12-03 — Presentaciones personalizadas en el CRM

Módulo nuevo (API `presentaciones` + pantalla `/presentaciones` del CRM): rellena plantillas `.pptx` con los datos de Mi perfil, permite descargar, guardar en Recursos y compartir por enlace. Probado con un archivo creado en PowerPoint real. Sin migración. Falta redesplegar API y CRM y subir las plantillas; la foto se ajusta al marco de la imagen de muestra (conviene que tenga la misma proporción).

### 2026-12-03 (2) — Campana y alertas de seguimiento

Campana en el encabezado del CRM, bloque «Seguimiento» en su Inicio y tarjeta «Seguimiento comercial» en el resumen del admin (`GET /crm/global/alertas`). Sin migración. Etapas 3 a 5 en PENDIENTES, sección 7.

### 2026-12-03 (3) — Recordatorios del CRM (en develop, sin pasar a main)

Aviso en la campana 1 hora antes de reuniones y tareas con hora, y resumen a las 8:00 de lo vencido y de hoy; el jefe comercial recibe lo de su equipo. Hora opcional en la ficha. Migración `20261203120000_recordatorios` **sin aplicar**: no desplegar la API sin ella.
