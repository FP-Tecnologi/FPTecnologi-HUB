# Plan: CRM comercial (`apps/crm`, crm.fptecnologi.com)

Decidido el 2026-12-03 y ampliado el mismo día. Leads (`centralizacion-leads`) queda **fuera**: es otra herramienta.
Repo espejo: `FP-Tecnologi/crm` (privado, solo `apps/crm` en su raíz; se publica con `scripts/publicar-snapshot.sh crm crm CRM`).

## Decisión

- **App aparte:** `apps/crm` en `crm.fptecnologi.com`. El comercial solo ve esa herramienta. La tienda y la gestión de la web quedan en el
  dashboard para marketing. El admin maneja usuarios, roles y marcas asignadas desde el dashboard.
- **Misma base de datos y misma API, con la misma cuenta.** No hay base nueva ni sincronización. Lo que falte se agrega en la API con `marcaId`.
- **Todas sus marcas a la vez:** el CRM no tiene «marca activa» global. Embudo, oportunidades, agenda y reportes arrancan en «Todas mis marcas»
  (`/crm/global/*`) y cada fila lleva su **etiqueta de marca** (color). Las pantallas que trabajan sobre una marca (folletos, tarjeta, empresas,
  landings, mailing) muestran arriba la **barra de marca** con el color de cada una para elegir con cuál (se recuerda en el equipo).
- **Mismo diseño que el dashboard:** se copian sus componentes (`src/styles`, pantallas, `ui/*`) y se corrigen al copiarlos (ver «Mejoras al
  copiar»). Por ahora es copia, no un paquete compartido: si el dashboard cambia un componente, se vuelve a copiar.

## Hecho (2026-12-03)

**Fases 1 a 6 hechas** (salvo el enlace personalizado de la fase 6). Menú: Inicio · Ventas (embudo, oportunidades, empresas y contactos,
agenda, reportes) · Campañas (landing pages, mailing, revisión para jefe comercial/admin) · Material de venta (recursos, folletos, mi tarjeta).
No hizo falta tocar la API para el CRM multimarca: embudo y oportunidades usan `/crm/global/oportunidades`; empresas va por marca con la
barra de marca (no se creó `/crm/global/empresas` ni `/crm/global/embudo`). Detalle técnico en `apps/crm/AGENTS.md`.
Al copiar se mejoró: área Comercial por defecto en recursos, categorías «Plantillas de presupuesto» y «Fichas técnicas» (API y dashboard),
tablas de 5+ columnas con ancho legible en tablet, marca visible en cada pantalla.

Antes (primer corte):

- `apps/crm`: estático, ingreso del dashboard (contraseña, código por correo o app, restablecer), menú lateral y cabecera del dashboard con
  menú propio, modo claro/oscuro. Pantallas: **Inicio** (marcas con enlace a su web), **Material de venta** (folletos de sus marcas +
  recursos del equipo, solo lectura) y **Mis tarjetas** (enlace y QR, solo lectura).
- API: CORS para `CRM_ORIGIN`. Despliegue en `docs/DESPLIEGUE-CPANEL.md` → «CRM comercial».

## Qué tiene que tener (pedido del 2026-12-03)

| Módulo | Para qué lo usa el comercial | Origen en el dashboard | API (ya permite al comercial) |
| --- | --- | --- | --- |
| **Recursos** | Presentaciones, PPT, plantillas de presupuesto, correos de ejemplo, plantillas varias, logos: verlos, descargarlos y **subirlos** | `RecursosEquipo.tsx` (503 líneas) | `/recursos-equipo` (cualquier sesión) |
| **Folletos** | Subir PDF por marca y compartir el enlace cuando un cliente lo pide | `WebFolletos.tsx` (424) | `/folletos` (`comercial`, `jefe_comercial`) |
| **Tarjetas digitales** | Su presentación: crear y editar su tarjeta por marca, QR, tarjeta física | `MiTarjeta.tsx` + `components/tarjeta/*` + `lib/tarjeta*` (~1.250) | `/tarjetas/mias` (todo el equipo) |
| **CRM** | Embudo, oportunidades, empresas, agenda, reportes | `screens/pages/crm/*` (~2.200 con `comun.tsx`) | `/crm` y `/crm/global/{oportunidades,agenda,reportes}` |
| **Landing pages** | Crear una landing de un producto y compartir su enlace personalizado | `CampanasLandings.tsx` (525) + `CampanasLista.tsx` | `/landings` (crea el comercial; aprueba `jefe_comercial`), `/campanas` (lectura) |
| **Mailing** | Armar un correo y pedir aprobación para enviarlo | `Mailing.tsx` (546) | `/mailing/aprobaciones` |
| Cotizaciones y presupuestos | Después | `SolucionesCotizaciones.tsx`, `EcommercePresupuestos.tsx` | `/cotizaciones`, `/presupuestos` |

## Fases (en este orden; cada una se verifica con tsc + navegador y sube a develop/main y al espejo)

### Fase 1 — Base compartida (hecha)
- Copiar del dashboard los componentes que usan esos módulos: `ui/Dialogos`, `ui/Modal`, `ui/Select`, `ui/CampoImagen`, `ui/SubirImagen`,
  `ui/CampoFecha`, `lib/teclado`, `lib/moneda`, y un `PageHead` del CRM, sin migas.
- **Etiqueta de marca:** la API agrega `colorPrimario` y `logo` a `GET /usuarios/me/marcas`; el CRM tiene `<EtiquetaMarca>` (punto de
  color + nombre) y `<SelectorMarca>` para formularios.
- `useMarcas()`: el filtro «Todas mis marcas / una marca», el mismo en todas las listas.
- `api.ts`: subida de archivos (`FormData`) y `marcaId` por llamada (ya existe).

### Fase 2 — Recursos (biblioteca comercial) (hecha)
- Copiar `RecursosEquipo` con subida, edición y borrado (lo que subió cada uno; el admin, todo). Área `COMERCIAL` por defecto.
- Categorías pensadas para el comercial. En la API (`recursos-equipo/formatos.ts`) se agregan `PRESUPUESTOS` (plantillas de
  presupuesto) y `FICHAS` (fichas técnicas). `CORREOS`, `PRESENTACIONES` y `PLANTILLAS` ya existen. Es un `String` en la base: no hay migración.
- Reemplaza la parte «recursos» de la pantalla Material de venta actual.

### Fase 3 — Folletos (hecha)
- Copiar `WebFolletos`: subir PDF eligiendo la marca, activar/desactivar, vista previa, copiar enlace, compartir por WhatsApp.
- Lista de todas sus marcas (una llamada por marca con `usePorMarca`; si pesa, se crea `/folletos/global`).

### Fase 4 — Tarjetas digitales (hecha)
- Copiar `MiTarjeta` + `EditorTarjeta` + `VistaPreviaReal` + `lib/tarjeta*` + `descargarQr`: crear y editar su tarjeta en cada marca,
  varias versiones, QR con colores, descargar la tarjeta física.

### Fase 5 — CRM (hecha)
- Copiar `crm/comun.tsx` y las pantallas Embudo, Oportunidades, Empresas, Agenda (la suya y la del equipo para el jefe) y Reportes.
- Multimarca: oportunidades, agenda y reportes ya tienen `/crm/global`. **Falta** en la API `GET /crm/global/embudo` y
  `GET /crm/global/empresas` (mismo patrón que `crm-global.controller.ts`).
- Crear oportunidad/empresa pide la marca. La ficha de otra marca se abre con su `marcaId` (en el dashboard era `setMarcaForzada`).
- El modo sin internet del CRM del dashboard (`lib/offline.ts`, cola de cambios) **no** se copia en esta fase; se decide después.

### Fase 6 — Landing pages y mailing (hecha, falta el enlace personalizado)
- Copiar `CampanasLandings` (+ lista de campañas en lectura) y `Mailing`.
- **Enlace personalizado:** cada landing guarda quién la creó. Al compartir, el enlace lleva su código (`?c=<comercial>`) y los formularios
  de esa landing quedan asignados a él. Requiere API: campo/tabla del comercial en la landing y en el lead. **A definir con el usuario**
  antes de construirlo.
- Aprobación: el `jefe_comercial` revisa landings y mailings desde el CRM (pantalla «Revisión», que ya existe en el dashboard).

### Fase 7 — Después
- Cotizaciones y presupuestos de sus marcas (**hecho**, `/cotizaciones` y `/presupuestos`; `jefe_comercial` ya tiene acceso;
  `direccion` no). Borrar leads y contactos web: solo `admin`.
- En el dashboard, quien solo tiene rol comercial ve un aviso con el enlace al CRM en vez del panel (**hecho**; se activa con
  `NEXT_PUBLIC_CRM_URL`, ver `DESPLIEGUE-CPANEL.md`).
- Buscador ⌘K del CRM, notificaciones (campanita). Las metas por mes en Inicio ya están hechas.

## Reparto CRM / dashboard (decidido con el usuario)

CRM = equipo comercial. Dashboard = administradores, marketing y las demás áreas.

- **En los dos:** Leads del cotizador y Contactos web (hecho en el CRM, sección «Captación»). En el dashboard quedan para el admin.
- **No pasan al CRM:** consultas de tarjetas BBVA (admin y marketing), libro de reclamaciones y tickets.
- **Pendiente, al final** (con el CRM ya publicado y probado con una cuenta comercial): quitar del dashboard el modo Comercial y el CRM,
  quitar al rol comercial de Leads y Contactos web, pasar BBVA a admin y marketing (revisar menú y API) y apuntar «Ver en CRM» a la app nueva.

## Mejoras al copiar (no repetir fallas del dashboard)

- **Márgenes:** `base.css` tiene `* { margin: 0 }` sin capa y anula `m*-` de Tailwind. En el CRM: `flex` + `gap`, o la variante `!`.
- **Sin marca activa:** nada depende de `activeMarcaId` ni de `setMarcaForzada`; cada llamada pasa su `marcaId`.
- **Celular primero:** las filas con botones pasan a dos líneas en pantallas chicas (ya corregido en Material).
- Textos en español en botones y `aria-label` (la plantilla del dashboard trae varios en inglés: «Toggle dark mode», «Account menu»).
- Cada pantalla copiada se revisa contra `docs/PENDIENTES.md` por errores conocidos de ese módulo antes de darla por buena.

## Contexto: lo que había en el dashboard

La vista Comercial del dashboard es un tercer modo del selector del menú (sección `COMERCIAL` del `nav-manifest.json`). Se puede salir de ella
y, salvo el CRM, todo depende de la marca activa: por eso se decidió la app aparte. La vista sigue existiendo para quien tiene varios roles.
