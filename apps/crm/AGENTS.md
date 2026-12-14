# apps/crm — CRM comercial (crm.fptecnologi.com)

Herramienta del equipo comercial, separada del dashboard. **Presentaciones** (`/presentaciones`, API `/presentaciones`): rellena plantillas .pptx de Recursos (tipo Plantillas/Presentaciones) con marcadores `{{…}}`; lo guardado es un recurso con etiquetas `generada`/`privado`/`compartido`, sin tabla propia. En `/recursos`, cualquier recurso se puede compartir con el cliente (mismo enlace firmado `/public/presentaciones/…`) y los de Office se ven con el visor de Microsoft (enlace temporal de 10 min; no funciona con la API en localhost).

**Instalable y consulta sin internet:** `public/sw.js` guarda las pantallas y `src/lib/offline.ts` (IndexedDB) las consultas de la lista `GUARDABLES`; solo lectura, se borra al cerrar sesión. Una pantalla nueva se agrega a `PANTALLAS` del sw. Los cambios sin internet (cola de sincronización) aún no existen.

Es una app de Next 16 con servidor de Node, desplegada en cPanel desde GitHub (ver `docs/DESPLIEGUE-CPANEL.md`). Todos los datos
vienen de la **API central** (`NEXT_PUBLIC_API_URL`) con la misma cuenta del dashboard. No tiene base de datos propia. Plan:
[`docs/PLAN-ESPACIO-COMERCIAL.md`](../../docs/PLAN-ESPACIO-COMERCIAL.md).

- **Quién entra:** usuarios con rol `comercial`, `jefe_comercial`, `direccion` o `admin` en alguna marca, y el super admin (`ROLES_CRM` en `src/lib/auth.tsx`).
  Los demás ven «Tu cuenta no tiene acceso». La API sigue mandando: cada endpoint valida el rol con `MarcaRolGuard`.
- **Sin marca activa global.** Las pantallas del CRM (embudo, oportunidades, agenda, reportes) arrancan en «Todas mis marcas» con los endpoints
  `/crm/global/*`. Las que trabajan sobre una marca (recursos no: es global; folletos, tarjeta, empresas, landings, mailing) muestran arriba la
  **barra de marca** (`BarraMarca` en `src/components/ui.tsx`, dentro de `PageHead`; `sinMarca` la oculta): es la «marca de la pantalla»
  (`src/lib/marcaPantalla.tsx`, guardada en `crm:marca`) y `src/lib/api.ts` la manda como `x-marca-id` cuando una llamada no dice su marca.
  `setMarcaForzada` (ficha de otra marca) manda sobre ella sin pisarla. `usePorMarca` (`src/lib/porMarca.ts`) junta lo mismo de cada marca.
- **Sesión:** tokens en `localStorage` (`crm:auth:*`), renovación automática ante un 401; si no se puede renovar, vuelve a `/ingresar/`.
- **CORS:** la API acepta el origen `CRM_ORIGIN` (en local, `http://localhost:3010`).
- **RUC y DNI:** `components/ConsultaDocumento.tsx` (`BotonConsulta`) trae datos de SUNAT/RENIEC solo cuando el comercial pulsa el botón (tope mensual del proveedor; API `DECOLECTA_TOKEN`).
- **Calendario:** «Ver en mi calendario» en la Agenda (`components/SuscribirCalendario.tsx`) suscribe el .ics privado de la API (`GET /crm/global/calendario` da el token; `/public/crm/calendario/<token>.ics`).
- **Chat de la web:** `/chat/` (`screens/pages/chat/ChatWeb.tsx`, copia de la bandeja del dashboard sobre `/crm/chat/*`). El menú lo muestra solo si `GET /crm/chat/marcas` trae alguna marca: las de su perfil `ChatAsesor` activo (se asigna en el dashboard) y las marcas donde es `admin`. Cada conversación se abre con el `x-marca-id` de su marca.
- **Comerciales** (`/comerciales`: super admin con `/usuarios/global`; jefe comercial y admin de marca con `/equipo-comercial`, con límites en la API) y **Mi perfil** (`/perfil`, `GET/PATCH /usuarios/me`).
- **Tutorial guiado** (`components/tutorial/`): pasos por ruta en `pasos.ts`; se abre solo la primera vez en cada módulo y con el botón
  «Tutorial» de la cabecera. La primera vez en el CRM, Inicio muestra antes una bienvenida con el nombre (`crm:bienvenida`); en los textos `{nombre}` se
  cambia por el primer nombre. Se avanza tocando lo resaltado, con las flechas o los puntos. Al cambiar o agregar una pantalla, actualizar sus pasos. Orden del menú: Inicio, Ventas, Campañas, Material, Administración.
- Pantallas (menú `MENU` en `Shell.tsx`): `/inicio` (incluye las metas del mes de cada marca, `components/MisMetas.tsx`); los leads del cotizador y las consultas web NO están en el CRM: se gestionan en el dashboard, que los pasa como oportunidad con responsable (`POST /crm/pasar`); **Ventas** `/embudo`, `/oportunidades`, `/empresas`, `/cotizaciones`, `/presupuestos` (comercial, jefe y admin, como la API; el menú oculta a cada rol lo que la API le niega), `/agenda`, `/reportes` (una ruta
  por pantalla: jefe comercial/dirección/admin de la marca ven la del equipo, el comercial la suya, `screens/pages/crm/rutas.tsx`);
  **Campañas** `/landings`, `/mailing`, `/revision` (solo jefe comercial o admin); **Material de venta** `/recursos` (área Comercial por
  defecto), `/folletos`, `/tarjetas` (crear y editar su tarjeta digital).
- **Pantallas copiadas del dashboard** (`src/screens/pages/*`, `src/components/{ui,tarjeta,charts,dashboard}`, `src/lib/{tarjeta*,descargarQr,
  teclado,moneda,csv}`): mismas rutas relativas que en `apps/admin/src`, así sus imports no cambian. `src/context/AuthContext.tsx` es un puente
  con los nombres del dashboard (`user`, `activeMarcaId` = marca de la pantalla, `comercialMode` siempre true); `src/lib/manifest.ts` es un
  índice vacío (el «Ver en <módulo>» del dashboard no aplica). Al traer una mejora del dashboard: copiar el archivo y revisar el diff.
  Cambios propios del CRM sobre las copias: textos, `sinMarca`, área Comercial por defecto, «Todas mis marcas» por defecto y enlaces a sus rutas.
- **Diseño = el del dashboard.** `src/styles/` es copia de `apps/admin/src/styles` (clases `ax-*`, tokens, modo claro/oscuro con `ax:theme`).
  Las pantallas de ingreso (`src/screens/auth/`: ingreso, código por correo, código de app, restablecer) son copia de las del dashboard con
  rutas `/ingresar/*` y textos del CRM; `src/lib/auth.tsx` usa los mismos nombres que su `AuthContext` para no tocarlas. Si cambia el diseño
  del dashboard, copiar de nuevo esas carpetas.
- **Menú y cabecera = los del dashboard** (`src/components/shell/Shell.tsx`): misma estructura y clases que su `Layout`/`Sidebar`/`Header`
  (cajón en celular, riel contraído en escritorio con `ax:collapsed`, tema, menú de la cuenta), pero con el menú fijo `MENU` del CRM y sin
  selector de marca. Para una pantalla nueva: agregar su ruta e ícono (`src/components/Icon.tsx`) a `MENU`. `Icon`, `Dropdown`, `Avatar` y
  los hooks de `src/hooks/` son copia del dashboard.
- **Ojo con los márgenes:** `base.css` del sistema tiene `* { margin: 0 }` sin capa, que gana a las clases `m*-` de Tailwind. Separar bloques con
  `flex` + `gap`; si hace falta un margen o tamaño de título, usar la variante con `!` (`mt-4!`, `text-lg!`).

Comandos: `npm run dev` (puerto 3010) · `npm run build` · `npm run start` · `npm run lint` (tsc).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
